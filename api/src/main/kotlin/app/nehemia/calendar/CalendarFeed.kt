package app.nehemia.calendar

import app.nehemia.core.CALENDAR_FEED_PATH
import io.ktor.resources.*

@Resource("$CALENDAR_FEED_PATH/{token}.ics")
class CalendarFeed(val token: String)
