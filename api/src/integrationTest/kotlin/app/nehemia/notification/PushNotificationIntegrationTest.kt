@file:OptIn(ExperimentalUuidApi::class)

package app.nehemia.notification

import app.nehemia.availability.AvailabilityPlanningModel
import app.nehemia.availability.AvailabilityRequestCreateRequest
import app.nehemia.availability.AvailabilityRequestModel
import app.nehemia.availability.AvailabilityRequests
import app.nehemia.availability.NotificationChannel
import app.nehemia.availability.Reachability
import app.nehemia.availability.ReachabilityRepository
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
import app.nehemia.testclasses.TestExpoServer
import app.nehemia.testclasses.TestMailServer
import app.nehemia.user.BoundDeviceBindRequest
import app.nehemia.user.BoundDeviceBindingModel
import app.nehemia.user.BoundDeviceModel
import app.nehemia.user.BoundDevicePushRequest
import app.nehemia.user.MeDevices
import app.nehemia.user.PersonDevices
import app.nehemia.user.PersonalLinkModel
import app.nehemia.user.PersonalLinkReplacement
import app.nehemia.user.PersonalLinks
import app.nehemia.user.UserModel
import app.nehemia.user.UserRequest
import app.nehemia.user.UserStatus
import app.nehemia.user.Users
import io.ktor.client.call.*
import io.ktor.client.plugins.resources.*
import io.ktor.client.request.*
import io.ktor.http.*
import io.ktor.server.testing.ApplicationTestBuilder
import kotlinx.datetime.DateTimeUnit
import kotlinx.datetime.LocalDateTime
import kotlinx.datetime.LocalTime
import kotlinx.datetime.TimeZone
import kotlinx.datetime.plus
import kotlinx.datetime.toInstant
import kotlinx.datetime.toLocalDateTime
import org.jetbrains.exposed.v1.core.eq
import org.jetbrains.exposed.v1.jdbc.selectAll
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import org.junit.Test
import org.koin.core.context.GlobalContext
import strikt.api.expectThat
import strikt.assertions.contains
import strikt.assertions.containsExactly
import strikt.assertions.containsExactlyInAnyOrder
import strikt.assertions.hasSize
import strikt.assertions.isA
import strikt.assertions.isEmpty
import strikt.assertions.isEqualTo
import strikt.assertions.isFalse
import strikt.assertions.isNotEqualTo
import strikt.assertions.isNotNull
import strikt.assertions.isTrue
import kotlin.time.Clock
import kotlin.time.Duration.Companion.days
import kotlin.time.Duration.Companion.hours
import kotlin.time.Duration.Companion.seconds
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

class PushNotificationIntegrationTest : BaseTest() {
    private fun ApplicationTestBuilder.fixtures() = NotificationFixtures(httpClient, faker)

    @Test
    fun shouldSendPushInsteadOfMailWhenRequestStartsForPersonWithPushAllowedDevice() = testApp {
        val fixtures = fixtures()
        val setup = fixtures.createSetup()
        val person = fixtures.createPersonWithLink(setup.role)
        val token = TestExpoServer.registeredToken()
        bindDeviceWithPush(person, token, isPushAllowed = true)

        val request = fixtures.createRequest(setup)

        expectThat(fixtures.notificationsOf(person, expectedCount = 1)).containsExactly(
            Triple(NotificationKind.REQUEST_STARTED, NotificationChannel.PUSH, NotificationResult.SENT),
        )
        expectThat(TestMailServer.messagesTo(person.emailAddresses.single())).isEmpty()
        val push = TestExpoServer.pushesTo(token).single()
        expectThat(push.title).isEqualTo(request.title)
        expectThat(push.body).isEqualTo("Bitte bis 15.01.2030 um 18:00 Uhr")
        expectThat(push.data).isEqualTo(mapOf("type" to "availabilityRequest", "requestId" to request.id.toString()))
    }

    @Test
    fun shouldSendMailWhenDevicePushIsNotAllowed() = testApp {
        val fixtures = fixtures()
        val setup = fixtures.createSetup()
        val person = fixtures.createPersonWithLink(setup.role)
        val token = TestExpoServer.registeredToken()
        bindDeviceWithPush(person, token, isPushAllowed = false)

        fixtures.createRequest(setup)

        expectThat(fixtures.notificationsOf(person, expectedCount = 1)).containsExactly(
            Triple(NotificationKind.REQUEST_STARTED, NotificationChannel.EMAIL, NotificationResult.SENT),
        )
        expectThat(TestMailServer.messagesTo(person.emailAddresses.single())).hasSize(1)
        expectThat(TestExpoServer.pushesTo(token)).isEmpty()
    }

    @Test
    fun shouldDisablePushOnDeviceNotRegisteredAndSendNextNotificationByMail() = testApp {
        val fixtures = fixtures()
        val setup = fixtures.createSetup()
        val person = fixtures.createPersonWithLink(setup.role)
        val token = TestExpoServer.unregisteredToken()
        val device = bindDeviceWithPush(person, token, isPushAllowed = true)
        val request = fixtures.createRequest(setup)
        expectThat(fixtures.notificationsOf(person, expectedCount = 1)).containsExactly(
            Triple(NotificationKind.REQUEST_STARTED, NotificationChannel.PUSH, NotificationResult.FAILED),
        )

        expectThat(isPushAllowed(person, device)).isFalse()
        httpClient.post(AvailabilityRequestReminders(request.id))

        expectThat(fixtures.notificationsOf(person, expectedCount = 2)).contains(
            Triple(NotificationKind.REMINDER, NotificationChannel.EMAIL, NotificationResult.SENT),
        )
        expectThat(TestMailServer.messagesTo(person.emailAddresses.single())).hasSize(1)
        expectThat(TestExpoServer.pushesTo(token)).hasSize(1)
    }

    @Test
    fun shouldUsePushForTimedReminder() = testApp {
        val fixtures = fixtures()
        val setup = fixtures.createSetup(eventStartsInDays = 60)
        val person = fixtures.createPersonWithLink(setup.role)
        val token = TestExpoServer.registeredToken()
        bindDeviceWithPush(person, token, isPushAllowed = true)
        val request = fixtures.createRequest(setup, deadlineIn(30))
        fixtures.notificationsOf(person, expectedCount = 1)

        val firstDueTime = ReminderSchedule.dueTimes(request.deadline).first().toInstant(ReminderSchedule.zone)
        GlobalContext.get().get<NotificationService>().sendDueReminders(firstDueTime + 1.hours)

        expectThat(fixtures.notificationsOf(person, expectedCount = 2)).containsExactlyInAnyOrder(
            Triple(NotificationKind.REQUEST_STARTED, NotificationChannel.PUSH, NotificationResult.SENT),
            Triple(NotificationKind.REMINDER, NotificationChannel.PUSH, NotificationResult.SENT),
        )
        expectThat(TestExpoServer.pushesTo(token)).hasSize(2)
        expectThat(TestMailServer.messagesTo(person.emailAddresses.single())).isEmpty()
    }

    @Test
    fun shouldShowPushChannelInPlanningAndCountPushOnRemind() = testApp {
        val fixtures = fixtures()
        val setup = fixtures.createSetup()
        val withPush = fixtures.createPersonWithLink(setup.role)
        bindDeviceWithPush(withPush, TestExpoServer.registeredToken(), isPushAllowed = true)
        val withMail = fixtures.createPersonWithLink(setup.role)
        val request = fixtures.createRequest(setup)
        fixtures.notificationsOf(withPush, expectedCount = 1)
        fixtures.notificationsOf(withMail, expectedCount = 1)

        val planning = httpClient.get(
            AvailabilityRequests.Request.Planning(AvailabilityRequests.Request(request.id, AvailabilityRequests())),
        )
        val reminder = httpClient.post(AvailabilityRequestReminders(request.id))

        expectThat(planning.status).isEqualTo(HttpStatusCode.OK)
        expectThat(planning.body<AvailabilityPlanningModel>().persons.associate { it.id to it.channel }).isEqualTo(
            mapOf(withPush.id to NotificationChannel.PUSH, withMail.id to NotificationChannel.EMAIL),
        )
        expectThat(reminder.status).isEqualTo(HttpStatusCode.OK)
        expectThat(reminder.body<ReminderModel>()).isEqualTo(
            ReminderModel(pushCount = 1, emailCount = 1, manualCount = 0),
        )
    }

    @Test
    fun shouldRecordFailedPushAndStillCreateRequestWhenExpoAnswersWithError() = testApp {
        val fixtures = fixtures()
        val setup = fixtures.createSetup()
        val person = fixtures.createPersonWithLink(setup.role)
        val token = TestExpoServer.failingToken()
        val device = bindDeviceWithPush(person, token, isPushAllowed = true)

        fixtures.createRequest(setup)

        expectThat(fixtures.notificationsOf(person, expectedCount = 1)).containsExactly(
            Triple(NotificationKind.REQUEST_STARTED, NotificationChannel.PUSH, NotificationResult.FAILED),
        )
        expectThat(isPushAllowed(person, device)).isTrue()
    }

    @Test
    fun shouldNotPushToLockedUserAndNotShowPushChannel() = testApp {
        val fixtures = fixtures()
        val setup = fixtures.createSetup()
        val person = fixtures.createPersonWithLink(setup.role)
        val token = TestExpoServer.registeredToken()
        bindDeviceWithPush(person, token, isPushAllowed = true)
        val user = httpClient.get(Users()).body<List<UserModel>>().single { it.personId == person.id }
        httpClient.put(Users.User(user.id, Users())) { setBody(UserRequest(person.id, user.email, UserStatus.LOCKED)) }
            .apply { expectThat(status).isEqualTo(HttpStatusCode.OK) }

        val request = fixtures.createRequest(setup)

        expectThat(
            fixtures.notificationsOf(person, expectedCount = 1).single().second,
        ).isNotEqualTo(NotificationChannel.PUSH)
        expectThat(TestExpoServer.pushesTo(token)).isEmpty()
        val planning = httpClient.get(
            AvailabilityRequests.Request.Planning(AvailabilityRequests.Request(request.id, AvailabilityRequests())),
        ).body<AvailabilityPlanningModel>()
        expectThat(planning.persons.single { it.id == person.id }.channel).isNotEqualTo(NotificationChannel.PUSH)
    }

    @Test
    fun shouldSendPersonalLinkByMailEvenWhenPersonHasPushDevice() = testApp {
        val fixtures = fixtures()
        val setup = fixtures.createSetup()
        val person = fixtures.createPersonWithLink(setup.role)
        val token = TestExpoServer.registeredToken()
        bindDeviceWithPush(person, token, isPushAllowed = true)

        val response = httpClient.post(PersonalLinkMails(person.id))

        expectThat(response.status).isEqualTo(HttpStatusCode.OK)
        expectThat(response.body<NotificationModel>().channel).isEqualTo(NotificationChannel.EMAIL)
        expectThat(TestMailServer.messagesTo(person.emailAddresses.single())).hasSize(1)
        expectThat(TestExpoServer.pushesTo(token)).isEmpty()
    }

    @Test
    fun shouldSendPushesToExpoInRequestsOfAtMostOneHundred() = testApp {
        val fixtures = fixtures()
        val setup = fixtures.createSetup()
        val person = fixtures.createPersonWithLink(setup.role)
        val tokens = List(DEVICES_BEYOND_ONE_EXPO_REQUEST) { TestExpoServer.registeredToken() }
        tokens.forEach { bindDeviceWithPush(person, it, isPushAllowed = true) }

        fixtures.createRequest(setup)
        fixtures.notificationsOf(person, expectedCount = 1)

        expectThat(tokens.flatMap { TestExpoServer.pushesTo(it) }).hasSize(DEVICES_BEYOND_ONE_EXPO_REQUEST)
        expectThat(tokens.flatMap { TestExpoServer.sendRequestSizesContaining(it) }.distinct().sorted())
            .containsExactly(1, 100)
    }

    @Test
    fun shouldDetermineReachabilityOfManyPersonsInOneCall() = testApp {
        val fixtures = fixtures()
        val setup = fixtures.createSetup()
        val withPush = fixtures.createPersonWithLink(setup.role)
        val token = TestExpoServer.registeredToken()
        bindDeviceWithPush(withPush, token, isPushAllowed = true)
        val withMail = fixtures.createPersonWithLink(setup.role)
        val withoutLink = fixtures.createPerson(setup.role, fixtures.uniqueEmail())

        val reachabilities = GlobalContext.get().get<ReachabilityRepository>()
            .findByPersonIds(listOf(withPush.id, withMail.id, withoutLink.id))

        expectThat(reachabilities.getValue(withPush.id)).and {
            get { pushTargets.map { it.expoPushToken } }.containsExactly(token)
            get { emailContact?.emailAddress }.isEqualTo(withPush.emailAddresses.single())
        }
        expectThat(reachabilities.getValue(withMail.id)).and {
            get { pushTargets }.isEmpty()
            get { emailContact?.emailAddress }.isEqualTo(withMail.emailAddresses.single())
        }
        expectThat(reachabilities.getValue(withoutLink.id)).isEqualTo(Reachability(null, emptyList()))
    }

    private suspend fun ApplicationTestBuilder.bindDeviceWithPush(
        person: PersonModel,
        expoPushToken: String,
        isPushAllowed: Boolean,
    ): BoundDeviceBindingModel =
        fixtures().bindDeviceWithPush(person, expoPushToken, isPushAllowed) { httpClientWithToken(it) }

    private suspend fun ApplicationTestBuilder.isPushAllowed(person: PersonModel, device: BoundDeviceBindingModel) =
        httpClient.get(PersonDevices(person.id)).body<List<BoundDeviceModel>>()
            .single { it.id == device.deviceId }.isPushAllowed

    private companion object {
        const val DEVICES_BEYOND_ONE_EXPO_REQUEST = 101
    }

    private fun deadlineIn(days: Int): LocalDateTime = LocalDateTime(
        Clock.System.now().toLocalDateTime(ReminderSchedule.zone).date.plus(days, DateTimeUnit.DAY),
        LocalTime(18, 0),
    )
}
