package app.nehemia.event

import app.nehemia.core.ProblemCode
import app.nehemia.core.ProblemDetailsModel
import app.nehemia.testApp
import app.nehemia.testclasses.BaseTest
import io.ktor.client.call.*
import io.ktor.client.plugins.resources.*
import io.ktor.client.request.*
import io.ktor.http.*
import io.ktor.server.testing.*
import kotlinx.datetime.DayOfWeek
import kotlinx.datetime.LocalDate
import kotlinx.datetime.LocalTime
import org.junit.Test
import strikt.api.expectThat
import strikt.assertions.all
import strikt.assertions.hasSize
import strikt.assertions.isEmpty
import strikt.assertions.isEqualTo
import strikt.assertions.map
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

@OptIn(ExperimentalUuidApi::class)
class EventSeriesIntegrationTest : BaseTest() {

    @Test
    fun shouldCreateOneEventPerMatchingWeekday() = testApp {
        val request = randomSeriesRequest()

        httpClient.post(Events.Series(Events())) { setBody(request) }
            .apply {
                expectThat(status).isEqualTo(HttpStatusCode.OK)
                expectThat(body<EventSeriesModel>()) {
                    get { skipped }.isEmpty()
                    get { created }.hasSize(9)
                    get { created }.all {
                        get { type.id }.isEqualTo(request.typeId)
                        get { name }.isEqualTo(request.name)
                        get { location }.isEqualTo(request.location)
                        get { description }.isEqualTo(request.description)
                        get { startTime.dayOfWeek }.isEqualTo(DayOfWeek.SUNDAY)
                        get { startTime.time }.isEqualTo(LocalTime(10, 0))
                        get { endTime.time }.isEqualTo(LocalTime(11, 30))
                    }
                    get { created }.map { it.startTime.date }.get { first() }.isEqualTo(LocalDate(2026, 4, 5))
                    get { created }.map { it.startTime.date }.get { last() }.isEqualTo(LocalDate(2026, 5, 31))
                }
            }
    }

    @Test
    fun shouldSkipEventsThatAlreadyExist() = testApp {
        val request = randomSeriesRequest()
        val firstSeries = httpClient.post(Events.Series(Events())) { setBody(request) }.body<EventSeriesModel>()

        httpClient.post(Events.Series(Events())) { setBody(request) }
            .apply {
                expectThat(status).isEqualTo(HttpStatusCode.OK)
                expectThat(body<EventSeriesModel>()) {
                    get { created }.isEmpty()
                    get { skipped }.map { it.id }.isEqualTo(firstSeries.created.map { it.id })
                }
            }
    }

    @Test
    fun shouldOnlySkipWeeksWithSameTypeAtSameStartTime() = testApp {
        val request = randomSeriesRequest()
        httpClient.post(Events.Series(Events())) { setBody(request) }
        val otherType = createEventType()

        httpClient.post(Events.Series(Events())) { setBody(request.copy(typeId = otherType.id)) }.apply {
            expectThat(body<EventSeriesModel>()) {
                get { skipped }.isEmpty()
                get { created }.hasSize(9)
            }
        }
        httpClient.post(Events.Series(Events())) { setBody(request.copy(startTime = LocalTime(18, 0))) }.apply {
            expectThat(body<EventSeriesModel>()) {
                get { skipped }.isEmpty()
                get { created }.hasSize(9)
            }
        }
    }

    @Test
    fun shouldRejectArchivedTypeForSeries() = testApp {
        val type = createEventType()
        httpClient.put(EventTypes.EventType(type.id, EventTypes())) {
            setBody(EventTypeRequest(type.name, type.color, isDefault = false, isArchived = true))
        }

        httpClient.post(Events.Series(Events())) { setBody(randomSeriesRequest().copy(typeId = type.id)) }.apply {
            expectThat(status).isEqualTo(HttpStatusCode.Conflict)
            expectThat(body<ProblemDetailsModel>().code).isEqualTo(ProblemCode.VERANSTALTUNGSART_ARCHIVIERT)
        }
    }

    @Test
    fun shouldKeepLocalStartTimeAcrossDaylightSavingChange() = testApp {
        val request = randomSeriesRequest().copy(from = LocalDate(2026, 3, 15), to = LocalDate(2026, 4, 12))

        httpClient.post(Events.Series(Events())) { setBody(request) }
            .apply {
                expectThat(status).isEqualTo(HttpStatusCode.OK)
                expectThat(body<EventSeriesModel>().created) {
                    map { it.startTime.date }.isEqualTo(
                        listOf(
                            LocalDate(2026, 3, 15),
                            LocalDate(2026, 3, 22),
                            LocalDate(2026, 3, 29),
                            LocalDate(2026, 4, 5),
                            LocalDate(2026, 4, 12),
                        ),
                    )
                    all { get { startTime.time }.isEqualTo(LocalTime(10, 0)) }
                }
            }
    }

    @Test
    fun shouldRespondBadRequestWhenPeriodIsLongerThanOneYear() = testApp {
        val request = randomSeriesRequest().copy(from = LocalDate(2026, 4, 1), to = LocalDate(2027, 4, 2))

        httpClient.post(Events.Series(Events())) { setBody(request) }
            .apply {
                expectThat(status).isEqualTo(HttpStatusCode.BadRequest)
                expectThat(contentType()?.withoutParameters()).isEqualTo(ContentType.Application.ProblemJson)
                expectThat(body<ProblemDetailsModel>().code).isEqualTo(ProblemCode.ZEITRAUM_ZU_LANG)
            }
    }

    @Test
    fun shouldRespondBadRequestWhenPeriodEndsBeforeItStarts() = testApp {
        val request = randomSeriesRequest().copy(from = LocalDate(2026, 5, 31), to = LocalDate(2026, 4, 1))

        httpClient.post(Events.Series(Events())) { setBody(request) }
            .apply {
                expectThat(status).isEqualTo(HttpStatusCode.BadRequest)
                expectThat(body<ProblemDetailsModel>().code).isEqualTo(ProblemCode.UNGUELTIGE_ANFRAGE)
            }
    }

    @Test
    fun shouldRespondBadRequestWhenDurationIsNotPositive() = testApp {
        val request = randomSeriesRequest().copy(durationMinutes = 0)

        httpClient.post(Events.Series(Events())) { setBody(request) }
            .apply {
                expectThat(status).isEqualTo(HttpStatusCode.BadRequest)
                expectThat(body<ProblemDetailsModel>().code).isEqualTo(ProblemCode.UNGUELTIGE_ANFRAGE)
            }
    }

    @Test
    fun shouldAcceptPeriodOfExactlyOneYear() = testApp {
        val request = randomSeriesRequest().copy(from = LocalDate(2026, 4, 1), to = LocalDate(2027, 4, 1))

        httpClient.post(Events.Series(Events())) { setBody(request) }
            .apply {
                expectThat(status).isEqualTo(HttpStatusCode.OK)
            }
    }

    private suspend fun ApplicationTestBuilder.createEventType(): EventTypeModel = httpClient.post(EventTypes()) {
        setBody(EventTypeRequest("Art " + Uuid.random(), EventTypeColor.HONIG, isDefault = false, isArchived = false))
    }.body()

    private suspend fun ApplicationTestBuilder.randomSeriesRequest() = EventSeriesRequest(
        from = LocalDate(2026, 4, 1),
        to = LocalDate(2026, 5, 31),
        weekday = DayOfWeek.SUNDAY,
        startTime = LocalTime(10, 0),
        durationMinutes = 90,
        typeId = createEventType().id,
        name = faker.app().name(),
        location = faker.address().city(),
        description = faker.lorem().sentence(),
    )
}
