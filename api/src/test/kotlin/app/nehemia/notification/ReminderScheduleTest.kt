package app.nehemia.notification

import kotlinx.datetime.LocalDateTime
import kotlinx.datetime.toInstant
import org.junit.Test
import strikt.api.expectThat
import strikt.assertions.containsExactly
import strikt.assertions.isEqualTo
import strikt.assertions.isNull
import kotlin.time.Duration.Companion.hours
import kotlin.time.Instant

class ReminderScheduleTest {
    private val deadline = LocalDateTime(2030, 3, 15, 18, 0)
    private val sevenDaysBefore = LocalDateTime(2030, 3, 8, 20, 0)
    private val oneDayBefore = LocalDateTime(2030, 3, 14, 20, 0)
    private val createdLongBefore = LocalDateTime(2030, 1, 1, 12, 0)

    private fun LocalDateTime.berlin(): Instant = toInstant(ReminderSchedule.zone)

    @Test
    fun shouldBeDueAtTwentyOClockSevenDaysAndOneDayBeforeDeadline() {
        expectThat(ReminderSchedule.dueTimes(deadline)).containsExactly(sevenDaysBefore, oneDayBefore)
    }

    @Test
    fun shouldNotBeDueBeforeFirstDueTime() {
        val result = ReminderSchedule.latestDueTime(deadline, createdLongBefore, sevenDaysBefore.berlin() - 1.hours)

        expectThat(result).isNull()
    }

    @Test
    fun shouldBeDueExactlyAtFirstDueTime() {
        val result = ReminderSchedule.latestDueTime(deadline, createdLongBefore, sevenDaysBefore.berlin())

        expectThat(result).isEqualTo(sevenDaysBefore)
    }

    @Test
    fun shouldCatchUpMissedDueTimeAfterwards() {
        val result = ReminderSchedule.latestDueTime(deadline, createdLongBefore, sevenDaysBefore.berlin() + 30.hours)

        expectThat(result).isEqualTo(sevenDaysBefore)
    }

    @Test
    fun shouldPreferLatestDueTimeWhenBothAreMissed() {
        val result = ReminderSchedule.latestDueTime(deadline, createdLongBefore, oneDayBefore.berlin() + 1.hours)

        expectThat(result).isEqualTo(oneDayBefore)
    }

    @Test
    fun shouldNotBeDueAfterDeadline() {
        val result = ReminderSchedule.latestDueTime(deadline, createdLongBefore, deadline.berlin() + 1.hours)

        expectThat(result).isNull()
    }

    @Test
    fun shouldSkipDueTimeBeforeRequestWasCreated() {
        val createdThreeDaysBeforeDeadline = LocalDateTime(2030, 3, 12, 10, 0)

        val result = ReminderSchedule.latestDueTime(
            deadline,
            createdThreeDaysBeforeDeadline,
            oneDayBefore.berlin() - 1.hours,
        )

        expectThat(result).isNull()
    }

    @Test
    fun shouldUseOnlyOneDayBeforeWhenCreatedThreeDaysBeforeDeadline() {
        val createdThreeDaysBeforeDeadline = LocalDateTime(2030, 3, 12, 10, 0)

        val result = ReminderSchedule.latestDueTime(deadline, createdThreeDaysBeforeDeadline, oneDayBefore.berlin())

        expectThat(result).isEqualTo(oneDayBefore)
    }
}
