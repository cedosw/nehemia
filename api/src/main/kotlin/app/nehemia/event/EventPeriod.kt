package app.nehemia.event

import app.nehemia.core.InvalidRequestException
import app.nehemia.core.ProblemCode
import app.nehemia.core.ProblemException
import kotlinx.datetime.DateTimeUnit
import kotlinx.datetime.LocalDate
import kotlinx.datetime.LocalDateTime
import kotlinx.datetime.LocalTime
import kotlinx.datetime.daysUntil
import kotlinx.datetime.plus

data class EventPeriod(val from: LocalDate, val to: LocalDate) {
    val startsAt get() = LocalDateTime(from, START_OF_DAY)
    val endsBefore get() = LocalDateTime(to.plus(1, DateTimeUnit.DAY), START_OF_DAY)

    fun validate() {
        if (to < from) {
            throw InvalidRequestException("The end of the period must not be before its start.")
        }
        if (from.daysUntil(to) >= MAX_DAYS) {
            throw ProblemException(ProblemCode.ZEITRAUM_ZU_LANG, "The period must not be longer than $MAX_DAYS days.")
        }
    }
}

private const val MAX_DAYS = 400
private val START_OF_DAY = LocalTime(0, 0)
