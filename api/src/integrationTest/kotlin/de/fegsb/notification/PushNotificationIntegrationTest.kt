@file:OptIn(ExperimentalUuidApi::class)

package de.fegsb.notification

import de.fegsb.availability.AvailabilityPlanningModel
import de.fegsb.availability.AvailabilityRequestCreateRequest
import de.fegsb.availability.AvailabilityRequestModel
import de.fegsb.availability.AvailabilityRequests
import de.fegsb.availability.NotificationChannel
import de.fegsb.event.EventModel
import de.fegsb.event.EventRequest
import de.fegsb.event.Events
import de.fegsb.ministry.Ministries
import de.fegsb.ministry.MinistryModel
import de.fegsb.ministry.MinistryRequest
import de.fegsb.ministry.RoleModel
import de.fegsb.ministry.RoleRequest
import de.fegsb.person.AddressRequest
import de.fegsb.person.Gender
import de.fegsb.person.PersonModel
import de.fegsb.person.PersonRequest
import de.fegsb.person.PersonRolesRequest
import de.fegsb.person.Persons
import de.fegsb.testApp
import de.fegsb.testclasses.BaseTest
import de.fegsb.testclasses.TestExpoServer
import de.fegsb.testclasses.TestMailServer
import de.fegsb.user.BoundDeviceBindRequest
import de.fegsb.user.BoundDeviceBindingModel
import de.fegsb.user.BoundDevicePushRequest
import de.fegsb.user.BoundDeviceTable
import de.fegsb.user.MeDevices
import de.fegsb.user.PersonalLinkModel
import de.fegsb.user.PersonalLinkReplacement
import de.fegsb.user.PersonalLinks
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
import strikt.assertions.isEmpty
import strikt.assertions.isEqualTo
import strikt.assertions.isFalse
import strikt.assertions.isNotNull
import strikt.assertions.isTrue
import kotlin.time.Clock
import kotlin.time.Duration.Companion.days
import kotlin.time.Duration.Companion.hours
import kotlin.time.Duration.Companion.seconds
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

class PushNotificationIntegrationTest : BaseTest() {
    @Test
    fun shouldSendPushInsteadOfMailWhenRequestStartsForPersonWithPushAllowedDevice() = testApp {
        val setup = createSetup()
        val person = createPersonWithLink(setup.role)
        val token = TestExpoServer.registeredToken()
        bindDeviceWithPush(person, token, isPushAllowed = true)

        val request = createRequest(setup)

        expectThat(notificationsOf(person, expectedCount = 1)).containsExactly(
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
        val setup = createSetup()
        val person = createPersonWithLink(setup.role)
        val token = TestExpoServer.registeredToken()
        bindDeviceWithPush(person, token, isPushAllowed = false)

        createRequest(setup)

        expectThat(notificationsOf(person, expectedCount = 1)).containsExactly(
            Triple(NotificationKind.REQUEST_STARTED, NotificationChannel.EMAIL, NotificationResult.SENT),
        )
        expectThat(TestMailServer.messagesTo(person.emailAddresses.single())).hasSize(1)
        expectThat(TestExpoServer.pushesTo(token)).isEmpty()
    }

    @Test
    fun shouldDisablePushOnDeviceNotRegisteredAndSendNextNotificationByMail() = testApp {
        val setup = createSetup()
        val person = createPersonWithLink(setup.role)
        val token = TestExpoServer.unregisteredToken()
        val device = bindDeviceWithPush(person, token, isPushAllowed = true)
        val request = createRequest(setup)
        expectThat(notificationsOf(person, expectedCount = 1)).containsExactly(
            Triple(NotificationKind.REQUEST_STARTED, NotificationChannel.PUSH, NotificationResult.FAILED),
        )

        expectThat(isPushAllowed(device)).isFalse()
        httpClient.post(AvailabilityRequestReminders(request.id))

        expectThat(notificationsOf(person, expectedCount = 2)).contains(
            Triple(NotificationKind.REMINDER, NotificationChannel.EMAIL, NotificationResult.SENT),
        )
        expectThat(TestMailServer.messagesTo(person.emailAddresses.single())).hasSize(1)
        expectThat(TestExpoServer.pushesTo(token)).hasSize(1)
    }

    @Test
    fun shouldUsePushForTimedReminder() = testApp {
        val setup = createSetup()
        val person = createPersonWithLink(setup.role)
        val token = TestExpoServer.registeredToken()
        bindDeviceWithPush(person, token, isPushAllowed = true)
        val request = createRequest(setup, deadlineInDays = 30)
        notificationsOf(person, expectedCount = 1)

        val firstDueTime = ReminderSchedule.dueTimes(request.deadline).first().toInstant(ReminderSchedule.zone)
        GlobalContext.get().get<NotificationService>().sendDueReminders(firstDueTime + 1.hours)

        expectThat(notificationsOf(person, expectedCount = 2)).containsExactlyInAnyOrder(
            Triple(NotificationKind.REQUEST_STARTED, NotificationChannel.PUSH, NotificationResult.SENT),
            Triple(NotificationKind.REMINDER, NotificationChannel.PUSH, NotificationResult.SENT),
        )
        expectThat(TestExpoServer.pushesTo(token)).hasSize(2)
        expectThat(TestMailServer.messagesTo(person.emailAddresses.single())).isEmpty()
    }

    @Test
    fun shouldShowPushChannelInPlanningAndCountPushOnRemind() = testApp {
        val setup = createSetup()
        val withPush = createPersonWithLink(setup.role)
        bindDeviceWithPush(withPush, TestExpoServer.registeredToken(), isPushAllowed = true)
        val withMail = createPersonWithLink(setup.role)
        val request = createRequest(setup)
        notificationsOf(withPush, expectedCount = 1)
        notificationsOf(withMail, expectedCount = 1)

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
    fun shouldSendPersonalLinkByMailEvenWhenPersonHasPushDevice() = testApp {
        val setup = createSetup()
        val person = createPersonWithLink(setup.role)
        val token = TestExpoServer.registeredToken()
        bindDeviceWithPush(person, token, isPushAllowed = true)

        val response = httpClient.post(PersonalLinkMails(person.id))

        expectThat(response.status).isEqualTo(HttpStatusCode.OK)
        expectThat(response.body<NotificationModel>().channel).isEqualTo(NotificationChannel.EMAIL)
        expectThat(TestMailServer.messagesTo(person.emailAddresses.single())).hasSize(1)
        expectThat(TestExpoServer.pushesTo(token)).isEmpty()
    }

    private suspend fun ApplicationTestBuilder.bindDeviceWithPush(
        person: PersonModel,
        expoPushToken: String,
        isPushAllowed: Boolean,
    ): BoundDeviceBindingModel {
        val linkToken = httpClient.post(PersonalLinkReplacement(person.id)).body<PersonalLinkModel>().url
            .substringAfterLast("/l/")
        val binding = httpClientWithToken(linkToken).post(MeDevices()) {
            setBody(BoundDeviceBindRequest("Gerät"))
        }.body<BoundDeviceBindingModel>()
        httpClientWithToken(binding.deviceToken).put(MeDevices.Current(MeDevices())) {
            setBody(BoundDevicePushRequest(expoPushToken, isPushAllowed))
        }
        return binding
    }

    private fun isPushAllowed(device: BoundDeviceBindingModel): Boolean = transaction {
        BoundDeviceTable.selectAll().where { BoundDeviceTable.id eq device.deviceId }.single()[
            BoundDeviceTable.isPushAllowed,
        ]
    }

    private fun notificationsOf(
        person: PersonModel,
        expectedCount: Int,
    ): List<Triple<NotificationKind, NotificationChannel, NotificationResult>> {
        val deadline = System.nanoTime() + 10.seconds.inWholeNanoseconds
        while (true) {
            val rows = transaction {
                NotificationTable.selectAll().where { NotificationTable.personId eq person.id }.toList()
            }
            if (rows.size >= expectedCount || System.nanoTime() > deadline) {
                return rows.map {
                    Triple(it[NotificationTable.kind], it[NotificationTable.channel], it[NotificationTable.result])
                }
            }
            Thread.sleep(POLL_INTERVAL_MILLIS)
        }
    }

    private companion object {
        const val POLL_INTERVAL_MILLIS = 50L
    }

    private class Setup(val ministry: MinistryModel, val role: RoleModel, val event: EventModel)

    private suspend fun ApplicationTestBuilder.createSetup(): Setup {
        val ministry = httpClient.post(Ministries()) {
            setBody(MinistryRequest("Bereich " + Uuid.random()))
        }.body<MinistryModel>()
        val role = httpClient.post(Ministries.Ministry.Roles(Ministries.Ministry(ministry.id, Ministries()))) {
            setBody(RoleRequest("Rolle " + Uuid.random(), false))
        }.body<RoleModel>()
        val start = Clock.System.now() + 60.days
        val event = httpClient.post(Events()) {
            setBody(
                EventRequest(
                    name = faker.app().name(),
                    type = "SERVICE",
                    startTime = start.toLocalDateTime(TimeZone.UTC),
                    endTime = (start + 2.hours).toLocalDateTime(TimeZone.UTC),
                ),
            )
        }.body<EventModel>()
        return Setup(ministry, role, event)
    }

    private suspend fun ApplicationTestBuilder.createRequest(
        setup: Setup,
        deadlineInDays: Int? = null,
    ): AvailabilityRequestModel {
        val deadline = if (deadlineInDays == null) {
            LocalDateTime(2030, 1, 15, 18, 0)
        } else {
            LocalDateTime(
                Clock.System.now().toLocalDateTime(ReminderSchedule.zone).date
                    .plus(deadlineInDays, DateTimeUnit.DAY),
                LocalTime(18, 0),
            )
        }
        return httpClient.post(AvailabilityRequests()) {
            setBody(
                AvailabilityRequestCreateRequest(
                    setup.ministry.id,
                    "Abfrage " + Uuid.random(),
                    deadline,
                    listOf(setup.event.id),
                ),
            )
        }.apply { expectThat(status).isEqualTo(HttpStatusCode.OK) }.body()
    }

    private suspend fun ApplicationTestBuilder.createPersonWithLink(role: RoleModel): PersonModel {
        val person = httpClient.post(Persons()) {
            setBody(
                PersonRequest(
                    isMember = true,
                    gender = Gender.FEMALE,
                    firstName = faker.name().firstName(),
                    lastName = faker.name().lastName(),
                    emailAddresses = listOf("${Uuid.random()}@mail.test"),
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
        httpClient.put(Persons.Person.Roles(Persons.Person(person.id, Persons()))) {
            setBody(PersonRolesRequest(listOf(role.id)))
        }
        httpClient.post(PersonalLinks(person.id))
        return person
    }
}
