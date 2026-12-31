@file:OptIn(ExperimentalUuidApi::class)

package app.nehemia.availability

import app.nehemia.core.ProblemCode
import app.nehemia.core.ProblemDetailsModel
import app.nehemia.event.EventModel
import app.nehemia.event.EventRequest
import app.nehemia.event.Events
import app.nehemia.ministry.Ministries
import app.nehemia.ministry.MinistryModel
import app.nehemia.ministry.MinistryRequest
import app.nehemia.ministry.RoleModel
import app.nehemia.ministry.RoleRequest
import app.nehemia.person.AddressRequest
import app.nehemia.person.Gender
import app.nehemia.person.PersonModel
import app.nehemia.person.PersonRequest
import app.nehemia.person.PersonRolesRequest
import app.nehemia.person.Persons
import app.nehemia.testApp
import app.nehemia.testclasses.BaseTest
import app.nehemia.user.PersonalLinkModel
import app.nehemia.user.PersonalLinks
import io.ktor.client.HttpClient
import io.ktor.client.call.*
import io.ktor.client.plugins.resources.*
import io.ktor.client.request.*
import io.ktor.client.statement.HttpResponse
import io.ktor.http.*
import io.ktor.server.testing.ApplicationTestBuilder
import kotlinx.coroutines.async
import kotlinx.coroutines.awaitAll
import kotlinx.coroutines.coroutineScope
import kotlinx.datetime.LocalDateTime
import kotlinx.datetime.TimeZone
import kotlinx.datetime.toLocalDateTime
import org.junit.Test
import strikt.api.expectThat
import strikt.assertions.containsExactly
import strikt.assertions.hasSize
import strikt.assertions.isEmpty
import strikt.assertions.isEqualTo
import strikt.assertions.isNotNull
import strikt.assertions.isNull
import kotlin.time.Clock
import kotlin.time.Duration.Companion.days
import kotlin.time.Duration.Companion.hours
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

class MyAvailabilityIntegrationTest : BaseTest() {
    private val requests = AvailabilityRequests()
    private val myRequests = MyAvailabilityRequests()

    @Test
    fun shouldListRunningRequestOfMinistryWithZeroAnswered() = testApp {
        val ministry = createMinistry()
        val events = listOf(createEvent(1), createEvent(2))
        val request = createRequest(ministry, events)
        val musician = createMusician(ministry)

        musician.client.get(myRequests).apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
            expectThat(body<List<MyAvailabilityRequestSummaryModel>>().single()) {
                get { id }.isEqualTo(request.id)
                get { title }.isEqualTo(request.title)
                get { ministryName }.isEqualTo(ministry.name)
                get { deadline }.isEqualTo(request.deadline)
                get { plannerName }.isNotNull()
                get { eventCount }.isEqualTo(2)
                get { answeredEventCount }.isEqualTo(0)
            }
        }
    }

    @Test
    fun shouldShowEventsOfRequestWithOwnAnswers() = testApp {
        val ministry = createMinistry()
        val events = listOf(createEvent(2), createEvent(1))
        val request = createRequest(ministry, events)
        val musician = createMusician(ministry)
        musician.client.setAvailability(events[1], AvailabilityAnswer.YES, "Gern")

        musician.client.get(MyAvailabilityRequests.Request(request.id)).apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
            expectThat(body<MyAvailabilityRequestModel>()) {
                get { id }.isEqualTo(request.id)
                get { ministryName }.isEqualTo(ministry.name)
                get { generalComment }.isNull()
                get { this.events.map { it.eventId } }.containsExactly(events[1].id, events[0].id)
                get { this.events.map { it.answer } }.containsExactly(AvailabilityAnswer.YES, null)
                get { this.events.map { it.comment } }.containsExactly("Gern", null)
                get { this.events.first().name }.isEqualTo(events[1].name)
                get { this.events.first().description }.isEqualTo(events[1].description)
                get { this.events.first().type }.isEqualTo(events[1].type.name)
            }
        }
    }

    @Test
    fun shouldSetAndChangeAvailabilityAndShowItInPlanning() = testApp {
        val ministry = createMinistry()
        val events = listOf(createEvent(1), createEvent(2))
        val request = createRequest(ministry, events)
        val musician = createMusician(ministry)

        musician.client.put(MyAvailabilities(events[0].id)) {
            setBody(MyAvailabilityRequest(AvailabilityAnswer.IF_NEEDED, " Nur abends "))
        }.apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
            expectThat(body<MyAvailabilityEventModel>()) {
                get { answer }.isEqualTo(AvailabilityAnswer.IF_NEEDED)
                get { comment }.isEqualTo("Nur abends")
            }
        }
        musician.client.setAvailability(events[0], AvailabilityAnswer.NO, null)
        musician.client.get(myRequests).body<List<MyAvailabilityRequestSummaryModel>>().single().apply {
            expectThat(answeredEventCount).isEqualTo(1)
        }
        musician.client.put(MyAvailabilityRequests.Request.Comment(MyAvailabilityRequests.Request(request.id))) {
            setBody(MyGeneralCommentRequest("Im August im Urlaub"))
        }.apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
            expectThat(body<MyAvailabilityRequestModel>().generalComment).isEqualTo("Im August im Urlaub")
        }

        val planned = httpClient.get(
            AvailabilityRequests.Request.Planning(AvailabilityRequests.Request(request.id, requests)),
        ).body<AvailabilityPlanningModel>().persons.single { it.id == musician.person.id }
        expectThat(planned) {
            get { availabilities }.hasSize(1)
            get { availabilities.single().eventId }.isEqualTo(events[0].id)
            get { availabilities.single().answer }.isEqualTo(AvailabilityAnswer.NO)
            get { availabilities.single().comment }.isNull()
            get { generalComment }.isEqualTo("Im August im Urlaub")
            get { responseStatus }.isEqualTo(AvailabilityResponseStatus.INCOMPLETE)
        }
    }

    @Test
    fun shouldRemoveGeneralCommentWhenEmpty() = testApp {
        val ministry = createMinistry()
        val request = createRequest(ministry, listOf(createEvent()))
        val musician = createMusician(ministry)
        val resource = MyAvailabilityRequests.Request.Comment(MyAvailabilityRequests.Request(request.id))
        musician.client.put(resource) { setBody(MyGeneralCommentRequest("Hinweis")) }

        musician.client.put(resource) { setBody(MyGeneralCommentRequest(" ")) }.apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
            expectThat(body<MyAvailabilityRequestModel>().generalComment).isNull()
        }
    }

    @Test
    fun shouldAllowChangingAfterDeadline() = testApp {
        val ministry = createMinistry()
        val event = createEvent()
        val request = createRequest(ministry, listOf(event), deadline = daysAgo(3))
        val musician = createMusician(ministry)

        musician.client.get(myRequests).body<List<MyAvailabilityRequestSummaryModel>>().apply {
            expectThat(map { it.id }).containsExactly(request.id)
        }
        musician.client.put(MyAvailabilities(event.id)) {
            setBody(MyAvailabilityRequest(AvailabilityAnswer.YES))
        }.apply { expectThat(status).isEqualTo(HttpStatusCode.OK) }
        musician.client.put(MyAvailabilityRequests.Request.Comment(MyAvailabilityRequests.Request(request.id))) {
            setBody(MyGeneralCommentRequest("Spät, aber da"))
        }.apply { expectThat(status).isEqualTo(HttpStatusCode.OK) }
    }

    @Test
    fun shouldHideClosedRequestAndRejectChanges() = testApp {
        val ministry = createMinistry()
        val event = createEvent()
        val request = createRequest(ministry, listOf(event))
        val musician = createMusician(ministry)
        closeRequest(request)

        musician.client.get(myRequests).apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
            expectThat(body<List<MyAvailabilityRequestSummaryModel>>()).isEmpty()
        }
        musician.client.get(MyAvailabilityRequests.Request(request.id)).apply {
            expectThat(status).isEqualTo(HttpStatusCode.NotFound)
        }
        musician.client.put(MyAvailabilities(event.id)) {
            setBody(MyAvailabilityRequest(AvailabilityAnswer.YES))
        }.expectAbfrageAbgeschlossen()
        musician.client.put(MyAvailabilityRequests.Request.Comment(MyAvailabilityRequests.Request(request.id))) {
            setBody(MyGeneralCommentRequest("Zu spät"))
        }.expectAbfrageAbgeschlossen()
    }

    @Test
    fun shouldKeepEventInClosedAndRunningRequestChangeable() = testApp {
        val ministry = createMinistry()
        val shared = createEvent(1)
        val closed = createRequest(ministry, listOf(shared))
        createRequest(ministry, listOf(shared, createEvent(2)))
        val musician = createMusician(ministry)
        closeRequest(closed)

        musician.client.put(MyAvailabilities(shared.id)) {
            setBody(MyAvailabilityRequest(AvailabilityAnswer.IF_NEEDED))
        }.apply { expectThat(status).isEqualTo(HttpStatusCode.OK) }
        expectThat(musician.client.get(myRequests).body<List<MyAvailabilityRequestSummaryModel>>()).hasSize(1)
    }

    @Test
    fun shouldNotShowRequestOfMinistryWithoutRoleOfPerson() = testApp {
        val ministry = createMinistry()
        val otherMinistry = createMinistry()
        val event = createEvent()
        val request = createRequest(ministry, listOf(event))
        val outsider = createMusician(otherMinistry)

        outsider.client.get(myRequests).apply {
            expectThat(body<List<MyAvailabilityRequestSummaryModel>>()).isEmpty()
        }
        outsider.client.get(MyAvailabilityRequests.Request(request.id)).apply {
            expectThat(status).isEqualTo(HttpStatusCode.NotFound)
        }
        outsider.client.put(MyAvailabilityRequests.Request.Comment(MyAvailabilityRequests.Request(request.id))) {
            setBody(MyGeneralCommentRequest("Hallo"))
        }.apply { expectThat(status).isEqualTo(HttpStatusCode.NotFound) }
        outsider.client.put(MyAvailabilities(event.id)) {
            setBody(MyAvailabilityRequest(AvailabilityAnswer.YES))
        }.expectAbfrageAbgeschlossen()
    }

    @Test
    fun shouldRespondNotFoundForUnknownRequestAndEvent() = testApp {
        val musician = createMusician(createMinistry())

        musician.client.get(MyAvailabilityRequests.Request(Uuid.random())).apply {
            expectThat(status).isEqualTo(HttpStatusCode.NotFound)
        }
        musician.client.put(MyAvailabilities(Uuid.random())) {
            setBody(MyAvailabilityRequest(AvailabilityAnswer.YES))
        }.apply { expectThat(status).isEqualTo(HttpStatusCode.NotFound) }
    }

    @Test
    fun shouldKeepAnswersOfDifferentPersonsApart() = testApp {
        val ministry = createMinistry()
        val event = createEvent()
        createRequest(ministry, listOf(event))
        val first = createMusician(ministry)
        val second = createMusician(ministry)

        first.client.setAvailability(event, AvailabilityAnswer.YES, "Ich")

        val secondRequest = second.client.get(myRequests).body<List<MyAvailabilityRequestSummaryModel>>().single()
        expectThat(secondRequest.answeredEventCount).isEqualTo(0)
    }

    @Test
    fun shouldAcceptConcurrentAnswersOnSameRequest() = testApp {
        val ministry = createMinistry()
        val events = listOf(createEvent(1), createEvent(2))
        val request = createRequest(ministry, events)
        val musicians = List(CONCURRENT_MUSICIANS) { createMusician(ministry) }

        val statuses = coroutineScope {
            musicians.flatMap { musician ->
                events.map { event ->
                    async {
                        musician.client.put(MyAvailabilities(event.id)) {
                            setBody(MyAvailabilityRequest(AvailabilityAnswer.YES))
                        }.status
                    }
                } + async {
                    musician.client.put(
                        MyAvailabilityRequests.Request.Comment(MyAvailabilityRequests.Request(request.id)),
                    ) {
                        setBody(MyGeneralCommentRequest("Kommentar"))
                    }.status
                }
            }.awaitAll()
        }

        expectThat(statuses).containsExactly(List(CONCURRENT_MUSICIANS * (events.size + 1)) { HttpStatusCode.OK })
        musicians.forEach {
            val summary = it.client.get(myRequests).body<List<MyAvailabilityRequestSummaryModel>>().single()
            expectThat(summary.answeredEventCount).isEqualTo(events.size)
        }
    }

    private class Musician(val person: PersonModel, val client: HttpClient)

    private suspend fun HttpClient.setAvailability(event: EventModel, answer: AvailabilityAnswer, comment: String?) {
        put(MyAvailabilities(event.id)) { setBody(MyAvailabilityRequest(answer, comment)) }.apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
        }
    }

    private suspend fun HttpResponse.expectAbfrageAbgeschlossen() {
        expectThat(status).isEqualTo(HttpStatusCode.Conflict)
        expectThat(body<ProblemDetailsModel>().code).isEqualTo(ProblemCode.ABFRAGE_ABGESCHLOSSEN)
    }

    private fun now(): LocalDateTime = Clock.System.now().toLocalDateTime(TimeZone.UTC)

    private fun daysAgo(days: Int): LocalDateTime = (Clock.System.now() - days.days).toLocalDateTime(TimeZone.UTC)

    private suspend fun ApplicationTestBuilder.createMinistry(): MinistryModel =
        httpClient.post(Ministries()) { setBody(MinistryRequest("Bereich " + Uuid.random())) }.body()

    private suspend fun ApplicationTestBuilder.createEvent(daysAhead: Int = 1): EventModel {
        val start = Clock.System.now() + daysAhead.days
        return httpClient.post(Events()) {
            setBody(
                EventRequest(
                    name = faker.app().name(),
                    typeId = defaultEventTypeId(),
                    description = faker.lorem().sentence(),
                    startTime = start.toLocalDateTime(TimeZone.UTC),
                    endTime = (start + 2.hours).toLocalDateTime(TimeZone.UTC),
                ),
            )
        }.body()
    }

    private suspend fun ApplicationTestBuilder.createRequest(
        ministry: MinistryModel,
        events: List<EventModel>,
        deadline: LocalDateTime = now(),
    ): AvailabilityRequestModel = httpClient.post(requests) {
        setBody(
            AvailabilityRequestCreateRequest(
                ministry.id,
                "Abfrage " + Uuid.random(),
                deadline,
                events.map {
                    it.id
                },
            ),
        )
    }.body()

    private suspend fun ApplicationTestBuilder.closeRequest(request: AvailabilityRequestModel) {
        httpClient.post(AvailabilityRequests.Request.Close(AvailabilityRequests.Request(request.id, requests))).apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
        }
    }

    private suspend fun ApplicationTestBuilder.createMusician(ministry: MinistryModel): Musician {
        val person = httpClient.post(Persons()) {
            setBody(
                PersonRequest(
                    isMember = true,
                    gender = Gender.FEMALE,
                    firstName = faker.name().firstName(),
                    lastName = faker.name().lastName(),
                    emailAddresses = listOf(faker.internet().emailAddress()),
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
        val role = httpClient.post(Ministries.Ministry.Roles(Ministries.Ministry(ministry.id, Ministries()))) {
            setBody(RoleRequest("Rolle " + Uuid.random()))
        }.body<RoleModel>()
        httpClient.put(Persons.Person.Roles(Persons.Person(person.id, Persons()))) {
            setBody(PersonRolesRequest(listOf(role.id)))
        }
        val link = httpClient.post(PersonalLinks(person.id)).body<PersonalLinkModel>()
        return Musician(person, httpClientWithToken(link.url.substringAfterLast("/l/")))
    }
}

private const val CONCURRENT_MUSICIANS = 5
