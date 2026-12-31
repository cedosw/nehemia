package app.nehemia.event

import app.nehemia.core.ProblemCode
import app.nehemia.core.ProblemDetailsModel
import app.nehemia.ministry.Ministries
import app.nehemia.ministry.MinistryModel
import app.nehemia.ministry.MinistryRequest
import app.nehemia.ministry.RoleModel
import app.nehemia.ministry.RoleRequest
import app.nehemia.person.PersonModel
import app.nehemia.person.PersonRequest
import app.nehemia.person.Persons
import app.nehemia.testApp
import app.nehemia.testclasses.BaseTest
import io.ktor.client.call.*
import io.ktor.client.plugins.resources.*
import io.ktor.client.request.*
import io.ktor.client.statement.*
import io.ktor.http.*
import io.ktor.server.testing.*
import kotlinx.datetime.LocalDate
import kotlinx.datetime.LocalDateTime
import kotlinx.datetime.TimeZone
import kotlinx.datetime.toLocalDateTime
import kotlinx.serialization.json.JsonPrimitive
import org.junit.Test
import strikt.api.expectThat
import strikt.assertions.containsExactly
import strikt.assertions.isEqualTo
import kotlin.time.Clock
import kotlin.time.Duration.Companion.hours
import kotlin.time.Instant
import kotlin.uuid.Uuid

@OptIn(kotlin.uuid.ExperimentalUuidApi::class)
class EventControllerIntegrationTest : BaseTest() {

    @Test
    fun shouldListOnlyEventsOverlappingThePeriod() = testApp {
        createEvent("endet-vorher", "2101-02-27T10:00", "2101-02-28T23:00")
        createEvent("endet-zu-beginn", "2101-02-28T22:00", "2101-03-01T00:00")
        createEvent("ragt-hinein", "2101-02-27T18:00", "2101-03-01T12:00")
        createEvent("am-ersten-tag", "2101-03-01T00:00", "2101-03-01T01:00")
        createEvent("am-letzten-tag", "2101-03-31T23:00", "2101-03-31T23:30")
        createEvent("ragt-hinaus", "2101-03-31T20:00", "2101-04-02T10:00")
        createEvent("umschliesst", "2101-02-01T10:00", "2101-05-01T10:00")
        createEvent("beginnt-danach", "2101-04-01T00:00", "2101-04-01T10:00")

        httpClient.get(period("2101-03-01", "2101-03-31")).apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
            expectThat(body<List<EventModel>>().map { it.name }).containsExactly(
                "umschliesst",
                "ragt-hinein",
                "am-ersten-tag",
                "ragt-hinaus",
                "am-letzten-tag",
            )
        }
    }

    @Test
    fun shouldCountDistinctAssignedPersonsInTheEventList() = testApp {
        val staffed = httpClient.post(Events()) { setBody(randomEventRequest()) }.body<EventModel>()
        val unstaffed = httpClient.post(Events()) { setBody(randomEventRequest()) }.body<EventModel>()
        val person = createPerson()
        val role = createRole()
        listOf(person to role, person to createRole(), createPerson() to role).forEach { (assignee, assignedRole) ->
            httpClient.post(Events.Event.Assignments(Events.Event(staffed.id, Events()))) {
                setBody(EventAssignmentCreateRequest(assignee.id, assignedRole.id))
            }.apply { expectThat(status).isEqualTo(HttpStatusCode.OK) }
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
    fun shouldSortByStartTimeAndThenByTitle() = testApp {
        createEvent("Später", "2102-01-02T10:00", "2102-01-02T11:00")
        createEvent("Zweiter", "2102-01-01T10:00", "2102-01-01T11:00")
        val type = httpClient.post(EventTypes()) {
            setBody(EventTypeRequest("Mittendrin", EventTypeColor.STEIN, isDefault = false, isArchived = false))
        }.body<EventTypeModel>()
        createEvent(null, "2102-01-01T10:00", "2102-01-01T11:00", typeId = type.id)
        createEvent("Erster", "2102-01-01T10:00", "2102-01-01T11:00")

        httpClient.get(period("2102-01-01", "2102-01-02")).apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
            expectThat(body<List<EventModel>>().map { it.name ?: it.type.name })
                .containsExactly("Erster", "Mittendrin", "Zweiter", "Später")
        }
    }

    @Test
    fun shouldRequireBothBoundsOfThePeriod() = testApp {
        listOf("events", "events?from=2103-01-01", "events?to=2103-01-01", "events?from=morgen&to=2103-01-01")
            .forEach { url ->
                httpClient.get(url).apply {
                    expectThat(status).isEqualTo(HttpStatusCode.BadRequest)
                    expectThat(body<ProblemDetailsModel>().code).isEqualTo(ProblemCode.UNGUELTIGE_ANFRAGE)
                }
            }
    }

    @Test
    fun shouldRejectPeriodEndingBeforeItStarts() = testApp {
        httpClient.get(period("2103-01-02", "2103-01-01")).apply {
            expectThat(status).isEqualTo(HttpStatusCode.BadRequest)
            expectThat(body<ProblemDetailsModel>().code).isEqualTo(ProblemCode.UNGUELTIGE_ANFRAGE)
        }
    }

    @Test
    fun shouldAllowPeriodsOfAtMost400Days() = testApp {
        httpClient.get(period("2103-01-01", "2104-02-04")).apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
        }

        httpClient.get(period("2103-01-01", "2104-02-05")).apply {
            expectThat(status).isEqualTo(HttpStatusCode.BadRequest)
            expectThat(body<ProblemDetailsModel>().code).isEqualTo(ProblemCode.ZEITRAUM_ZU_LANG)
        }
    }

    @Test
    fun shouldCreateEvent() = testApp {
        val eventRequest = randomEventRequest()

        httpClient.post(Events()) { setBody(eventRequest) }
            .apply {
                expectThat(status).isEqualTo(HttpStatusCode.OK)
                expectThat(body<EventModel>()) {
                    get { name }.isEqualTo(eventRequest.name)
                    get { type.id }.isEqualTo(eventRequest.typeId)
                    get { startTime }.isEqualTo(eventRequest.startTime)
                    get { endTime }.isEqualTo(eventRequest.endTime)
                    get { location }.isEqualTo(eventRequest.location)
                    get { description }.isEqualTo(eventRequest.description)
                }
            }
    }

    @Test
    fun shouldUpdateEvent() = testApp {
        val createEventRequest = randomEventRequest()
        val createdEvent = httpClient.post(Events()) { setBody(createEventRequest) }.body<EventModel>()

        val updateEventRequest = createEventRequest.copy(
            name = faker.app().name(),
            typeId = createEventType().id,
            location = faker.address().fullAddress(),
        )

        httpClient.put(Events.Event(createdEvent.id, Events())) { setBody(updateEventRequest) }
            .apply {
                expectThat(status).isEqualTo(HttpStatusCode.OK)
                expectThat(body<EventModel>()) {
                    get { name }.isEqualTo(updateEventRequest.name)
                    get { type.id }.isEqualTo(updateEventRequest.typeId)
                    get { location }.isEqualTo(updateEventRequest.location)
                    get { startTime }.isEqualTo(updateEventRequest.startTime)
                    get { endTime }.isEqualTo(updateEventRequest.endTime)
                }
            }
    }

    @Test
    fun shouldDeleteEvent() = testApp {
        val createdEvent = httpClient.post(Events()) { setBody(randomEventRequest()) }.body<EventModel>()

        httpClient.get(Events.Event(createdEvent.id, Events()))
            .apply {
                expectThat(status).isEqualTo(HttpStatusCode.OK)
            }

        httpClient.delete(Events.Event(createdEvent.id, Events()))
            .apply {
                expectThat(status).isEqualTo(HttpStatusCode.OK)
                expectThat(body<Map<String, Boolean>>()) {
                    get { get("isDeleted") }.isEqualTo(true)
                }
            }

        httpClient.get(Events.Event(createdEvent.id, Events()))
            .apply {
                expectThat(status).isEqualTo(HttpStatusCode.NotFound)
            }
    }

    @Test
    fun shouldRespondNotFoundWhenUpdatingUnknownEvent() = testApp {
        httpClient.put(Events.Event(Uuid.random(), Events())) { setBody(randomEventRequest()) }
            .apply {
                expectThat(status).isEqualTo(HttpStatusCode.NotFound)
            }
    }

    private suspend fun ApplicationTestBuilder.createPerson(): PersonModel =
        httpClient.post(Persons()) { setBody(PersonRequest(faker.name().firstName(), faker.name().lastName())) }.body()

    private suspend fun ApplicationTestBuilder.createRole(): RoleModel {
        val ministry = httpClient.post(Ministries()) {
            setBody(MinistryRequest("Bereich " + Uuid.random()))
        }.body<MinistryModel>()
        return httpClient.post(Ministries.Ministry.Roles(Ministries.Ministry(ministry.id, Ministries()))) {
            setBody(RoleRequest("Rolle " + Uuid.random()))
        }.body()
    }

    private fun period(from: String, to: String) = Events.Period(LocalDate.parse(from), LocalDate.parse(to))

    private suspend fun ApplicationTestBuilder.createEvent(
        name: String?,
        startTime: String,
        endTime: String,
        typeId: Uuid? = null,
    ) {
        val request = EventRequest(
            name = name,
            typeId = typeId ?: defaultEventTypeId(),
            startTime = LocalDateTime.parse(startTime),
            endTime = LocalDateTime.parse(endTime),
        )
        httpClient.post(Events()) { setBody(request) }.apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
        }
    }

    @Test
    fun shouldRejectArchivedTypeForNewEventsButKeepItOnExistingOnes() = testApp {
        val type = createEventType()
        val request = randomEventRequest().copy(typeId = type.id)
        val event = httpClient.post(Events()) { setBody(request) }.body<EventModel>()
        val otherEvent = httpClient.post(Events()) { setBody(randomEventRequest()) }.body<EventModel>()
        archive(type)

        httpClient.post(Events()) { setBody(request) }.apply { expectArchivedType() }
        httpClient.put(Events.Event(otherEvent.id, Events())) { setBody(request) }.apply { expectArchivedType() }
        httpClient.put(Events.Event(event.id, Events())) { setBody(request.copy(name = "Neuer Name")) }.apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
            expectThat(body<EventModel>()) {
                get { name }.isEqualTo("Neuer Name")
                get { this.type.id }.isEqualTo(type.id)
            }
        }
    }

    @Test
    fun shouldRespondBadRequestForUnknownType() = testApp {
        httpClient.post(Events()) { setBody(randomEventRequest().copy(typeId = Uuid.random())) }.apply {
            expectThat(status).isEqualTo(HttpStatusCode.BadRequest)
            expectThat(body<ProblemDetailsModel>().code).isEqualTo(ProblemCode.UNGUELTIGE_ANFRAGE)
        }
    }

    private suspend fun HttpResponse.expectArchivedType() {
        expectThat(status).isEqualTo(HttpStatusCode.Conflict)
        expectThat(body<ProblemDetailsModel>().code).isEqualTo(ProblemCode.VERANSTALTUNGSART_ARCHIVIERT)
    }

    private suspend fun ApplicationTestBuilder.createEventType(): EventTypeModel = httpClient.post(EventTypes()) {
        setBody(EventTypeRequest("Art " + Uuid.random(), EventTypeColor.STEIN, isDefault = false, isArchived = false))
    }.body()

    private suspend fun ApplicationTestBuilder.archive(type: EventTypeModel) {
        httpClient.put(EventTypes.EventType(type.id, EventTypes())) {
            setBody(EventTypeRequest(type.name, type.color, isDefault = false, isArchived = true))
        }
    }

    private suspend fun ApplicationTestBuilder.randomEventRequest(): EventRequest {
        val nowInWholeSecondsAsPostgresStoresNoNanoseconds = Instant.fromEpochSeconds(Clock.System.now().epochSeconds)
        val start = nowInWholeSecondsAsPostgresStoresNoNanoseconds + 1.hours
        val end = start + 2.hours

        return EventRequest(
            name = faker.app().name(),
            typeId = defaultEventTypeId(),
            startTime = start.toLocalDateTime(TimeZone.UTC),
            endTime = end.toLocalDateTime(TimeZone.UTC),
            location = faker.address().fullAddress(),
            description = faker.lorem().paragraph(),
            sequence = mapOf(
                "worship" to JsonPrimitive("Song 1, Song 2"),
                "sermon" to JsonPrimitive("Pastor John"),
            ),
        )
    }
}
