package app.nehemia.event

import app.nehemia.core.InvalidRequestException
import app.nehemia.core.ProblemCode
import app.nehemia.core.ProblemException
import kotlinx.datetime.DateTimeUnit
import kotlinx.datetime.LocalDate
import kotlinx.datetime.LocalDateTime
import kotlinx.datetime.LocalTime
import kotlinx.datetime.plus

data class EventPeriod(val from: LocalDate, val to: LocalDate) {
    init {
        validatePeriod(
            from,
            to,
            latestEnd = from.plus(MAX_DAYS - 1, DateTimeUnit.DAY),
            maximumLength = "$MAX_DAYS days",
        )
    }

    val startsAt get() = LocalDateTime(from, START_OF_DAY)
    val endsBefore get() = LocalDateTime(to.plus(1, DateTimeUnit.DAY), START_OF_DAY)
}

fun validatePeriod(from: LocalDate, to: LocalDate, latestEnd: LocalDate, maximumLength: String) {
    if (to < from) {
        throw InvalidRequestException("The end of the period must not be before its start.")
    }
    if (to > latestEnd) {
        throw ProblemException(ProblemCode.ZEITRAUM_ZU_LANG, "The period must not be longer than $maximumLength.")
    }
}

private const val MAX_DAYS = 400
private val START_OF_DAY = LocalTime(0, 0)
