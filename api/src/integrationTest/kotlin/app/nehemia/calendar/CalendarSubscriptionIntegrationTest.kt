package app.nehemia.calendar

import app.nehemia.core.CHURCH_TIME_ZONE_ID
import app.nehemia.core.ProblemCode
import app.nehemia.core.ProblemDetailsModel
import app.nehemia.event.EventAssignmentCreateRequest
import app.nehemia.event.EventModel
import app.nehemia.event.EventRequest
import app.nehemia.event.Events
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
import app.nehemia.testclasses.TestTokens
import app.nehemia.user.PersonPermissions
import app.nehemia.user.PersonPermissionsRequest
import app.nehemia.user.UserModel
import app.nehemia.user.UserRequest
import app.nehemia.user.UserStatus
import app.nehemia.user.Users
import ch.qos.logback.classic.Level
import ch.qos.logback.classic.Logger
import ch.qos.logback.classic.spi.ILoggingEvent
import ch.qos.logback.core.read.ListAppender
import io.ktor.client.HttpClient
import io.ktor.client.call.*
import io.ktor.client.plugins.resources.*
import io.ktor.client.request.*
import io.ktor.client.statement.*
import io.ktor.http.*
import io.ktor.server.testing.ApplicationTestBuilder
import kotlinx.coroutines.async
import kotlinx.coroutines.awaitAll
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.delay
import kotlinx.datetime.atTime
import kotlinx.datetime.toKotlinLocalDate
import net.fortuna.ical4j.data.CalendarBuilder
import net.fortuna.ical4j.model.Calendar
import net.fortuna.ical4j.model.Component
import net.fortuna.ical4j.model.component.CalendarComponent
import org.jetbrains.exposed.v1.jdbc.selectAll
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import org.jetbrains.exposed.v1.jdbc.update
import org.junit.Test
import org.slf4j.LoggerFactory
import strikt.api.expectThat
import strikt.assertions.any
import strikt.assertions.contains
import strikt.assertions.containsExactly
import strikt.assertions.containsExactlyInAnyOrder
import strikt.assertions.doesNotContain
import strikt.assertions.hasSize
import strikt.assertions.isEmpty
import strikt.assertions.isEqualTo
import strikt.assertions.isGreaterThan
import strikt.assertions.isLessThan
import strikt.assertions.isNotEqualTo
import strikt.assertions.isNotNull
import strikt.assertions.none
import strikt.assertions.startsWith
import java.io.StringReader
import java.time.Duration
import java.time.Instant
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.ZoneId
import java.time.ZoneOffset
import java.time.format.DateTimeFormatter
import java.util.TimeZone
import kotlin.jvm.optionals.getOrNull
import kotlin.uuid.Uuid

private const val BASE_URL = "http://web.test/api/v1/calendar/"
private const val MIN_TOKEN_LENGTH = 22
private const val CONCURRENT_CREATIONS = 5
private val UTC_FORMAT = DateTimeFormatter.ofPattern("yyyyMMdd'T'HHmmss'Z'")

class CalendarSubscriptionIntegrationTest : BaseTest() {

    @Test
    fun shouldHaveNoSubscriptionBeforeCreatingOne() = testApp {
        val planner = createPlanner()

        val response = planner.client.get(CalendarSubscriptions())

        expectThat(response.status).isEqualTo(HttpStatusCode.NotFound)
    }

    @Test
    fun shouldCreateSubscriptionAndShowItAgain() = testApp {
        val planner = createPlanner()

        val created = planner.client.post(CalendarSubscriptions())

        expectThat(created.status).isEqualTo(HttpStatusCode.OK)
        val url = created.body<CalendarSubscriptionModel>().url
        expectThat(url).startsWith(BASE_URL)
        expectThat(tokenOf(url).length >= MIN_TOKEN_LENGTH).isEqualTo(true)
        expectThat(planner.client.get(CalendarSubscriptions()).expectOk().body<CalendarSubscriptionModel>().url)
            .isEqualTo(url)
        expectThat(fetchFeed(url).status).isEqualTo(HttpStatusCode.OK)
    }

    @Test
    fun shouldInvalidateOldSubscriptionWhenCreatingNewOne() = testApp {
        val planner = createPlanner()
        val old = planner.subscribe()

        val new = planner.subscribe()

        expectThat(new).isNotEqualTo(old)
        expectThat(fetchFeed(old).status).isEqualTo(HttpStatusCode.NotFound)
        expectThat(fetchFeed(new).status).isEqualTo(HttpStatusCode.OK)
    }

    @Test
    fun shouldKeepExactlyOneSubscriptionForConcurrentCreations() = testApp {
        val planner = createPlanner()

        val urls = coroutineScope {
            List(CONCURRENT_CREATIONS) { async { planner.subscribe() } }.awaitAll()
        }

        expectThat(urls.map { fetchFeed(it).status }.filter { it == HttpStatusCode.OK }).hasSize(1)
    }

    @Test
    fun shouldRejectSubscriptionWithoutPermission() = testApp {
        val accountId = Uuid.random()
        val client = httpClientWithToken(TestTokens.tokenFor(accountId, randomEmail()))

        expectThat(client.get(CalendarSubscriptions()).status).isEqualTo(HttpStatusCode.Forbidden)
        expectThat(client.post(CalendarSubscriptions()).status).isEqualTo(HttpStatusCode.Forbidden)
        expectThat(httpClientWithToken(null).post(CalendarSubscriptions()).status)
            .isEqualTo(HttpStatusCode.Unauthorized)
    }

    @Test
    fun shouldAnswerLikeForUnknownLinkWhenUserMayNotSeeEvents() = testApp {
        val locked = createPlanner()
        val archived = createPlanner()
        val invited = createPlanner()
        val withoutPermission = createPlanner()
        val urls = listOf(locked, archived, invited, withoutPermission).map { it.subscribe() }
        changeStatus(locked, UserStatus.LOCKED)
        changeStatus(archived, UserStatus.ARCHIVED)
        changeStatus(invited, UserStatus.INVITED)
        httpClient.put(PersonPermissions(withoutPermission.person.id)) {
            setBody(PersonPermissionsRequest(false, emptyList()))
        }.also { expectThat(it.status).isEqualTo(HttpStatusCode.OK) }
        val unknown = fetchFeed(BASE_URL + "unbekannt.ics")
        val unknownBody = unknown.bodyAsText()
        expectThat(unknown.status).isEqualTo(HttpStatusCode.NotFound)

        urls.forEach { url ->
            val response = fetchFeed(url)
            expectThat(response.status).isEqualTo(HttpStatusCode.NotFound)
            expectThat(response.bodyAsText()).isEqualTo(unknownBody)
        }
        expectThat(unknown.body<ProblemDetailsModel>().code).isEqualTo(ProblemCode.NICHT_GEFUNDEN)
    }

    @Test
    fun shouldDeleteSubscriptionWhenUserIsArchived() = testApp {
        val planner = createPlanner()
        val old = planner.subscribe()

        changeStatus(planner, UserStatus.ARCHIVED)
        changeStatus(planner, UserStatus.ACTIVE)
        grantPlanningPermission(planner.person, createMinistry())
        val returned = signInAgain(planner)

        expectThat(fetchFeed(old).status).isEqualTo(HttpStatusCode.NotFound)
        expectThat(returned.client.get(CalendarSubscriptions()).status).isEqualTo(HttpStatusCode.NotFound)
        expectThat(fetchFeed(returned.subscribe()).status).isEqualTo(HttpStatusCode.OK)
    }

    @Test
    fun shouldKeepSubscriptionOfLockedUserForLater() = testApp {
        val planner = createPlanner()
        val url = planner.subscribe()

        changeStatus(planner, UserStatus.LOCKED)
        expectThat(fetchFeed(url).status).isEqualTo(HttpStatusCode.NotFound)
        changeStatus(planner, UserStatus.ACTIVE)

        expectThat(fetchFeed(url).status).isEqualTo(HttpStatusCode.OK)
    }

    @Test
    fun shouldForbidSharedCachesToStoreTheFeed() = testApp {
        val response = fetchFeed(createPlanner().subscribe())

        expectThat(response.headers[HttpHeaders.CacheControl]).isEqualTo("private, max-age=300")
    }

    @Test
    fun shouldDeliverNeitherPersonsNorRolesOfAssignments() = testApp {
        val planner = createPlanner()
        val event = createEvent(start = daysFromToday(3))
        val ministry = createMinistry()
        val role: RoleModel = httpClient.post(
            Ministries.Ministry.Roles(Ministries.Ministry(ministry.id, Ministries())),
        ) { setBody(RoleRequest("Dienst-" + Uuid.random())) }.expectOk().body()
        httpClient.post(Events.Event.Assignments(Events.Event(event.id, Events()))) {
            setBody(EventAssignmentCreateRequest(planner.person.id, role.id))
        }.expectOk()

        val feed = feedText(planner.subscribe()).replace("\r\n ", "")

        expectThat(feed).contains("${event.id}@nehemia")
        expectThat(feed).not().contains(planner.person.lastName)
        expectThat(feed).not().contains(role.name)
    }

    @Test
    fun shouldGiveLastModifiedInUtcWhateverTheTimeZoneOfTheServer() {
        val serverTimeZone = TimeZone.getDefault()
        TimeZone.setDefault(TimeZone.getTimeZone("Pacific/Kiritimati"))
        try {
            testApp {
                val planner = createPlanner()
                val event = createEvent(start = daysFromToday(3))

                val lastModified = LocalDateTime.parse(lastModified(planner.subscribe(), event), UTC_FORMAT)
                    .toInstant(ZoneOffset.UTC)

                expectThat(Duration.between(lastModified, Instant.now()).abs()).isLessThan(Duration.ofMinutes(5))
            }
        } finally {
            TimeZone.setDefault(serverTimeZone)
        }
    }

    @Test
    fun shouldDeliverFeedToAdminFromSetupWithoutStoredPermission() = testApp {
        val url = httpClient.post(CalendarSubscriptions()).expectOk().body<CalendarSubscriptionModel>().url

        expectThat(fetchFeed(url).status).isEqualTo(HttpStatusCode.OK)
    }

    @Test
    fun shouldDeliverEventsAsValidICalendar() = testApp {
        val planner = createPlanner()
        val named = createEvent(name = "Chor; Probe, groß", start = daysFromToday(3))
        val unnamed = createEvent(name = null, start = daysFromToday(10))
        val url = planner.subscribe()

        val response = fetchFeed(url)

        expectThat(response.status).isEqualTo(HttpStatusCode.OK)
        expectThat(response.contentType()).isEqualTo(
            ContentType("text", "calendar").withCharset(Charsets.UTF_8),
        )
        val text = response.bodyAsText()
        val calendar = parse(text)
        expectThat(calendar.validate().hasErrors()).isEqualTo(false)
        expectThat(calendar.property("X-WR-CALNAME")).isEqualTo("Nehemia")
        expectThat(calendar.components(Component.VTIMEZONE).map { it.property("TZID") })
            .containsExactly("Europe/Berlin")
        val events = calendar.components(Component.VEVENT).associateBy { it.property("UID") }
        val namedEvent = events.getValue("${named.id}@nehemia")
        expectThat(namedEvent.property("SUMMARY")).isEqualTo("Chor; Probe, groß")
        expectThat(namedEvent.property("LOCATION")).isEqualTo("Saal, Erdgeschoss")
        expectThat(namedEvent.property("DESCRIPTION")).isEqualTo("Zeile eins\nZeile zwei")
        expectThat(namedEvent.property("CATEGORIES")).isEqualTo(named.type.name)
        expectThat(namedEvent.getProperty<net.fortuna.ical4j.model.Property>("DTSTART").getOrNull()?.toString())
            .isNotNull().contains("TZID=Europe/Berlin")
        expectThat(namedEvent.property("DTEND")).isNotNull()
        expectThat(namedEvent.property("DTSTAMP")).isEqualTo(namedEvent.property("LAST-MODIFIED"))
        expectThat(events.getValue("${unnamed.id}@nehemia").property("SUMMARY")).isEqualTo(unnamed.type.name)
        expectThat(parse(feedText(url)).components(Component.VEVENT).map { it.property("UID") })
            .containsExactlyInAnyOrder(events.keys.map { it })
        expectThat(text.lines()).none { startsWith("ATTENDEE") }
    }

    @Test
    fun shouldDeliverEventsFromSixMonthsAgoWithoutUpperLimit() = testApp {
        val planner = createPlanner()
        val tooOld = createEvent(start = monthsFromToday(-6).minusDays(1))
        val oldest = createEvent(start = monthsFromToday(-6))
        val farFuture = createEvent(start = monthsFromToday(60))

        val uids = parse(feedText(planner.subscribe()))
            .components(Component.VEVENT).map { it.property("UID") }

        expectThat(uids).contains("${oldest.id}@nehemia", "${farFuture.id}@nehemia")
        expectThat(uids).doesNotContain("${tooOld.id}@nehemia")
    }

    @Test
    fun shouldAdvanceLastModifiedWhenEventChanges() = testApp {
        val planner = createPlanner()
        val event = createEvent(start = daysFromToday(3))
        val url = planner.subscribe()
        val before = lastModified(url, event)
        delay(1_100)

        httpClient.put(Events.Event(event.id, Events())) {
            setBody(EventRequest("Neu", event.type.id, event.startTime, event.endTime))
        }.also { expectThat(it.status).isEqualTo(HttpStatusCode.OK) }

        expectThat(lastModified(url, event)).isGreaterThan(before)
    }

    @Test
    fun shouldNameCalendarAfterCongregation() = testApp(
        configOverrides = mapOf("nehemia.congregation.name" to "Gemeinde Saarufer"),
    ) {
        val calendar = parse(feedText(createPlanner().subscribe()))

        expectThat(calendar.property("X-WR-CALNAME")).isEqualTo("Gemeinde Saarufer")
    }

    @Test
    fun shouldStoreOnlyHashAndEncryptedUrlAndKeepTokenOutOfTheLog() = testApp {
        val planner = createPlanner()
        val logged = ListAppender<ILoggingEvent>().apply { start() }
        val rootLogger = LoggerFactory.getLogger(org.slf4j.Logger.ROOT_LOGGER_NAME) as Logger
        val previousLevel = rootLogger.level
        rootLogger.level = Level.INFO
        rootLogger.addAppender(logged)

        val url = try {
            planner.subscribe().also {
                fetchFeed(it)
                planner.client.get(CalendarSubscriptions())
                transaction { CalendarSubscriptionTable.update { row -> row[encryptedUrl] = "no-valid-ciphertext" } }
                planner.client.get(CalendarSubscriptions())
                fetchFeed(it)
            }
        } finally {
            rootLogger.detachAppender(logged)
            rootLogger.level = previousLevel
        }

        val token = tokenOf(url)
        val stored = transaction {
            CalendarSubscriptionTable.selectAll().map { it[CalendarSubscriptionTable.tokenHash] }
        }
        expectThat(stored).none { contains(token) }
        val messages = logged.list.map { it.formattedMessage + it.throwableProxy?.message.orEmpty() }
        expectThat(messages).any { contains("is not valid Base64") }
        expectThat(messages.filter { token in it }).isEmpty()
    }

    private suspend fun ApplicationTestBuilder.lastModified(url: String, event: EventModel): String = checkNotNull(
        parse(feedText(url)).components(Component.VEVENT)
            .single { it.property("UID") == "${event.id}@nehemia" }
            .property("LAST-MODIFIED"),
    )

    private fun HttpResponse.expectOk(): HttpResponse = also { expectThat(status).isEqualTo(HttpStatusCode.OK) }

    private class Planner(val person: PersonModel, val client: HttpClient)

    private suspend fun ApplicationTestBuilder.createPlanner(): Planner {
        val email = randomEmail()
        val person: PersonModel = httpClient.post(Persons()) {
            setBody(
                PersonRequest(
                    firstName = faker.name().firstName(),
                    lastName = faker.name().lastName(),
                    emailAddresses = listOf(email),
                ),
            )
        }.expectOk().body()
        grantPlanningPermission(person, createMinistry())
        return Planner(person, clientFor(email))
    }

    private fun ApplicationTestBuilder.clientFor(email: String): HttpClient =
        httpClientWithToken(TestTokens.tokenFor(Uuid.random(), email))

    private fun ApplicationTestBuilder.signInAgain(planner: Planner): Planner =
        Planner(planner.person, clientFor(planner.person.emailAddresses.single()))

    private suspend fun ApplicationTestBuilder.createMinistry(): MinistryModel = httpClient.post(Ministries()) {
        setBody(MinistryRequest("Bereich " + Uuid.random()))
    }.expectOk().body()

    private suspend fun ApplicationTestBuilder.grantPlanningPermission(person: PersonModel, ministry: MinistryModel) {
        httpClient.put(PersonPermissions(person.id)) {
            setBody(PersonPermissionsRequest(false, listOf(ministry.id)))
        }.expectOk()
    }

    private suspend fun Planner.subscribe(): String =
        client.post(CalendarSubscriptions()).expectOk().body<CalendarSubscriptionModel>().url

    private suspend fun ApplicationTestBuilder.changeStatus(planner: Planner, status: UserStatus) {
        val user = httpClient.get(Users()).expectOk().body<List<UserModel>>().single {
            it.personId == planner.person.id
        }
        val response = httpClient.put(Users.User(user.id, Users())) {
            setBody(UserRequest(planner.person.id, user.email, status))
        }
        expectThat(response.status).isEqualTo(HttpStatusCode.OK)
    }

    private suspend fun ApplicationTestBuilder.feedText(url: String): String = fetchFeed(url).expectOk().bodyAsText()

    private suspend fun ApplicationTestBuilder.fetchFeed(url: String): HttpResponse =
        httpClientWithToken(null).get("calendar/" + url.removePrefix(BASE_URL))

    private fun tokenOf(url: String) = url.removePrefix(BASE_URL).removeSuffix(".ics")

    private fun randomEmail() = "person-${Uuid.random()}@example.org"

    private fun daysFromToday(days: Long): LocalDate = LocalDate.now(ZoneId.of(CHURCH_TIME_ZONE_ID)).plusDays(days)

    private fun monthsFromToday(months: Long): LocalDate =
        LocalDate.now(ZoneId.of(CHURCH_TIME_ZONE_ID)).plusMonths(months)

    private suspend fun ApplicationTestBuilder.createEvent(name: String? = "Titel", start: LocalDate): EventModel {
        val date = start.toKotlinLocalDate()
        val response = httpClient.post(Events()) {
            setBody(
                EventRequest(
                    name = name,
                    typeId = defaultEventTypeId(),
                    startTime = date.atTime(10, 0),
                    endTime = date.atTime(11, 30),
                    location = "Saal, Erdgeschoss",
                    description = "Zeile eins\nZeile zwei",
                ),
            )
        }
        return response.expectOk().body()
    }

    private fun parse(text: String): Calendar = CalendarBuilder().build(StringReader(text))

    private fun Calendar.components(name: String): List<CalendarComponent> =
        componentList.all.filter { it.name == name }

    private fun Calendar.property(name: String): String? =
        getProperty<net.fortuna.ical4j.model.Property>(name).getOrNull()?.value

    private fun Component.property(name: String): String? =
        getProperty<net.fortuna.ical4j.model.Property>(name).getOrNull()?.value
}
