package app.nehemia.calendar

import io.ktor.resources.*

@Resource("/calendar/{token}.ics")
class CalendarFeed(val token: String)
