package app.nehemia.notification

import app.nehemia.core.CHURCH_TIME_ZONE_ID
import kotlinx.datetime.DateTimeUnit
import kotlinx.datetime.LocalDateTime
import kotlinx.datetime.LocalTime
import kotlinx.datetime.TimeZone
import kotlinx.datetime.minus
import kotlinx.datetime.toInstant
import kotlin.time.Instant

object ReminderSchedule {
    val zone: TimeZone = TimeZone.of(CHURCH_TIME_ZONE_ID)

    private val daysBeforeDeadline = listOf(7, 1)
    private val timeOfDay = LocalTime(20, 0)
    private val databaseTimestampZone = TimeZone.currentSystemDefault()

    fun dueTimes(deadline: LocalDateTime): List<LocalDateTime> = daysBeforeDeadline.map {
        LocalDateTime(deadline.date.minus(it, DateTimeUnit.DAY), timeOfDay)
    }

    fun latestDueTime(deadline: LocalDateTime, requestCreatedAt: LocalDateTime, now: Instant): LocalDateTime? {
        if (now >= deadline.toInstant(zone)) return null
        val createdAt = requestCreatedAt.toInstant(databaseTimestampZone)
        return dueTimes(deadline)
            .filter { it.toInstant(zone) in createdAt..now }
            .maxOrNull()
    }
}
