@file:OptIn(ExperimentalUuidApi::class)

package app.nehemia.notification

import app.nehemia.availability.NotificationChannel
import app.nehemia.person.PersonModel
import app.nehemia.testApp
import app.nehemia.testclasses.BaseTest
import app.nehemia.testclasses.TestExpoServer
import app.nehemia.user.BoundDeviceBindRequest
import app.nehemia.user.BoundDeviceBindingModel
import app.nehemia.user.BoundDeviceModel
import app.nehemia.user.BoundDevicePushRequest
import app.nehemia.user.MeDevices
import app.nehemia.user.PersonDevices
import app.nehemia.user.PersonalLinkModel
import app.nehemia.user.PersonalLinkReplacement
import io.ktor.client.call.*
import io.ktor.client.plugins.resources.*
import io.ktor.client.request.*
import io.ktor.server.testing.ApplicationTestBuilder
import org.jetbrains.exposed.v1.core.eq
import org.jetbrains.exposed.v1.jdbc.selectAll
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import org.junit.Test
import org.koin.core.context.GlobalContext
import strikt.api.expectThat
import strikt.assertions.containsExactly
import strikt.assertions.hasSize
import strikt.assertions.isEmpty
import strikt.assertions.isEqualTo
import strikt.assertions.isFalse
import strikt.assertions.isTrue
import kotlin.time.Clock
import kotlin.time.Duration.Companion.hours
import kotlin.time.Duration.Companion.minutes
import kotlin.uuid.ExperimentalUuidApi

class PushReceiptIntegrationTest : BaseTest() {
    private fun ApplicationTestBuilder.fixtures() = NotificationFixtures(httpClient, faker)

    private fun receiptService() = GlobalContext.get().get<PushReceiptService>()

    @Test
    fun shouldStoreTicketIdsPerDeviceOnSend() = testApp {
        val fixtures = fixtures()
        val setup = fixtures.createSetup()
        val person = fixtures.createPersonWithLink(setup.role)
        val token = TestExpoServer.registeredToken()
        val device = bindDeviceWithPush(person, token)

        fixtures.createRequest(setup)
        fixtures.notificationsOf(person, expectedCount = 1)

        expectThat(storedTickets(device)).isEqualTo(TestExpoServer.ticketIdsOf(token))
        expectThat(storedTickets(device)).hasSize(1)
    }

    @Test
    fun shouldDisablePushOnDeviceNotRegisteredReceiptAndSendNextNotificationByMail() = testApp {
        val fixtures = fixtures()
        val setup = fixtures.createSetup()
        val person = fixtures.createPersonWithLink(setup.role)
        val token = TestExpoServer.receiptUnregisteredToken()
        val device = bindDeviceWithPush(person, token)
        val request = fixtures.createRequest(setup)
        fixtures.notificationsOf(person, expectedCount = 1)
        expectThat(isPushAllowed(person, device)).isTrue()

        receiptService().fetchDueReceipts(Clock.System.now() + 16.minutes)

        expectThat(isPushAllowed(person, device)).isFalse()
        expectThat(storedTickets(device)).isEmpty()
        httpClient.post(AvailabilityRequestReminders(request.id))
        expectThat(fixtures.notificationsOf(person, expectedCount = 2).map { it.second })
            .containsExactly(NotificationChannel.PUSH, NotificationChannel.EMAIL)
    }

    @Test
    fun shouldKeepPushAndDeleteTicketOnOkReceipt() = testApp {
        val fixtures = fixtures()
        val setup = fixtures.createSetup()
        val person = fixtures.createPersonWithLink(setup.role)
        val device = bindDeviceWithPush(person, TestExpoServer.registeredToken())
        fixtures.createRequest(setup)
        fixtures.notificationsOf(person, expectedCount = 1)

        receiptService().fetchDueReceipts(Clock.System.now() + 16.minutes)

        expectThat(isPushAllowed(person, device)).isTrue()
        expectThat(storedTickets(device)).isEmpty()
    }

    @Test
    fun shouldNotFetchReceiptsOfTicketsYoungerThanFifteenMinutes() = testApp {
        val fixtures = fixtures()
        val setup = fixtures.createSetup()
        val person = fixtures.createPersonWithLink(setup.role)
        val token = TestExpoServer.receiptUnregisteredToken()
        val device = bindDeviceWithPush(person, token)
        fixtures.createRequest(setup)
        fixtures.notificationsOf(person, expectedCount = 1)
        val ticketId = storedTickets(device).single()

        receiptService().fetchDueReceipts(Clock.System.now() + 10.minutes)

        expectThat(TestExpoServer.receiptRequestsFor(ticketId)).isEqualTo(0)
        expectThat(storedTickets(device)).containsExactly(ticketId)
        expectThat(isPushAllowed(person, device)).isTrue()
    }

    @Test
    fun shouldKeepTicketsWhenExpoAnswersReceiptRequestWithError() = testApp {
        val fixtures = fixtures()
        val setup = fixtures.createSetup()
        val person = fixtures.createPersonWithLink(setup.role)
        val device = bindDeviceWithPush(person, TestExpoServer.receiptUnregisteredToken())
        fixtures.createRequest(setup)
        fixtures.notificationsOf(person, expectedCount = 1)
        val ticketId = storedTickets(device).single()

        TestExpoServer.failReceiptRequests = true
        try {
            receiptService().fetchDueReceipts(Clock.System.now() + 16.minutes)
        } finally {
            TestExpoServer.failReceiptRequests = false
        }

        expectThat(storedTickets(device)).containsExactly(ticketId)
        expectThat(isPushAllowed(person, device)).isTrue()
        receiptService().fetchDueReceipts(Clock.System.now() + 16.minutes)
        expectThat(storedTickets(device)).isEmpty()
        expectThat(isPushAllowed(person, device)).isFalse()
    }

    @Test
    fun shouldDeleteTicketsOlderThanTwentyFourHours() = testApp {
        val fixtures = fixtures()
        val setup = fixtures.createSetup()
        val person = fixtures.createPersonWithLink(setup.role)
        val device = bindDeviceWithPush(person, TestExpoServer.registeredToken())
        fixtures.createRequest(setup)
        fixtures.notificationsOf(person, expectedCount = 1)
        expectThat(storedTickets(device)).hasSize(1)

        receiptService().fetchDueReceipts(Clock.System.now() + 25.hours)

        expectThat(storedTickets(device)).isEmpty()
    }

    private fun storedTickets(device: BoundDeviceBindingModel): List<String> = transaction {
        PushTicketTable.selectAll().where { PushTicketTable.deviceId eq device.deviceId }
            .map { it[PushTicketTable.ticketId] }
    }

    private suspend fun ApplicationTestBuilder.bindDeviceWithPush(
        person: PersonModel,
        expoPushToken: String,
    ): BoundDeviceBindingModel =
        fixtures().bindDeviceWithPush(person, expoPushToken, isPushAllowed = true) { httpClientWithToken(it) }

    private suspend fun ApplicationTestBuilder.isPushAllowed(person: PersonModel, device: BoundDeviceBindingModel) =
        httpClient.get(PersonDevices(person.id)).body<List<BoundDeviceModel>>()
            .single { it.id == device.deviceId }.isPushAllowed
}
