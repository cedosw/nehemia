@file:OptIn(ExperimentalUuidApi::class)

package app.nehemia.notification

import app.nehemia.availability.AvailabilityAnswer
import app.nehemia.availability.AvailabilityRequestCreateRequest
import app.nehemia.availability.AvailabilityRequestModel
import app.nehemia.availability.AvailabilityRequestTable
import app.nehemia.availability.AvailabilityRequests
import app.nehemia.availability.AvailabilityTable
import app.nehemia.availability.NotificationChannel
import app.nehemia.event.EventModel
import app.nehemia.event.EventRequest
import app.nehemia.event.EventTable
import app.nehemia.event.Events
import app.nehemia.ministry.Ministries
import app.nehemia.ministry.MinistryModel
import app.nehemia.ministry.MinistryRequest
import app.nehemia.ministry.RoleModel
import app.nehemia.ministry.RoleRequest
import app.nehemia.person.AddressRequest
import app.nehemia.person.Gender
import app.nehemia.person.PersonModel
import app.nehemia.person.PersonPauseModel
import app.nehemia.person.PersonPauseRequest
import app.nehemia.person.PersonRequest
import app.nehemia.person.PersonRolesRequest
import app.nehemia.person.PersonTable
import app.nehemia.person.Persons
import app.nehemia.testApp
import app.nehemia.testclasses.BaseTest
import app.nehemia.testclasses.TestMailServer
import app.nehemia.user.PersonalLinks
import io.ktor.client.call.*
import io.ktor.client.plugins.resources.*
import io.ktor.client.request.*
import io.ktor.http.*
import io.ktor.server.testing.ApplicationTestBuilder
import kotlinx.datetime.DateTimeUnit
import kotlinx.datetime.LocalDateTime
import kotlinx.datetime.LocalTime
import kotlinx.datetime.TimeZone
import kotlinx.datetime.minus
import kotlinx.datetime.plus
import kotlinx.datetime.toInstant
import kotlinx.datetime.toLocalDateTime
import org.jetbrains.exposed.v1.core.and
import org.jetbrains.exposed.v1.core.dao.id.EntityID
import org.jetbrains.exposed.v1.core.eq
import org.jetbrains.exposed.v1.jdbc.insert
import org.jetbrains.exposed.v1.jdbc.selectAll
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import org.junit.Test
import org.koin.core.context.GlobalContext
import strikt.api.expectThat
import strikt.assertions.hasSize
import strikt.assertions.isEmpty
import java.util.concurrent.CyclicBarrier
import kotlin.concurrent.thread
import kotlin.time.Clock
import kotlin.time.Duration.Companion.days
import kotlin.time.Duration.Companion.hours
import kotlin.time.Instant
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

class ReminderIntegrationTest : BaseTest() {
    @Test
    fun shouldRemindOnlyOpenPersonsSevenDaysBeforeDeadlineAtTwentyOClock() = testApp {
        val setup = createSetup()
        val open = createPersonWithLink(setup.role)
        val complete = createPersonWithLink(setup.role)
        answer(complete, setup.event)
        val request = createRequest(setup, deadlineInDays = 30)

        sendDueReminders(request.firstDueTime())

        expectThat(remindersOf(open, request)).hasSize(1)
        expectThat(reminderMailsOf(open)).hasSize(1)
        expectThat(remindersOf(complete, request)).isEmpty()
        expectThat(reminderMailsOf(complete)).isEmpty()
    }

    @Test
    fun shouldNotRemindPausedPersonButRemindPersonWhosePauseHasEnded() = testApp {
        val setup = createSetup()
        val paused = createPersonWithLink(setup.role)
        val pauseEnded = createPersonWithLink(setup.role)
        httpClient.put(pauseOf(paused)) { setBody(PersonPauseRequest()) }
        httpClient.put(pauseOf(pauseEnded)) {
            setBody(PersonPauseRequest(PersonPauseModel.today().minus(1, DateTimeUnit.DAY)))
        }
        val request = createRequest(setup, deadlineInDays = 30)

        sendDueReminders(request.firstDueTime())

        expectThat(remindersOf(paused, request)).isEmpty()
        expectThat(reminderMailsOf(paused)).isEmpty()
        expectThat(remindersOf(pauseEnded, request)).hasSize(1)
    }

    @Test
    fun shouldNotRemindTwiceForSameDueTime() = testApp {
        val setup = createSetup()
        val open = createPersonWithLink(setup.role)
        val request = createRequest(setup, deadlineInDays = 30)

        sendDueReminders(request.firstDueTime())
        sendDueReminders(request.firstDueTime() + 1.hours)

        expectThat(remindersOf(open, request)).hasSize(1)
        expectThat(reminderMailsOf(open)).hasSize(1)
    }

    @Test
    fun shouldRemindAgainAtNextDueTime() = testApp {
        val setup = createSetup()
        val open = createPersonWithLink(setup.role)
        val request = createRequest(setup, deadlineInDays = 30)

        sendDueReminders(request.firstDueTime())
        sendDueReminders(request.secondDueTime())

        expectThat(remindersOf(open, request)).hasSize(2)
    }

    @Test
    fun shouldSendNoRemindersAfterRequestWasClosed() = testApp {
        val setup = createSetup()
        val open = createPersonWithLink(setup.role)
        val request = createRequest(setup, deadlineInDays = 30)
        httpClient.post(
            AvailabilityRequests.Request.Close(AvailabilityRequests.Request(request.id, AvailabilityRequests())),
        )

        sendDueReminders(request.firstDueTime())

        expectThat(remindersOf(open, request)).isEmpty()
    }

    @Test
    fun shouldCatchUpMissedDueTimeBeforeDeadline() = testApp {
        val setup = createSetup()
        val open = createPersonWithLink(setup.role)
        val request = createRequest(setup, deadlineInDays = 30)

        sendDueReminders(request.firstDueTime() + 20.hours)

        expectThat(remindersOf(open, request)).hasSize(1)
    }

    @Test
    fun shouldNotCatchUpAfterDeadline() = testApp {
        val setup = createSetup()
        val open = createPersonWithLink(setup.role)
        val request = createRequest(setup, deadlineInDays = 30)

        sendDueReminders(request.deadline.toInstant(ReminderSchedule.zone) + 1.hours)

        expectThat(remindersOf(open, request)).isEmpty()
    }

    @Test
    fun shouldOnlyRemindOneDayBeforeWhenDeadlineIsCloserThanSevenDaysAtCreation() = testApp {
        val setup = createSetup()
        val open = createPersonWithLink(setup.role)
        val request = createRequest(setup, deadlineInDays = 3)

        sendDueReminders(request.firstDueTime() + 1.hours)
        expectThat(remindersOf(open, request)).isEmpty()

        sendDueReminders(request.secondDueTime())
        expectThat(remindersOf(open, request)).hasSize(1)
    }

    @Test
    fun shouldSendExactlyOneMailPerPersonWhenTwoRunsHappenConcurrently() = testApp {
        val setup = createSetup()
        val open = createPersonWithLink(setup.role)
        val request = createRequest(setup, deadlineInDays = 30)

        val startTogether = CyclicBarrier(2)
        val runs = List(2) {
            thread {
                startTogether.await()
                sendDueReminders(request.firstDueTime())
            }
        }
        runs.forEach { it.join() }

        expectThat(remindersOf(open, request)).hasSize(1)
        expectThat(reminderMailsOf(open)).hasSize(1)
    }

    @Test
    fun shouldNotSendWhenLogEntryForDueTimeAlreadyExists() = testApp {
        val setup = createSetup()
        val open = createPersonWithLink(setup.role)
        val request = createRequest(setup, deadlineInDays = 30)
        transaction {
            NotificationTable.insert {
                it[personId] = EntityID(open.id, PersonTable)
                it[requestId] = EntityID(request.id, AvailabilityRequestTable)
                it[kind] = NotificationKind.REMINDER
                it[channel] = NotificationChannel.EMAIL
                it[result] = NotificationResult.SENT
                it[reminderDueAt] = ReminderSchedule.dueTimes(request.deadline).first()
            }
        }

        sendDueReminders(request.firstDueTime())

        expectThat(remindersOf(open, request)).hasSize(1)
        expectThat(reminderMailsOf(open)).isEmpty()
    }

    private fun pauseOf(person: PersonModel) = Persons.Person.Pause(Persons.Person(person.id, Persons()))

    private fun AvailabilityRequestModel.firstDueTime(): Instant =
        ReminderSchedule.dueTimes(deadline).first().toInstant(ReminderSchedule.zone)

    private fun AvailabilityRequestModel.secondDueTime(): Instant =
        ReminderSchedule.dueTimes(deadline).last().toInstant(ReminderSchedule.zone)

    private fun sendDueReminders(now: Instant) {
        GlobalContext.get().get<NotificationService>().sendDueReminders(now)
    }

    private fun reminderMailsOf(person: PersonModel) = TestMailServer.messagesTo(person.emailAddresses.single())
        .filter { it.subject.startsWith("Erinnerung") }

    private fun remindersOf(person: PersonModel, request: AvailabilityRequestModel) = transaction {
        NotificationTable.selectAll()
            .where {
                (NotificationTable.personId eq person.id) and
                    (NotificationTable.requestId eq request.id) and
                    (NotificationTable.kind eq NotificationKind.REMINDER)
            }
            .toList()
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
                    typeId = defaultEventTypeId(),
                    startTime = start.toLocalDateTime(TimeZone.UTC),
                    endTime = (start + 2.hours).toLocalDateTime(TimeZone.UTC),
                ),
            )
        }.body<EventModel>()
        return Setup(ministry, role, event)
    }

    private suspend fun ApplicationTestBuilder.createRequest(
        setup: Setup,
        deadlineInDays: Int,
    ): AvailabilityRequestModel {
        val deadlineDay = Clock.System.now().toLocalDateTime(ReminderSchedule.zone).date
            .plus(deadlineInDays, DateTimeUnit.DAY)
        return httpClient.post(AvailabilityRequests()) {
            setBody(
                AvailabilityRequestCreateRequest(
                    setup.ministry.id,
                    "Abfrage " + Uuid.random(),
                    LocalDateTime(deadlineDay, LocalTime(18, 0)),
                    listOf(setup.event.id),
                ),
            )
        }.body()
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

    private fun answer(person: PersonModel, event: EventModel) {
        transaction {
            AvailabilityTable.insert {
                it[personId] = EntityID(person.id, PersonTable)
                it[eventId] = EntityID(event.id, EventTable)
                it[this.answer] = AvailabilityAnswer.YES
            }
        }
    }
}
