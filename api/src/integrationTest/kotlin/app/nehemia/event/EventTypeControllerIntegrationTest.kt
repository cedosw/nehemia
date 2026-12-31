package app.nehemia.event

import app.nehemia.core.ProblemCode
import app.nehemia.core.ProblemDetailsModel
import app.nehemia.testApp
import app.nehemia.testclasses.BaseTest
import io.ktor.client.call.*
import io.ktor.client.plugins.resources.*
import io.ktor.client.request.*
import io.ktor.client.statement.*
import io.ktor.http.*
import io.ktor.server.testing.*
import kotlinx.datetime.LocalDateTime
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put
import org.junit.Test
import strikt.api.expectThat
import strikt.assertions.contains
import strikt.assertions.containsExactly
import strikt.assertions.isEqualTo
import strikt.assertions.isFalse
import strikt.assertions.isTrue
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

@OptIn(ExperimentalUuidApi::class)
class EventTypeControllerIntegrationTest : BaseTest() {

    @Test
    fun shouldContainTheTypesOfTheMigration() = testApp {
        val types = listTypes()

        expectThat(types.map { it.name to it.color }) {
            contains("Gottesdienst" to EventTypeColor.SALBEI)
            contains("Sondergottesdienst" to EventTypeColor.HIMMEL)
            contains("Konzert" to EventTypeColor.TON)
            contains("Gemeindefest" to EventTypeColor.HONIG)
            contains("Feiertag" to EventTypeColor.FLIEDER)
        }
    }

    @Test
    fun shouldListTypesByNameWithEventCount() = testApp {
        val suffix = Uuid.random().toString()
        val second = create("zz B $suffix").body<EventTypeModel>()
        val first = create("zz a $suffix").body<EventTypeModel>()
        createEvent(second)
        createEvent(second)

        val own = listTypes().filter { it.name.endsWith(suffix) }

        expectThat(own.map { it.id to it.eventCount }).containsExactly(first.id to 0, second.id to 2)
    }

    @Test
    fun shouldUpdateArchiveRestoreAndDelete() = testApp {
        val type = create("Art " + Uuid.random()).body<EventTypeModel>()
        val renamed = "Neu " + Uuid.random()

        update(type, EventTypeRequest(renamed, EventTypeColor.LAGUNE, isDefault = false, isArchived = true)).apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
            expectThat(body<EventTypeModel>()) {
                get { name }.isEqualTo(renamed)
                get { color }.isEqualTo(EventTypeColor.LAGUNE)
                get { isArchived }.isTrue()
            }
        }
        update(type, EventTypeRequest(renamed, EventTypeColor.LAGUNE, isDefault = false, isArchived = false)).apply {
            expectThat(body<EventTypeModel>().isArchived).isFalse()
        }
        delete(type.id).apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
            expectThat(body<Map<String, Boolean>>()).isEqualTo(mapOf("isDeleted" to true))
        }
    }

    @Test
    fun shouldMoveTheDefaultSoThatThereIsExactlyOne() = testApp {
        val previous = listTypes().single { it.isDefault }
        val type = create("Art " + Uuid.random()).body<EventTypeModel>()

        update(type, EventTypeRequest(type.name, type.color, isDefault = true, isArchived = false)).apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
        }
        expectThat(listTypes().filter { it.isDefault }.map { it.id }).containsExactly(type.id)

        val created = create("Art " + Uuid.random(), isDefault = true).body<EventTypeModel>()
        expectThat(listTypes().filter { it.isDefault }.map { it.id }).containsExactly(created.id)

        update(previous, EventTypeRequest(previous.name, previous.color, isDefault = true, isArchived = false))
        expectThat(listTypes().filter { it.isDefault }.map { it.id }).containsExactly(previous.id)
    }

    @Test
    fun shouldNotAllowToDeselectArchiveOrDeleteTheDefault() = testApp {
        val default = listTypes().single { it.isDefault }

        update(default, EventTypeRequest(default.name, default.color, isDefault = false, isArchived = false)).apply {
            expectProblem(HttpStatusCode.BadRequest, ProblemCode.UNGUELTIGE_ANFRAGE)
        }
        update(default, EventTypeRequest(default.name, default.color, isDefault = true, isArchived = true)).apply {
            expectProblem(HttpStatusCode.Conflict, ProblemCode.VERANSTALTUNGSART_IST_STANDARD)
        }
        create("Art " + Uuid.random(), isDefault = true, isArchived = true).apply {
            expectProblem(HttpStatusCode.Conflict, ProblemCode.VERANSTALTUNGSART_IST_STANDARD)
        }
        delete(default.id).apply {
            expectProblem(HttpStatusCode.Conflict, ProblemCode.VERANSTALTUNGSART_IST_STANDARD)
        }
    }

    @Test
    fun shouldNotDeleteUsedType() = testApp {
        val type = create("Art " + Uuid.random()).body<EventTypeModel>()
        createEvent(type)

        delete(type.id).apply {
            expectProblem(HttpStatusCode.Conflict, ProblemCode.VERANSTALTUNGSART_IN_VERWENDUNG)
        }
    }

    @Test
    fun shouldNotAllowTheSameNameTwiceIgnoringCase() = testApp {
        val name = "Ärger " + Uuid.random()
        create(name)
        val other = create("Art " + Uuid.random()).body<EventTypeModel>()

        create(" ${name.uppercase()} ").apply {
            expectProblem(HttpStatusCode.Conflict, ProblemCode.VERANSTALTUNGSART_EXISTIERT)
        }
        update(other, EventTypeRequest(name.lowercase(), other.color, isDefault = false, isArchived = false)).apply {
            expectProblem(HttpStatusCode.Conflict, ProblemCode.VERANSTALTUNGSART_EXISTIERT)
        }
    }

    @Test
    fun shouldRejectBlankAndTooLongNames() = testApp {
        create("  ").apply { expectProblem(HttpStatusCode.BadRequest, ProblemCode.UNGUELTIGE_ANFRAGE) }
        create("a".repeat(51)).apply { expectProblem(HttpStatusCode.BadRequest, ProblemCode.UNGUELTIGE_ANFRAGE) }
    }

    @Test
    fun shouldRequireDefaultAndArchivedSoThatNothingIsRestoredSilently() = testApp {
        val name = "Art " + Uuid.random()
        val type = create(name, isArchived = true).body<EventTypeModel>()

        httpClient.put(EventTypes.EventType(type.id, EventTypes())) {
            contentType(ContentType.Application.Json)
            setBody(
                buildJsonObject {
                    put("name", name)
                    put("color", "SALBEI")
                },
            )
        }.apply { expectProblem(HttpStatusCode.BadRequest, ProblemCode.UNGUELTIGE_ANFRAGE) }

        expectThat(listTypes().single { it.id == type.id }.isArchived).isTrue()
    }

    @Test
    fun shouldRespondNotFoundWhenUpdatingUnknownType() = testApp {
        httpClient.put(EventTypes.EventType(Uuid.random(), EventTypes())) {
            setBody(EventTypeRequest("Art " + Uuid.random(), EventTypeColor.TON, isDefault = false, isArchived = false))
        }.apply { expectProblem(HttpStatusCode.NotFound, ProblemCode.NICHT_GEFUNDEN) }
    }

    private suspend fun ApplicationTestBuilder.listTypes(): List<EventTypeModel> = httpClient.get(EventTypes()).body()

    private suspend fun ApplicationTestBuilder.create(
        name: String,
        isDefault: Boolean = false,
        isArchived: Boolean = false,
    ): HttpResponse = httpClient.post(EventTypes()) {
        setBody(EventTypeRequest(name, EventTypeColor.SALBEI, isDefault, isArchived))
    }

    private suspend fun ApplicationTestBuilder.update(type: EventTypeModel, request: EventTypeRequest): HttpResponse =
        httpClient.put(EventTypes.EventType(type.id, EventTypes())) { setBody(request) }

    private suspend fun ApplicationTestBuilder.delete(id: Uuid): HttpResponse =
        httpClient.delete(EventTypes.EventType(id, EventTypes()))

    private suspend fun ApplicationTestBuilder.createEvent(type: EventTypeModel) {
        httpClient.post(Events()) {
            setBody(
                EventRequest(
                    name = null,
                    typeId = type.id,
                    startTime = LocalDateTime(2031, 1, 5, 10, 0),
                    endTime = LocalDateTime(2031, 1, 5, 11, 0),
                ),
            )
        }
    }

    private suspend fun HttpResponse.expectProblem(expectedStatus: HttpStatusCode, code: ProblemCode) {
        expectThat(status).isEqualTo(expectedStatus)
        expectThat(body<ProblemDetailsModel>().code).isEqualTo(code)
    }
}
