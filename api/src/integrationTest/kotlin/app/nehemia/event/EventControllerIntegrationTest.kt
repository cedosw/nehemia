package app.nehemia.event

import app.nehemia.testApp
import app.nehemia.testclasses.BaseTest
import io.ktor.client.call.*
import io.ktor.client.plugins.resources.*
import io.ktor.client.request.*
import io.ktor.http.*
import kotlinx.datetime.TimeZone
import kotlinx.datetime.toLocalDateTime
import kotlinx.serialization.json.JsonPrimitive
import org.junit.Test
import strikt.api.expectThat
import strikt.assertions.hasSize
import strikt.assertions.isEqualTo
import kotlin.time.Clock
import kotlin.time.Duration.Companion.hours
import kotlin.time.Instant
import kotlin.uuid.Uuid

@OptIn(kotlin.uuid.ExperimentalUuidApi::class)
class EventControllerIntegrationTest : BaseTest() {

    @Test
    fun shouldGetEventList() = testApp {
        val initialSize = httpClient.get(Events()).body<List<EventModel>>().size

        val eventCount = 3

        repeat(eventCount) {
            httpClient.post(Events()) { setBody(randomEventRequest()) }
        }

        httpClient.get(Events())
            .apply {
                expectThat(status).isEqualTo(HttpStatusCode.OK)
                expectThat(body<List<EventModel>>()).hasSize(initialSize + eventCount)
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
                    get { type }.isEqualTo(eventRequest.type)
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
            type = "CONCERT",
            location = faker.address().fullAddress(),
        )

        httpClient.put(Events.Event(createdEvent.id, Events())) { setBody(updateEventRequest) }
            .apply {
                expectThat(status).isEqualTo(HttpStatusCode.OK)
                expectThat(body<EventModel>()) {
                    get { name }.isEqualTo(updateEventRequest.name)
                    get { type }.isEqualTo(updateEventRequest.type)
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

    private fun randomEventRequest(): EventRequest {
        val nowInWholeSecondsAsPostgresStoresNoNanoseconds = Instant.fromEpochSeconds(Clock.System.now().epochSeconds)
        val start = nowInWholeSecondsAsPostgresStoresNoNanoseconds + 1.hours
        val end = start + 2.hours

        return EventRequest(
            name = faker.app().name(),
            type = listOf("SERVICE", "MEETING", "CONCERT", "OTHER").random(),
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
