@file:OptIn(ExperimentalUuidApi::class)

package app.nehemia.notification

import app.nehemia.availability.AvailabilityPlanningRepository
import app.nehemia.testApp
import app.nehemia.testclasses.BaseTest
import app.nehemia.testclasses.TestExpoServer
import io.ktor.server.testing.ApplicationTestBuilder
import kotlinx.datetime.LocalDateTime
import kotlinx.datetime.toInstant
import org.jetbrains.exposed.v1.core.Transaction
import org.jetbrains.exposed.v1.core.statements.StatementContext
import org.jetbrains.exposed.v1.core.statements.StatementInterceptor
import org.jetbrains.exposed.v1.core.statements.StatementType
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import org.junit.Test
import org.koin.core.context.GlobalContext
import strikt.api.expectThat
import strikt.assertions.isEqualTo
import java.util.concurrent.atomic.AtomicInteger
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

class QueryCountIntegrationTest : BaseTest() {
    private fun ApplicationTestBuilder.fixtures() = NotificationFixtures(httpClient, faker)

    @Test
    fun shouldNotReadPerPersonWhenShowingPlanning() = testApp {
        val small = createRequestWithPersons(personCount = SMALL_GROUP)
        val large = createRequestWithPersons(personCount = LARGE_GROUP)
        val planning = GlobalContext.get().get<AvailabilityPlanningRepository>()

        val smallReads = countReads { planning.getPlanning(small.id) {} }
        val largeReads = countReads { planning.getPlanning(large.id) {} }

        expectThat(largeReads.size).isEqualTo(smallReads.size)
    }

    @Test
    fun shouldNotReadPerPersonWhenSendingReminders() = testApp {
        val small = createRequestWithPersons(personCount = SMALL_GROUP)
        val large = createRequestWithPersons(personCount = LARGE_GROUP)
        val service = GlobalContext.get().get<NotificationService>()

        val smallReads = countReads { service.remind(small.id) {} }
        val largeReads = countReads { service.remind(large.id) {} }

        expectThat(largeReads.size).isEqualTo(smallReads.size)
    }

    @Test
    fun shouldNotReadPerPersonWhenSendingDueReminders() = testApp {
        val small = createRequestWithPersons(personCount = SMALL_GROUP)
        val service = GlobalContext.get().get<NotificationService>()
        val smallReads = countReads { service.sendDueReminders(small.firstDueTime()) }
        val large = createRequestWithPersons(personCount = LARGE_GROUP)

        val largeReads = countReads { service.sendDueReminders(large.firstDueTime()) }

        expectThat(largeReads.size).isEqualTo(smallReads.size)
    }

    @Test
    fun shouldDetermineReachabilityOnlyOnceWhenReminding() = testApp {
        val request = createRequestWithPersons(personCount = SMALL_GROUP)
        val service = GlobalContext.get().get<NotificationService>()

        val reads = countReads { service.remind(request.id) {} }

        expectThat(reads.count { it.contains("FROM bound_devices") }).isEqualTo(1)
    }

    @Test
    fun shouldDetermineReachabilityOnlyOnceWhenSendingDueReminders() = testApp {
        val request = createRequestWithPersons(personCount = SMALL_GROUP)
        val service = GlobalContext.get().get<NotificationService>()

        val reads = countReads { service.sendDueReminders(request.firstDueTime()) }

        expectThat(reads.count { it.contains("FROM bound_devices") }).isEqualTo(1)
    }

    private suspend fun ApplicationTestBuilder.createRequestWithPersons(personCount: Int): RequestWithPersons {
        val fixtures = fixtures()
        val setup = fixtures.createSetup()
        (1..personCount).forEach { index ->
            val person = fixtures.createPersonWithLink(setup.role)
            if (index % 2 == 0) {
                fixtures.bindDeviceWithPush(person, TestExpoServer.registeredToken(), isPushAllowed = true) {
                    httpClientWithToken(it)
                }
            }
        }
        val request = fixtures.createRequest(setup, uniqueDeadline())
        return RequestWithPersons(request.id, request.deadline)
    }

    private fun countReads(block: () -> Unit): List<String> = transaction {
        val recorder = SelectRecorder()
        registerInterceptor(recorder)
        block()
        unregisterInterceptor(recorder)
        recorder.selects
    }

    private class RequestWithPersons(val id: Uuid, val deadline: LocalDateTime) {
        fun firstDueTime() = ReminderSchedule.dueTimes(deadline).first().toInstant(ReminderSchedule.zone)
    }

    private class SelectRecorder : StatementInterceptor {
        val selects = mutableListOf<String>()

        override fun beforeExecution(transaction: Transaction, context: StatementContext) {
            if (context.statement.type == StatementType.SELECT) selects += context.sql(transaction)
        }
    }

    private companion object {
        // Each request needs its own due time, so reminders of other requests never run in a measurement.
        const val SMALL_GROUP = 2
        const val LARGE_GROUP = 10
        val nextDeadlineYear = AtomicInteger(2100)

        fun uniqueDeadline() = LocalDateTime(nextDeadlineYear.incrementAndGet(), 3, 10, 18, 0)
    }
}
