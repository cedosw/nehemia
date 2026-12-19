package de.fegsb.event

import de.fegsb.area.AreaModel
import de.fegsb.area.AreaRequest
import de.fegsb.area.AreaTable
import de.fegsb.area.Areas
import de.fegsb.area.RoleModel
import de.fegsb.area.RoleRequest
import de.fegsb.area.RoleTable
import de.fegsb.core.ProblemCode
import de.fegsb.core.ProblemDetailsModel
import de.fegsb.person.AddressRequest
import de.fegsb.person.Gender
import de.fegsb.person.PersonModel
import de.fegsb.person.PersonRequest
import de.fegsb.person.PersonStatus
import de.fegsb.person.PersonTable
import de.fegsb.person.Persons
import de.fegsb.testApp
import de.fegsb.testclasses.BaseTest
import de.fegsb.user.UserStatus
import de.fegsb.user.UserTable
import io.ktor.client.call.*
import io.ktor.client.plugins.resources.*
import io.ktor.client.request.*
import io.ktor.http.*
import io.ktor.server.testing.ApplicationTestBuilder
import kotlinx.datetime.TimeZone
import kotlinx.datetime.toKotlinLocalDate
import kotlinx.datetime.toLocalDateTime
import kotlinx.serialization.json.JsonPrimitive
import org.jetbrains.exposed.v1.core.dao.id.EntityID
import org.jetbrains.exposed.v1.jdbc.insertAndGetId
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import org.junit.Test
import strikt.api.expectThat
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
        val user1 = createUser()
        val user2 = createUser()
        val role = createRole()

        httpClient.get(Events.Event.Assignments(Events.Event(event.id, Events())))
            .apply {
                expectThat(status).isEqualTo(HttpStatusCode.OK)
                expectThat(body<List<EventAssignmentModel>>()).isEmpty()
            }

        val request1 = EventAssignmentCreateRequest(user1, role)
        val request2 = EventAssignmentCreateRequest(user2, role)

        httpClient.post(Events.Event.Assignments(Events.Event(event.id, Events()))) { setBody(request1) }
        httpClient.post(Events.Event.Assignments(Events.Event(event.id, Events()))) { setBody(request2) }

        httpClient.get(Events.Event.Assignments(Events.Event(event.id, Events())))
            .apply {
                expectThat(status).isEqualTo(HttpStatusCode.OK)
                expectThat(body<List<EventAssignmentModel>>()).hasSize(2)
            }
    }

    @Test
    fun shouldCreateAssignment() = testApp {
        val event = createEvent()
        val user = createUser()
        val role = createRole()

        val request = EventAssignmentCreateRequest(user, role)

        httpClient.post(Events.Event.Assignments(Events.Event(event.id, Events()))) { setBody(request) }
            .apply {
                expectThat(status).isEqualTo(HttpStatusCode.OK)
                expectThat(body<EventAssignmentModel>()) {
                    get { eventId }.isEqualTo(event.id)
                    get { userId }.isEqualTo(user)
                    get { roleId }.isEqualTo(role)
                    get { status }.isEqualTo(EventAssignmentStatus.UNCONFIRMED)
                }
            }
    }

    @Test
    fun shouldUpdateAssignment() = testApp {
        val event = createEvent()
        val user = createUser()
        val role = createRole()

        val createRequest = EventAssignmentCreateRequest(user, role)
        httpClient.post(Events.Event.Assignments(Events.Event(event.id, Events()))) { setBody(createRequest) }
            .body<EventAssignmentModel>()

        val updateRequest = EventAssignmentUpdateRequest(status = EventAssignmentStatus.ACCEPTED)

        httpClient.patch(
            Events.Event.Assignments.Assignment(
                user,
                role,
                Events.Event.Assignments(Events.Event(event.id, Events())),
            ),
        ) { setBody(updateRequest) }
            .apply {
                expectThat(status).isEqualTo(HttpStatusCode.OK)
                expectThat(body<EventAssignmentModel>()) {
                    get { eventId }.isEqualTo(event.id)
                    get { userId }.isEqualTo(user)
                    get { roleId }.isEqualTo(role)
                    get { status }.isEqualTo(EventAssignmentStatus.ACCEPTED)
                }
            }
    }

    @Test
    fun shouldRespondNotFoundWhenUpdatingUnknownAssignment() = testApp {
        val event = createEvent()

        httpClient.patch(
            Events.Event.Assignments.Assignment(
                Uuid.random(),
                Uuid.random(),
                Events.Event.Assignments(Events.Event(event.id, Events())),
            ),
        ) { setBody(EventAssignmentUpdateRequest(status = EventAssignmentStatus.ACCEPTED)) }
            .apply {
                expectThat(status).isEqualTo(HttpStatusCode.NotFound)
            }
    }

    @Test
    fun shouldDeleteAssignment() = testApp {
        val event = createEvent()
        val user = createUser()
        val role = createRole()

        val createRequest = EventAssignmentCreateRequest(user, role)
        httpClient.post(Events.Event.Assignments(Events.Event(event.id, Events()))) { setBody(createRequest) }

        httpClient.delete(
            Events.Event.Assignments.Assignment(
                user,
                role,
                Events.Event.Assignments(Events.Event(event.id, Events())),
            ),
        )
            .apply {
                expectThat(status).isEqualTo(HttpStatusCode.OK)
                expectThat(body<Map<String, Boolean>>()) {
                    get { get("isDeleted") }.isEqualTo(true)
                }
            }

        httpClient.get(Events.Event.Assignments(Events.Event(event.id, Events())))
            .apply {
                expectThat(status).isEqualTo(HttpStatusCode.OK)
                expectThat(body<List<EventAssignmentModel>>()).isEmpty()
            }
    }

    @Test
    fun shouldNotDeleteRoleThatIsAssigned() = testApp {
        val event = createEvent()
        val user = createUser()
        val area = httpClient.post(Areas()) { setBody(AreaRequest(faker.job().field() + Uuid.random())) }
            .body<AreaModel>()
        val areaResource = Areas.Area(area.id, Areas())
        val role = httpClient.post(Areas.Area.Roles(areaResource)) { setBody(RoleRequest(faker.job().position())) }
            .body<RoleModel>()
        httpClient.post(Events.Event.Assignments(Events.Event(event.id, Events()))) {
            setBody(EventAssignmentCreateRequest(user, role.id))
        }

        httpClient.delete(Areas.Area.Roles.Role(role.id, Areas.Area.Roles(areaResource)))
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
            type = listOf("SERVICE", "MEETING", "CONCERT", "OTHER").random(),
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

    private suspend fun ApplicationTestBuilder.createUser(): Uuid {
        val personRequest = PersonRequest(
            status = PersonStatus.ACTIVE,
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

        return transaction {
            UserTable.insertAndGetId {
                it[keycloakId] = Uuid.random()
                it[personId] = EntityID(person.id, PersonTable)
                it[email] = person.emailAddresses.first()
                it[status] = UserStatus.ACTIVE
            }.value
        }
    }

    private fun createRole(): Uuid = transaction {
        val areaId = AreaTable.insertAndGetId { it[name] = faker.job().field() + Uuid.random() }
        RoleTable.insertAndGetId {
            it[this.areaId] = areaId
            it[name] = faker.job().position()
        }.value
    }
}
