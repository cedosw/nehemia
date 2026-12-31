package app.nehemia.calendar

import app.nehemia.core.CHURCH_TIME_ZONE_ID
import app.nehemia.event.EventRepository
import kotlinx.datetime.LocalDateTime
import kotlinx.datetime.toKotlinLocalDateTime
import java.time.LocalDate
import java.time.ZoneId

private const val MONTHS_OF_HISTORY = 6L

class CalendarFeedService(
    private val subscriptionRepository: CalendarSubscriptionRepository,
    private val audience: CalendarAudience,
    private val eventRepository: EventRepository,
    private val calendarName: String,
) {
    fun feedFor(token: String): String? {
        val userId = subscriptionRepository.findUserIdByToken(token)
        if (userId == null || !audience.maySeeEvents(userId)) return null
        val events = eventRepository.findStartingFrom(startOfHistory())
        return ICalendarDocument(calendarName).render(events)
    }

    private fun startOfHistory(): LocalDateTime = LocalDate.now(ZoneId.of(CHURCH_TIME_ZONE_ID))
        .minusMonths(MONTHS_OF_HISTORY)
        .atStartOfDay()
        .toKotlinLocalDateTime()
}
