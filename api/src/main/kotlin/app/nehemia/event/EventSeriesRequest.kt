package app.nehemia.event

import app.nehemia.core.InvalidRequestException
import app.nehemia.core.ProblemCode
import app.nehemia.core.ProblemException
import kotlinx.datetime.DateTimeUnit
import kotlinx.datetime.DayOfWeek
import kotlinx.datetime.LocalDate
import kotlinx.datetime.LocalDateTime
import kotlinx.datetime.LocalTime
import kotlinx.datetime.TimeZone
import kotlinx.datetime.isoDayNumber
import kotlinx.datetime.plus
import kotlinx.datetime.toInstant
import kotlinx.datetime.toLocalDateTime
import kotlinx.serialization.Serializable
import kotlin.time.Duration.Companion.minutes

@Serializable
data class EventSeriesRequest(
    val from: LocalDate,
    val to: LocalDate,
    val weekday: DayOfWeek,
    val startTime: LocalTime,
    val durationMinutes: Int,
    val type: String,
    val name: String?,
    val location: String? = null,
    val description: String? = null,
) {
    fun validate() {
        validatePeriod()
        if (durationMinutes <= 0) throw InvalidRequestException("The duration must be positive.")
    }

    fun occurrenceDates(): List<LocalDate> {
        val daysUntilFirst = (weekday.isoDayNumber - from.dayOfWeek.isoDayNumber + DAYS_PER_WEEK) % DAYS_PER_WEEK
        return generateSequence(from.plus(daysUntilFirst, DateTimeUnit.DAY)) { it.plus(1, DateTimeUnit.WEEK) }
            .takeWhile { it <= to }
            .toList()
    }

    fun toEventRequest(startTime: LocalDateTime) = EventRequest(
        name = name,
        type = type,
        startTime = startTime,
        endTime = startTime.toInstant(TimeZone.UTC).plus(durationMinutes.minutes).toLocalDateTime(TimeZone.UTC),
        location = location,
        description = description,
    )

    private fun validatePeriod() {
        val endsBeforeStart = to < from
        if (endsBeforeStart) {
            throw InvalidRequestException("The end of the period must not be before its start.")
        }
        if (to > from.plus(1, DateTimeUnit.YEAR)) {
            throw ProblemException(ProblemCode.ZEITRAUM_ZU_LANG, "The period must not be longer than one year.")
        }
    }
}

private const val DAYS_PER_WEEK = 7
