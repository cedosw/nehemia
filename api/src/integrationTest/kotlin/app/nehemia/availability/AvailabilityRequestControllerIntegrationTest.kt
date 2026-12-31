@file:OptIn(ExperimentalUuidApi::class)

package app.nehemia.availability

import app.nehemia.core.ProblemCode
import app.nehemia.core.ProblemDetailsModel
import app.nehemia.event.EventAssignmentCreateRequest
import app.nehemia.event.EventModel
import app.nehemia.event.EventRequest
import app.nehemia.event.Events
import app.nehemia.ministry.Ministries
import app.nehemia.ministry.MinistryModel
import app.nehemia.ministry.MinistryRequest
import app.nehemia.ministry.MinistryTable
import app.nehemia.ministry.RoleModel
import app.nehemia.ministry.RoleRequest
import app.nehemia.person.AddressRequest
import app.nehemia.person.Gender
import app.nehemia.person.PersonModel
import app.nehemia.person.PersonPauseModel
import app.nehemia.person.PersonPauseRequest
import app.nehemia.person.PersonRequest
import app.nehemia.person.PersonRolesRequest
import app.nehemia.person.PersonTable
import app.nehemia.person.Persons
import app.nehemia.testApp
import app.nehemia.testclasses.BaseTest
import app.nehemia.testclasses.TestTokens
import app.nehemia.user.PlanningPermissionTable
import app.nehemia.user.UserStatus
import app.nehemia.user.UserTable
import io.ktor.client.HttpClient
import io.ktor.client.call.*
import io.ktor.client.plugins.resources.*
import io.ktor.client.request.*
import io.ktor.http.*
import io.ktor.server.testing.ApplicationTestBuilder
import kotlinx.datetime.DateTimeUnit
import kotlinx.datetime.LocalDateTime
import kotlinx.datetime.TimeZone
import kotlinx.datetime.plus
import kotlinx.datetime.toLocalDateTime
import org.jetbrains.exposed.v1.core.dao.id.EntityID
import org.jetbrains.exposed.v1.jdbc.insert
import org.jetbrains.exposed.v1.jdbc.insertAndGetId
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import org.junit.Test
import strikt.api.expectThat
import strikt.assertions.contains
import strikt.assertions.containsExactly
import strikt.assertions.containsExactlyInAnyOrder
import strikt.assertions.doesNotContain
import strikt.assertions.hasSize
import strikt.assertions.isEmpty
import strikt.assertions.isEqualTo
import strikt.assertions.isNotEqualTo
import strikt.assertions.isNotNull
import strikt.assertions.isNull
import kotlin.time.Clock
import kotlin.time.Duration.Companion.days
import kotlin.time.Duration.Companion.hours
import kotlin.time.Instant
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

private val FAR_PAST = Instant.parse("1900-01-01T10:00:00Z")
private val FAR_FUTURE = Instant.parse("2300-01-01T10:00:00Z")

class AvailabilityRequestControllerIntegrationTest : BaseTest() {
    private val requests = AvailabilityRequests()

    @Test
    fun shouldCreateListUpdateAndDeleteRequestWithThreeEvents() = testApp {
        val ministry = createMinistry()
        val events = (1..3).map { createEvent(daysAhead = it) }
        val deadline = LocalDateTime(2030, 1, 15, 18, 0)

        val created = httpClient.post(requests) {
            setBody(AvailabilityRequestCreateRequest(ministry.id, " Sommer ", deadline, events.map { it.id }))
        }.apply { expectThat(status).isEqualTo(HttpStatusCode.OK) }.body<AvailabilityRequestModel>()

        expectThat(created) {
            get { ministryId }.isEqualTo(ministry.id)
            get { title }.isEqualTo("Sommer")
            get { this.deadline }.isEqualTo(deadline)
            get { createdByUserId }.isNotNull()
            get { closedAt }.isNull()
            get { eventIds }.containsExactly(events.map { it.id })
        }

        httpClient.get(requests).apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
            expectThat(body<List<AvailabilityRequestModel>>().map { it.id }).contains(created.id)
        }

        val resource = AvailabilityRequests.Request(created.id, requests)
        httpClient.put(resource) {
            setBody(AvailabilityRequestUpdateRequest("Herbst", deadline, events.take(2).map { it.id }))
        }.apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
            expectThat(body<AvailabilityRequestModel>()) {
                get { title }.isEqualTo("Herbst")
                get { eventIds }.containsExactly(events.take(2).map { it.id })
            }
        }
        httpClient.get(resource).apply {
            expectThat(body<AvailabilityRequestModel>().eventIds).hasSize(2)
        }

        httpClient.delete(resource).apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
            expectThat(body<Map<String, Boolean>>()["isDeleted"]).isEqualTo(true)
        }
        httpClient.get(resource).apply { expectThat(status).isEqualTo(HttpStatusCode.NotFound) }
        httpClient.get(requests).apply {
            expectThat(body<List<AvailabilityRequestModel>>().map { it.id }).doesNotContain(created.id)
        }
    }

    @Test
    fun shouldRejectInvalidRequests() = testApp {
        val ministry = createMinistry()
        val event = createEvent()
        val valid = AvailabilityRequestCreateRequest(ministry.id, "Titel", now(), listOf(event.id))

        listOf(
            valid.copy(title = " "),
            valid.copy(eventIds = emptyList()),
            valid.copy(eventIds = listOf(Uuid.random())),
            valid.copy(ministryId = Uuid.random()),
        ).forEach { invalid ->
            httpClient.post(requests) { setBody(invalid) }.apply {
                expectThat(status).isEqualTo(HttpStatusCode.BadRequest)
                expectThat(body<ProblemDetailsModel>().code).isEqualTo(ProblemCode.UNGUELTIGE_ANFRAGE)
            }
        }
    }

    @Test
    fun shouldRespondForbiddenForPlannerOfOtherMinistryAndListOnlyOwnRequests() = testApp {
        val ministryA = createMinistry()
        val ministryB = createMinistry()
        val event = createEvent()
        val requestA = createRequest(ministryA, listOf(event))
        val requestB = createRequest(ministryB, listOf(event))
        val planner = httpClientWithToken(createPlannerToken(ministryA))
        val resourceB = AvailabilityRequests.Request(requestB.id, requests)

        planner.get(requests).apply {
            expectThat(body<List<AvailabilityRequestModel>>().map { it.id }).containsExactly(requestA.id)
        }
        planner.post(requests) {
            setBody(AvailabilityRequestCreateRequest(ministryB.id, "Titel", now(), listOf(event.id)))
        }.apply { expectForbidden() }
        planner.get(resourceB).apply { expectForbidden() }
        planner.put(resourceB) {
            setBody(AvailabilityRequestUpdateRequest("Titel", now(), listOf(event.id)))
        }.apply { expectForbidden() }
        planner.delete(resourceB).apply { expectForbidden() }
        planner.post(AvailabilityRequests.Request.Close(resourceB)).apply { expectForbidden() }
        planner.get(AvailabilityRequests.Request.Planning(resourceB)).apply { expectForbidden() }

        planner.post(requests) {
            setBody(AvailabilityRequestCreateRequest(ministryA.id, "Titel", now(), listOf(event.id)))
        }.apply { expectThat(status).isEqualTo(HttpStatusCode.OK) }
    }

    @Test
    fun shouldShowResponseStatusPerPerson() = testApp {
        val ministry = createMinistry()
        val role = createRole(ministry)
        val events = (1..2).map { createEvent(daysAhead = it) }
        val silent = createPerson(listOf(role))
        val partial = createPerson(listOf(role))
        val complete = createPerson(listOf(role))
        val withoutRoleInMinistry = createPerson(emptyList())
        val request = createRequest(ministry, events)
        answer(partial, events[0], AvailabilityAnswer.YES)
        answer(complete, events[0], AvailabilityAnswer.IF_NEEDED, comment = "nur abends")
        answer(complete, events[1], AvailabilityAnswer.NO)
        commentOnRequest(request, complete, "Urlaub im August")

        val planning = httpClient.getPlanning(request)

        expectThat(planning.persons.map { it.id }).containsExactlyInAnyOrder(silent.id, partial.id, complete.id)
        expectThat(planning.persons.map { it.id }).doesNotContain(withoutRoleInMinistry.id)
        expectThat(planning.persons.first { it.id == silent.id }) {
            get { responseStatus }.isEqualTo(AvailabilityResponseStatus.NONE)
            get { availabilities }.isEmpty()
            get { roles.map { it.id } }.containsExactly(role.id)
        }
        expectThat(planning.persons.first { it.id == partial.id }.responseStatus)
            .isEqualTo(AvailabilityResponseStatus.INCOMPLETE)
        expectThat(planning.persons.first { it.id == complete.id }) {
            get { responseStatus }.isEqualTo(AvailabilityResponseStatus.COMPLETE)
            get { generalComment }.isEqualTo("Urlaub im August")
            get { availabilities }.containsExactly(
                PlanningAvailabilityModel(events[0].id, AvailabilityAnswer.IF_NEEDED, "nur abends"),
                PlanningAvailabilityModel(events[1].id, AvailabilityAnswer.NO, null),
            )
        }
        expectThat(planning.events.map { it.id }).containsExactly(events.map { it.id })
    }

    @Test
    fun shouldShowPausedPersonWithPauseAndUntilAndAllowAssigningThem() = testApp {
        val ministry = createMinistry()
        val role = createRole(ministry)
        val event = createEvent(daysAhead = 1)
        val pausedUntil = PersonPauseModel.today().plus(30, DateTimeUnit.DAY)
        val pausedWithEnd = createPerson(listOf(role))
        val pausedWithoutEnd = createPerson(listOf(role))
        val notPaused = createPerson(listOf(role))
        httpClient.put(pauseOf(pausedWithEnd)) { setBody(PersonPauseRequest(pausedUntil)) }
        httpClient.put(pauseOf(pausedWithoutEnd)) { setBody(PersonPauseRequest()) }
        val request = createRequest(ministry, listOf(event))

        assign(event, pausedWithEnd, role)

        val planning = httpClient.getPlanning(request)
        expectThat(planning.persons.associate { it.id to it.pause }).isEqualTo(
            mapOf(
                pausedWithEnd.id to PersonPauseModel(pausedUntil),
                pausedWithoutEnd.id to PersonPauseModel(null),
                notPaused.id to null,
            ),
        )
        expectThat(planning.assignments.map { it.personId }).containsExactly(pausedWithEnd.id)
    }

    @Test
    fun shouldWarnAboutUnfilledMandatoryRoleUntilAssigned() = testApp {
        val ministry = createMinistry()
        val leadership = createRole(ministry, mandatory = true)
        val vocals = createRole(ministry)
        val event = createEvent()
        val leader = createPerson(listOf(leadership))
        val singer = createPerson(listOf(vocals))
        val request = createRequest(ministry, listOf(event))
        assign(event, singer, vocals)

        expectThat(httpClient.getPlanning(request).warnings).containsExactly(
            PlanningWarningModel(PlanningWarningType.MANDATORY_ROLE_UNFILLED, event.id, leadership.id),
        )

        assign(event, leader, leadership)

        expectThat(httpClient.getPlanning(request).warnings).isEmpty()
    }

    @Test
    fun shouldWarnAboutAssignmentDespiteNoAndWithoutMatchingRole() = testApp {
        val ministry = createMinistry()
        val piano = createRole(ministry)
        val drums = createRole(ministry)
        val event = createEvent()
        val unavailable = createPerson(listOf(piano))
        val wrongRole = createPerson(listOf(piano))
        val request = createRequest(ministry, listOf(event))
        answer(unavailable, event, AvailabilityAnswer.NO)
        answer(wrongRole, event, AvailabilityAnswer.YES)
        assign(event, unavailable, piano)
        assign(event, wrongRole, drums)

        val planning = httpClient.getPlanning(request)

        expectThat(planning.warnings).containsExactlyInAnyOrder(
            PlanningWarningModel(PlanningWarningType.ASSIGNED_DESPITE_UNAVAILABLE, event.id, piano.id, unavailable.id),
            PlanningWarningModel(PlanningWarningType.ASSIGNED_WITHOUT_MATCHING_ROLE, event.id, drums.id, wrongRole.id),
        )
        expectThat(planning.assignments).hasSize(2)
        expectThat(planning.persons.first { it.id == unavailable.id }.assignmentCount).isEqualTo(1)
    }

    @Test
    fun shouldShowLastEventBeforeFirstEventOfRequestWithAssignmentsInMinistry() = testApp {
        val ministry = createMinistry()
        val otherMinistry = createMinistry()
        val role = createRole(ministry)
        val roleInOtherMinistry = createRole(otherMinistry)
        val earlier = createEvent(daysAhead = 1, baseTime = FAR_FUTURE)
        val previous = createEvent(daysAhead = 2, baseTime = FAR_FUTURE)
        val first = createEvent(daysAhead = 3, baseTime = FAR_FUTURE)
        val person = createPerson(listOf(role))
        assign(previous, person, role)
        assign(previous, person, roleInOtherMinistry)
        val request = createRequest(ministry, listOf(first))

        val planning = httpClient.getPlanning(request)

        expectThat(planning.previousEvent).isNotNull().and {
            get { event.id }.isEqualTo(previous.id)
            get { assignments.map { it.roleId } }.containsExactly(role.id)
        }
        expectThat(earlier.id).isNotEqualTo(planning.previousEvent?.event?.id)
    }

    @Test
    fun shouldHaveNoPreviousEventWhenNothingComesBefore() = testApp {
        val ministry = createMinistry()
        val request = createRequest(ministry, listOf(createEvent(baseTime = FAR_PAST)))

        expectThat(httpClient.getPlanning(request).previousEvent).isNull()
    }

    @Test
    fun shouldRejectChangesAndDeleteAfterCloseButKeepAssignmentsChangeable() = testApp {
        val ministry = createMinistry()
        val role = createRole(ministry)
        val event = createEvent()
        val person = createPerson(listOf(role))
        val request = createRequest(ministry, listOf(event))
        val resource = AvailabilityRequests.Request(request.id, requests)

        httpClient.post(AvailabilityRequests.Request.Close(resource)).apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
            expectThat(body<AvailabilityRequestModel>().closedAt).isNotNull()
        }

        httpClient.put(resource) {
            setBody(AvailabilityRequestUpdateRequest("Neu", now(), listOf(event.id)))
        }.apply { expectAbfrageAbgeschlossen() }
        httpClient.post(AvailabilityRequests.Request.Close(resource)).apply { expectAbfrageAbgeschlossen() }
        httpClient.delete(resource).apply { expectAbfrageAbgeschlossen() }
        httpClient.get(resource).apply { expectThat(status).isEqualTo(HttpStatusCode.OK) }
        httpClient.post(Events.Event.Assignments(Events.Event(event.id, Events()))) {
            setBody(EventAssignmentCreateRequest(person.id, role.id))
        }.apply { expectThat(status).isEqualTo(HttpStatusCode.OK) }
        expectThat(httpClient.getPlanning(request).assignments).hasSize(1)
    }

    @Test
    fun shouldShowSameAvailabilityForEventInTwoRequests() = testApp {
        val ministry = createMinistry()
        val role = createRole(ministry)
        val shared = createEvent(daysAhead = 1)
        val onlyInSecond = createEvent(daysAhead = 2)
        val person = createPerson(listOf(role))
        val first = createRequest(ministry, listOf(shared))
        val second = createRequest(ministry, listOf(shared, onlyInSecond))
        answer(person, shared, AvailabilityAnswer.IF_NEEDED)

        val inFirst = httpClient.getPlanning(first).persons.single { it.id == person.id }
        val inSecond = httpClient.getPlanning(second).persons.single { it.id == person.id }

        expectThat(inFirst.availabilities).containsExactly(
            PlanningAvailabilityModel(shared.id, AvailabilityAnswer.IF_NEEDED, null),
        )
        expectThat(inSecond.availabilities).containsExactly(
            PlanningAvailabilityModel(shared.id, AvailabilityAnswer.IF_NEEDED, null),
        )
        expectThat(inFirst.responseStatus).isEqualTo(AvailabilityResponseStatus.COMPLETE)
        expectThat(inSecond.responseStatus).isEqualTo(AvailabilityResponseStatus.INCOMPLETE)
    }

    @Test
    fun shouldRespondNotFoundForUnknownRequest() = testApp {
        val unknown = AvailabilityRequests.Request(Uuid.random(), requests)

        listOf(
            httpClient.get(unknown),
            httpClient.get(AvailabilityRequests.Request.Planning(unknown)),
            httpClient.post(AvailabilityRequests.Request.Close(unknown)),
            httpClient.put(unknown) { setBody(AvailabilityRequestUpdateRequest("T", now(), emptyList())) },
        ).forEach {
            expectThat(it.status).isEqualTo(HttpStatusCode.NotFound)
            expectThat(it.body<ProblemDetailsModel>().code).isEqualTo(ProblemCode.NICHT_GEFUNDEN)
        }
        httpClient.delete(unknown).apply {
            expectThat(body<Map<String, Boolean>>()["isDeleted"]).isEqualTo(false)
        }
    }

    private suspend fun io.ktor.client.statement.HttpResponse.expectForbidden() {
        expectThat(status).isEqualTo(HttpStatusCode.Forbidden)
        expectThat(body<ProblemDetailsModel>().code).isEqualTo(ProblemCode.KEINE_BERECHTIGUNG)
    }

    private suspend fun io.ktor.client.statement.HttpResponse.expectAbfrageAbgeschlossen() {
        expectThat(status).isEqualTo(HttpStatusCode.Conflict)
        expectThat(body<ProblemDetailsModel>().code).isEqualTo(ProblemCode.ABFRAGE_ABGESCHLOSSEN)
    }

    private suspend fun HttpClient.getPlanning(request: AvailabilityRequestModel): AvailabilityPlanningModel =
        get(AvailabilityRequests.Request.Planning(AvailabilityRequests.Request(request.id, requests))).apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
        }.body()

    private fun now(): LocalDateTime = Clock.System.now().toLocalDateTime(TimeZone.UTC)

    private suspend fun ApplicationTestBuilder.createMinistry(): MinistryModel =
        httpClient.post(Ministries()) { setBody(MinistryRequest("Bereich " + Uuid.random())) }.body()

    private suspend fun ApplicationTestBuilder.createRole(
        ministry: MinistryModel,
        mandatory: Boolean = false,
    ): RoleModel = httpClient.post(Ministries.Ministry.Roles(Ministries.Ministry(ministry.id, Ministries()))) {
        setBody(RoleRequest("Rolle " + Uuid.random(), mandatory))
    }.body()

    private suspend fun ApplicationTestBuilder.createEvent(
        daysAhead: Int = 1,
        baseTime: Instant = Clock.System.now(),
    ): EventModel {
        val start = baseTime + daysAhead.days
        return httpClient.post(Events()) {
            setBody(
                EventRequest(
                    name = faker.app().name(),
                    typeId = defaultEventTypeId(),
                    startTime = start.toLocalDateTime(TimeZone.UTC),
                    endTime = (start + 2.hours).toLocalDateTime(TimeZone.UTC),
                ),
            )
        }.body()
    }

    private suspend fun ApplicationTestBuilder.createPerson(roles: List<RoleModel>): PersonModel {
        val person = httpClient.post(Persons()) {
            setBody(
                PersonRequest(
                    isMember = true,
                    gender = Gender.FEMALE,
                    firstName = faker.name().firstName(),
                    lastName = faker.name().lastName(),
                    address = AddressRequest(
                        street = faker.address().streetName(),
                        streetNo = faker.address().streetAddressNumber(),
                        zipCode = faker.address().zipCode(),
                        city = faker.address().city(),
                        countryCode = faker.address().countryCode(),
                    ),
                ),
            )
        }.body<PersonModel>()
        httpClient.put(Persons.Person.Roles(Persons.Person(person.id, Persons()))) {
            setBody(PersonRolesRequest(roles.map { it.id }))
        }
        return person
    }

    private fun pauseOf(person: PersonModel) = Persons.Person.Pause(Persons.Person(person.id, Persons()))

    private suspend fun ApplicationTestBuilder.createRequest(
        ministry: MinistryModel,
        events: List<EventModel>,
    ): AvailabilityRequestModel = httpClient.post(requests) {
        setBody(AvailabilityRequestCreateRequest(ministry.id, "Abfrage " + Uuid.random(), now(), events.map { it.id }))
    }.body()

    private suspend fun ApplicationTestBuilder.assign(event: EventModel, person: PersonModel, role: RoleModel) {
        httpClient.post(Events.Event.Assignments(Events.Event(event.id, Events()))) {
            setBody(EventAssignmentCreateRequest(person.id, role.id))
        }.apply { expectThat(status).isEqualTo(HttpStatusCode.OK) }
    }

    private fun answer(person: PersonModel, event: EventModel, answer: AvailabilityAnswer, comment: String? = null) {
        transaction {
            AvailabilityTable.insert {
                it[personId] = EntityID(person.id, PersonTable)
                it[eventId] = EntityID(event.id, app.nehemia.event.EventTable)
                it[this.answer] = answer
                it[this.comment] = comment
            }
        }
    }

    private fun commentOnRequest(request: AvailabilityRequestModel, person: PersonModel, comment: String) {
        transaction {
            AvailabilityRequestCommentTable.insert {
                it[requestId] = EntityID(request.id, AvailabilityRequestTable)
                it[personId] = EntityID(person.id, PersonTable)
                it[this.comment] = comment
            }
        }
    }

    private suspend fun ApplicationTestBuilder.createPlannerToken(ministry: MinistryModel): String {
        val person = createPerson(emptyList())
        val accountId = Uuid.random()
        val email = faker.internet().emailAddress()
        transaction {
            val userId = UserTable.insertAndGetId {
                it[keycloakId] = accountId
                it[personId] = EntityID(person.id, PersonTable)
                it[this.email] = email
                it[status] = UserStatus.ACTIVE
            }
            PlanningPermissionTable.insert {
                it[this.userId] = userId
                it[ministryId] = EntityID(ministry.id, MinistryTable)
            }
        }
        return TestTokens.tokenFor(accountId, email)
    }
}
