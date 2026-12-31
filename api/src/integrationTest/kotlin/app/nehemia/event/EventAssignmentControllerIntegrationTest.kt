package app.nehemia.event

import app.nehemia.core.ProblemCode
import app.nehemia.core.ProblemDetailsModel
import app.nehemia.ministry.Ministries
import app.nehemia.ministry.MinistryModel
import app.nehemia.ministry.MinistryRequest
import app.nehemia.ministry.MinistryTable
import app.nehemia.ministry.RoleModel
import app.nehemia.ministry.RoleRequest
import app.nehemia.ministry.RoleTable
import app.nehemia.person.AddressRequest
import app.nehemia.person.Gender
import app.nehemia.person.PersonModel
import app.nehemia.person.PersonRequest
import app.nehemia.person.PersonRoleModel
import app.nehemia.person.Persons
import app.nehemia.testApp
import app.nehemia.testclasses.BaseTest
import io.ktor.client.call.*
import io.ktor.client.plugins.resources.*
import io.ktor.client.request.*
import io.ktor.http.*
import io.ktor.server.testing.ApplicationTestBuilder
import kotlinx.datetime.TimeZone
import kotlinx.datetime.toKotlinLocalDate
import kotlinx.datetime.toLocalDateTime
import kotlinx.serialization.json.JsonPrimitive
import org.jetbrains.exposed.v1.jdbc.insertAndGetId
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import org.junit.Test
import strikt.api.expectThat
import strikt.assertions.containsExactlyInAnyOrder
import strikt.assertions.hasSize
import strikt.assertions.isEmpty
import strikt.assertions.isEqualTo
import kotlin.time.Clock
import kotlin.time.Duration.Companion.hours
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

@OptIn(ExperimentalUuidApi::class)
class EventAssignmentControllerIntegrationTest : BaseTest() {

    @Test
    fun shouldGetAssignmentList() = testApp {
        val event = createEvent()
        val person1 = createPerson()
        val person2 = createPerson()
        val role = createRole()
        val assignments = Events.Event.Assignments(Events.Event(event.id, Events()))

        httpClient.get(assignments).apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
            expectThat(body<List<EventAssignmentModel>>()).isEmpty()
        }

        httpClient.post(assignments) { setBody(EventAssignmentCreateRequest(person1, role)) }
        httpClient.post(assignments) { setBody(EventAssignmentCreateRequest(person2, role)) }

        httpClient.get(assignments).apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
            expectThat(body<List<EventAssignmentModel>>()).hasSize(2)
        }
    }

    @Test
    fun shouldCountDistinctAssignedPersonsInTheEventList() = testApp {
        val staffed = createEvent()
        val unstaffed = createEvent()
        val person = createPerson()
        val leadership = createRole()
        val assignments = Events.Event.Assignments(Events.Event(staffed.id, Events()))
        listOf(
            person to leadership,
            person to createRole(),
            createPerson() to leadership,
        ).forEach { (personId, roleId) ->
            httpClient.post(assignments) { setBody(EventAssignmentCreateRequest(personId, roleId)) }
                .apply { expectThat(status).isEqualTo(HttpStatusCode.OK) }
        }

        val date = staffed.startTime.date
        httpClient.get(Events.Period(date, date)).apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
            val counts = body<List<EventModel>>().associate { it.id to it.assignedPersonCount }
            expectThat(counts[staffed.id]).isEqualTo(2)
            expectThat(counts[unstaffed.id]).isEqualTo(0)
        }
    }

    @Test
    fun shouldCreateAssignmentForPersonWithoutUser() = testApp {
        val event = createEvent()
        val person = createPerson()
        val role = createRole()

        httpClient.post(Events.Event.Assignments(Events.Event(event.id, Events()))) {
            setBody(EventAssignmentCreateRequest(person, role))
        }.apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
            expectThat(body<EventAssignmentModel>()) {
                get { eventId }.isEqualTo(event.id)
                get { personId }.isEqualTo(person)
                get { roleId }.isEqualTo(role)
            }
        }
    }

    @Test
    fun shouldCreateTwoAssignmentsForSamePersonAtSameEvent() = testApp {
        val event = createEvent()
        val person = createPerson()
        val leadership = createRole()
        val vocals = createRole()
        val assignments = Events.Event.Assignments(Events.Event(event.id, Events()))

        httpClient.post(assignments) { setBody(EventAssignmentCreateRequest(person, leadership)) }
            .apply { expectThat(status).isEqualTo(HttpStatusCode.OK) }
        httpClient.post(assignments) { setBody(EventAssignmentCreateRequest(person, vocals)) }
            .apply { expectThat(status).isEqualTo(HttpStatusCode.OK) }

        httpClient.get(assignments).apply {
            expectThat(
                body<List<EventAssignmentModel>>().map {
                    it.roleId
                },
            ).containsExactlyInAnyOrder(leadership, vocals)
        }
    }

    @Test
    fun shouldCreateAssignmentWithRoleThePersonDoesNotHave() = testApp {
        val event = createEvent()
        val person = createPerson()
        val role = createRole()

        httpClient.get(Persons.Person.Roles(Persons.Person(person, Persons()))).apply {
            expectThat(body<List<PersonRoleModel>>()).isEmpty()
        }
        httpClient.post(Events.Event.Assignments(Events.Event(event.id, Events()))) {
            setBody(EventAssignmentCreateRequest(person, role))
        }.apply { expectThat(status).isEqualTo(HttpStatusCode.OK) }
    }

    @Test
    fun shouldRespondConflictForDuplicateAssignment() = testApp {
        val event = createEvent()
        val person = createPerson()
        val role = createRole()
        val assignments = Events.Event.Assignments(Events.Event(event.id, Events()))
        httpClient.post(assignments) { setBody(EventAssignmentCreateRequest(person, role)) }

        httpClient.post(assignments) { setBody(EventAssignmentCreateRequest(person, role)) }.apply {
            expectThat(status).isEqualTo(HttpStatusCode.Conflict)
            expectThat(body<ProblemDetailsModel>().code).isEqualTo(ProblemCode.DIENSTEINTEILUNG_EXISTIERT_BEREITS)
        }
    }

    @Test
    fun shouldRespondNotFoundForListingAssignmentsOfUnknownEvent() = testApp {
        httpClient.get(Events.Event.Assignments(Events.Event(Uuid.random(), Events()))).apply {
            expectThat(status).isEqualTo(HttpStatusCode.NotFound)
            expectThat(body<ProblemDetailsModel>().code).isEqualTo(ProblemCode.NICHT_GEFUNDEN)
        }
    }

    @Test
    fun shouldRespondNotFoundForUnknownEvent() = testApp {
        val person = createPerson()
        val role = createRole()

        httpClient.post(Events.Event.Assignments(Events.Event(Uuid.random(), Events()))) {
            setBody(EventAssignmentCreateRequest(person, role))
        }.apply {
            expectThat(status).isEqualTo(HttpStatusCode.NotFound)
            expectThat(body<ProblemDetailsModel>().code).isEqualTo(ProblemCode.NICHT_GEFUNDEN)
        }
    }

    @Test
    fun shouldRespondBadRequestForUnknownPerson() = testApp {
        val event = createEvent()
        val role = createRole()

        httpClient.post(Events.Event.Assignments(Events.Event(event.id, Events()))) {
            setBody(EventAssignmentCreateRequest(Uuid.random(), role))
        }.apply {
            expectThat(status).isEqualTo(HttpStatusCode.BadRequest)
            expectThat(body<ProblemDetailsModel>().code).isEqualTo(ProblemCode.UNGUELTIGE_ANFRAGE)
        }
    }

    @Test
    fun shouldRespondBadRequestForUnknownRole() = testApp {
        val event = createEvent()
        val person = createPerson()

        httpClient.post(Events.Event.Assignments(Events.Event(event.id, Events()))) {
            setBody(EventAssignmentCreateRequest(person, Uuid.random()))
        }.apply {
            expectThat(status).isEqualTo(HttpStatusCode.BadRequest)
            expectThat(body<ProblemDetailsModel>().code).isEqualTo(ProblemCode.UNGUELTIGE_ANFRAGE)
        }
    }

    @Test
    fun shouldDeleteAssignment() = testApp {
        val event = createEvent()
        val person = createPerson()
        val role = createRole()
        val assignments = Events.Event.Assignments(Events.Event(event.id, Events()))
        httpClient.post(assignments) { setBody(EventAssignmentCreateRequest(person, role)) }

        httpClient.delete(Events.Event.Assignments.Assignment(person, role, assignments)).apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
            expectThat(body<Map<String, Boolean>>()) {
                get { get("isDeleted") }.isEqualTo(true)
            }
        }

        httpClient.get(assignments).apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
            expectThat(body<List<EventAssignmentModel>>()).isEmpty()
        }
    }

    @Test
    fun shouldNotDeleteRoleThatIsAssigned() = testApp {
        val event = createEvent()
        val person = createPerson()
        val ministry = httpClient.post(Ministries()) { setBody(MinistryRequest(faker.job().field() + Uuid.random())) }
            .body<MinistryModel>()
        val ministryResource = Ministries.Ministry(ministry.id, Ministries())
        val role = httpClient.post(Ministries.Ministry.Roles(ministryResource)) {
            setBody(RoleRequest(faker.job().position()))
        }
            .body<RoleModel>()
        httpClient.post(Events.Event.Assignments(Events.Event(event.id, Events()))) {
            setBody(EventAssignmentCreateRequest(person, role.id))
        }

        httpClient.delete(Ministries.Ministry.Roles.Role(role.id, Ministries.Ministry.Roles(ministryResource)))
            .apply {
                expectThat(status).isEqualTo(HttpStatusCode.Conflict)
                expectThat(contentType()?.withoutParameters()).isEqualTo(ContentType.Application.ProblemJson)
                expectThat(body<ProblemDetailsModel>().code).isEqualTo(ProblemCode.ROLLE_IN_VERWENDUNG)
            }
    }

    private suspend fun ApplicationTestBuilder.createEvent(): EventModel {
        val now = Clock.System.now()
        val start = now + 1.hours
        val end = start + 2.hours

        val request = EventRequest(
            name = faker.app().name(),
            typeId = defaultEventTypeId(),
            startTime = start.toLocalDateTime(TimeZone.UTC),
            endTime = end.toLocalDateTime(TimeZone.UTC),
            location = faker.address().fullAddress(),
            description = faker.lorem().paragraph(),
            sequence = mapOf(
                "worship" to JsonPrimitive("Song 1, Song 2"),
            ),
        )
        return httpClient.post(Events()) { setBody(request) }.body()
    }

    private suspend fun ApplicationTestBuilder.createPerson(): Uuid {
        val personRequest = PersonRequest(
            isMember = true,
            gender = Gender.MALE,
            firstName = faker.name().firstName(),
            lastName = faker.name().lastName(),
            birthdate = faker.timeAndDate().birthday().toKotlinLocalDate(),
            emailAddresses = listOf(faker.internet().emailAddress()),
            phoneNumbers = listOf(faker.phoneNumber().cellPhone()),
            address = AddressRequest(
                street = faker.address().streetName(),
                streetNo = faker.address().streetAddressNumber(),
                zipCode = faker.address().zipCode(),
                city = faker.address().city(),
                countryCode = faker.address().countryCode(),
            ),
        )
        val person = httpClient.post(Persons()) { setBody(personRequest) }.body<PersonModel>()
        return person.id
    }

    private fun createRole(): Uuid = transaction {
        val ministryId = MinistryTable.insertAndGetId { it[name] = faker.job().field() + Uuid.random() }
        RoleTable.insertAndGetId {
            it[this.ministryId] = ministryId
            it[name] = faker.job().position()
        }.value
    }
}
