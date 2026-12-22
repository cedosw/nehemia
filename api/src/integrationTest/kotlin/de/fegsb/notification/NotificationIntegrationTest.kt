@file:OptIn(ExperimentalUuidApi::class)

package de.fegsb.notification

import de.fegsb.availability.AvailabilityAnswer
import de.fegsb.availability.AvailabilityPlanningModel
import de.fegsb.availability.AvailabilityRequestCreateRequest
import de.fegsb.availability.AvailabilityRequestModel
import de.fegsb.availability.AvailabilityRequests
import de.fegsb.availability.AvailabilityTable
import de.fegsb.availability.NotificationChannel
import de.fegsb.core.ProblemCode
import de.fegsb.core.ProblemDetailsModel
import de.fegsb.event.EventModel
import de.fegsb.event.EventRequest
import de.fegsb.event.EventTable
import de.fegsb.event.Events
import de.fegsb.ministry.Ministries
import de.fegsb.ministry.MinistryModel
import de.fegsb.ministry.MinistryRequest
import de.fegsb.ministry.RoleModel
import de.fegsb.ministry.RoleRequest
import de.fegsb.person.AddressRequest
import de.fegsb.person.Gender
import de.fegsb.person.PersonModel
import de.fegsb.person.PersonPauseRequest
import de.fegsb.person.PersonRequest
import de.fegsb.person.PersonRolesRequest
import de.fegsb.person.PersonTable
import de.fegsb.person.Persons
import de.fegsb.testApp
import de.fegsb.testclasses.BaseTest
import de.fegsb.testclasses.TestMailServer
import de.fegsb.testclasses.TestTokens
import de.fegsb.user.PersonalLinkModel
import de.fegsb.user.PersonalLinks
import de.fegsb.user.PlanningPermissionTable
import de.fegsb.user.UserStatus
import de.fegsb.user.UserTable
import io.ktor.client.call.*
import io.ktor.client.plugins.resources.*
import io.ktor.client.request.*
import io.ktor.http.*
import io.ktor.server.testing.ApplicationTestBuilder
import jakarta.mail.internet.MimeMessage
import jakarta.mail.internet.MimeMultipart
import kotlinx.datetime.LocalDateTime
import kotlinx.datetime.TimeZone
import kotlinx.datetime.toLocalDateTime
import org.jetbrains.exposed.v1.core.ResultRow
import org.jetbrains.exposed.v1.core.dao.id.EntityID
import org.jetbrains.exposed.v1.core.eq
import org.jetbrains.exposed.v1.jdbc.insert
import org.jetbrains.exposed.v1.jdbc.insertAndGetId
import org.jetbrains.exposed.v1.jdbc.selectAll
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import org.junit.Test
import strikt.api.expectThat
import strikt.assertions.contains
import strikt.assertions.containsExactlyInAnyOrder
import strikt.assertions.hasSize
import strikt.assertions.isEmpty
import strikt.assertions.isEqualTo
import strikt.assertions.isNotNull
import kotlin.time.Clock
import kotlin.time.Duration.Companion.days
import kotlin.time.Duration.Companion.hours
import kotlin.time.Duration.Companion.seconds
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

class NotificationIntegrationTest : BaseTest() {
    private fun ApplicationTestBuilder.fixtures() = NotificationFixtures(httpClient, faker)

    @Test
    fun shouldSendExactlyOneMailWithPersonalLinkToEachPersonWithEmailAndLinkWhenRequestStarts() = testApp {
        val fixtures = fixtures()
        val setup = fixtures.createSetup()
        val withEmailAndLink = fixtures.createPerson(setup.role, email = fixtures.uniqueEmail())
        val link = fixtures.createLink(withEmailAndLink)

        val request = fixtures.createRequest(setup)

        expectThat(fixtures.notificationsOf(withEmailAndLink, expectedCount = 1)).containsExactlyInAnyOrder(
            Triple(NotificationKind.REQUEST_STARTED, NotificationChannel.EMAIL, NotificationResult.SENT),
        )
        val mails = TestMailServer.messagesTo(withEmailAndLink.emailAddresses.single())
        expectThat(mails).hasSize(1)
        expectThat(mails.single().plainText()) {
            contains(link.url)
            contains(request.title)
            contains("1 Veranstaltung")
            contains(withEmailAndLink.firstName)
        }
    }

    @Test
    fun shouldSendNoMailAndUseManualChannelForPersonWithoutEmailOrWithoutLink() = testApp {
        val fixtures = fixtures()
        val setup = fixtures.createSetup()
        val withoutLink = fixtures.createPerson(setup.role, email = fixtures.uniqueEmail())
        val withoutEmail = fixtures.createPerson(setup.role, email = null)
        fixtures.createLink(withoutEmail)

        fixtures.createRequest(setup)

        expectThat(fixtures.notificationsOf(withoutLink, expectedCount = 1)).containsExactlyInAnyOrder(
            Triple(NotificationKind.REQUEST_STARTED, NotificationChannel.MANUAL, NotificationResult.NOT_SENT),
        )
        expectThat(fixtures.notificationsOf(withoutEmail, expectedCount = 1)).containsExactlyInAnyOrder(
            Triple(NotificationKind.REQUEST_STARTED, NotificationChannel.MANUAL, NotificationResult.NOT_SENT),
        )
        expectThat(TestMailServer.messagesTo(withoutLink.emailAddresses.single())).isEmpty()
    }

    @Test
    fun shouldRemindOnlyOpenPersonsAndReportCountPerChannel() = testApp {
        val fixtures = fixtures()
        val setup = fixtures.createSetup()
        val open = fixtures.createPerson(setup.role, email = fixtures.uniqueEmail())
        fixtures.createLink(open)
        val answered = fixtures.createPerson(setup.role, email = fixtures.uniqueEmail())
        fixtures.createLink(answered)
        val openWithoutLink = fixtures.createPerson(setup.role, email = fixtures.uniqueEmail())
        val request = fixtures.createRequest(setup)
        answer(answered, setup.event)
        fixtures.notificationsOf(open, expectedCount = 1)
        fixtures.notificationsOf(answered, expectedCount = 1)
        fixtures.notificationsOf(openWithoutLink, expectedCount = 1)

        val response = httpClient.post(AvailabilityRequestReminders(request.id))

        expectThat(response.status).isEqualTo(HttpStatusCode.OK)
        expectThat(
            response.body<ReminderModel>(),
        ).isEqualTo(ReminderModel(pushCount = 0, emailCount = 1, manualCount = 1))
        expectThat(fixtures.notificationsOf(open, expectedCount = 2)).contains(
            Triple(NotificationKind.REMINDER, NotificationChannel.EMAIL, NotificationResult.SENT),
        )
        fixtures.notificationsOf(openWithoutLink, expectedCount = 2)
        expectThat(TestMailServer.messagesTo(open.emailAddresses.single())).hasSize(2)
        expectThat(TestMailServer.messagesTo(answered.emailAddresses.single())).hasSize(1)
        expectThat(TestMailServer.messagesTo(openWithoutLink.emailAddresses.single())).isEmpty()
    }

    @Test
    fun shouldNotifyPausedPersonNeitherWhenRequestStartsNorOnReminder() = testApp {
        val fixtures = fixtures()
        val setup = fixtures.createSetup()
        val notPaused = fixtures.createPerson(setup.role, email = fixtures.uniqueEmail())
        val paused = fixtures.createPerson(setup.role, email = fixtures.uniqueEmail())
        httpClient.put(pauseOf(paused)) { setBody(PersonPauseRequest()) }
        val request = fixtures.createRequest(setup)
        fixtures.notificationsOf(notPaused, expectedCount = 1)

        val response = httpClient.post(AvailabilityRequestReminders(request.id))

        expectThat(
            response.body<ReminderModel>(),
        ).isEqualTo(ReminderModel(pushCount = 0, emailCount = 0, manualCount = 1))
        fixtures.notificationsOf(notPaused, expectedCount = 2)
        expectThat(fixtures.notificationsOf(paused, expectedCount = 0)).isEmpty()
        expectThat(TestMailServer.messagesTo(paused.emailAddresses.single())).isEmpty()
    }

    @Test
    fun shouldRespondConflictWhenRemindingClosedRequest() = testApp {
        val fixtures = fixtures()
        val setup = fixtures.createSetup()
        val request = fixtures.createRequest(setup)
        httpClient.post(
            AvailabilityRequests.Request.Close(AvailabilityRequests.Request(request.id, AvailabilityRequests())),
        )

        val response = httpClient.post(AvailabilityRequestReminders(request.id))

        expectThat(response.status).isEqualTo(HttpStatusCode.Conflict)
        expectThat(response.body<ProblemDetailsModel>().code).isEqualTo(ProblemCode.ABFRAGE_ABGESCHLOSSEN)
    }

    @Test
    fun shouldRespondNotFoundWhenRemindingUnknownRequest() = testApp {
        val response = httpClient.post(AvailabilityRequestReminders(Uuid.random()))

        expectThat(response.status).isEqualTo(HttpStatusCode.NotFound)
    }

    @Test
    fun shouldRespondForbiddenWhenPlannerOfOtherMinistryReminds() = testApp {
        val fixtures = fixtures()
        val request = fixtures.createRequest(fixtures.createSetup())
        val otherMinistryPlanner = createPlannerToken(fixtures.createSetup().ministry)

        val response = httpClientWithToken(otherMinistryPlanner).post(AvailabilityRequestReminders(request.id))

        expectThat(response.status).isEqualTo(HttpStatusCode.Forbidden)
        expectThat(response.body<ProblemDetailsModel>().code).isEqualTo(ProblemCode.KEINE_BERECHTIGUNG)
    }

    @Test
    fun shouldSendValidPersonalLinkByMail() = testApp {
        val fixtures = fixtures()
        val setup = fixtures.createSetup()
        val person = fixtures.createPerson(setup.role, email = fixtures.uniqueEmail())
        val link = fixtures.createLink(person)

        val response = httpClient.post(PersonalLinkMails(person.id))

        expectThat(response.status).isEqualTo(HttpStatusCode.OK)
        expectThat(response.body<NotificationModel>()) {
            get { channel }.isEqualTo(NotificationChannel.EMAIL)
            get { result }.isEqualTo(NotificationResult.SENT)
            get { requestId }.isEqualTo(null)
        }
        val mails = TestMailServer.messagesTo(person.emailAddresses.single())
        expectThat(mails).hasSize(1)
        expectThat(mails.single().plainText()).contains(link.url)
    }

    @Test
    fun shouldReportManualChannelWhenSendingLinkOfPersonWithoutLink() = testApp {
        val fixtures = fixtures()
        val person = fixtures.createPerson(fixtures.createSetup().role, email = fixtures.uniqueEmail())

        val response = httpClient.post(PersonalLinkMails(person.id))

        expectThat(response.status).isEqualTo(HttpStatusCode.OK)
        expectThat(response.body<NotificationModel>().channel).isEqualTo(NotificationChannel.MANUAL)
        expectThat(TestMailServer.messagesTo(person.emailAddresses.single())).isEmpty()
    }

    @Test
    fun shouldRespondNotFoundWhenSendingLinkOfUnknownPerson() = testApp {
        expectThat(httpClient.post(PersonalLinkMails(Uuid.random())).status).isEqualTo(HttpStatusCode.NotFound)
    }

    @Test
    fun shouldLogDeliveryFailureAndStillCreateRequest() = testApp {
        val fixtures = fixtures()
        val setup = fixtures.createSetup()
        val person = fixtures.createPerson(setup.role, email = "keine adresse")
        fixtures.createLink(person)

        fixtures.createRequest(setup)

        fixtures.awaitNotificationRows(person, expectedCount = 1)
        val entry = transaction {
            NotificationTable.selectAll().where { NotificationTable.personId eq person.id }.single()
        }
        expectThat(entry[NotificationTable.result]).isEqualTo(NotificationResult.FAILED)
        expectThat(entry[NotificationTable.error]).isNotNull()
    }

    @Test
    fun shouldShowChannelPerPersonInPlanning() = testApp {
        val fixtures = fixtures()
        val setup = fixtures.createSetup()
        val withEmailAndLink = fixtures.createPerson(setup.role, email = fixtures.uniqueEmail())
        fixtures.createLink(withEmailAndLink)
        val withoutLink = fixtures.createPerson(setup.role, email = fixtures.uniqueEmail())
        val withoutEmail = fixtures.createPerson(setup.role, email = null)
        fixtures.createLink(withoutEmail)
        val request = fixtures.createRequest(setup)

        val response = httpClient.get(
            AvailabilityRequests.Request.Planning(AvailabilityRequests.Request(request.id, AvailabilityRequests())),
        )

        expectThat(response.status).isEqualTo(HttpStatusCode.OK)
        val channelByPersonId = response.body<AvailabilityPlanningModel>().persons.associate { it.id to it.channel }
        expectThat(channelByPersonId).isEqualTo(
            mapOf(
                withEmailAndLink.id to NotificationChannel.EMAIL,
                withoutLink.id to NotificationChannel.MANUAL,
                withoutEmail.id to NotificationChannel.MANUAL,
            ),
        )
    }

    private fun pauseOf(person: PersonModel) = Persons.Person.Pause(Persons.Person(person.id, Persons()))

    private fun MimeMessage.plainText(): String = ((content as MimeMultipart).getBodyPart(0).content as String)

    private fun answer(person: PersonModel, event: EventModel) {
        transaction {
            AvailabilityTable.insert {
                it[personId] = EntityID(person.id, PersonTable)
                it[eventId] = EntityID(event.id, EventTable)
                it[this.answer] = AvailabilityAnswer.YES
            }
        }
    }

    private suspend fun ApplicationTestBuilder.createPlannerToken(ministry: MinistryModel): String {
        val fixtures = fixtures()
        val person = fixtures.createPerson(fixtures.createSetup().role, email = null)
        val accountId = Uuid.random()
        val email = faker.internet().emailAddress()
        transaction {
            val userId = UserTable.insertAndGetId {
                it[keycloakId] = accountId
                it[personId] = EntityID(person.id, PersonTable)
                it[this.email] = email
                it[status] = UserStatus.ACTIVE
            }
            PlanningPermissionTable.insert {
                it[this.userId] = userId
                it[ministryId] = EntityID(ministry.id, de.fegsb.ministry.MinistryTable)
            }
        }
        return TestTokens.tokenFor(accountId, email)
    }
}
