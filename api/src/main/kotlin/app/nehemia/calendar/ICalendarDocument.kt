package app.nehemia.calendar

import app.nehemia.core.CHURCH_TIME_ZONE_ID
import app.nehemia.event.EventModel
import kotlinx.datetime.LocalDateTime
import kotlinx.datetime.toJavaLocalDateTime
import java.time.format.DateTimeFormatter

private const val MAX_LINE_OCTETS = 75

private val LOCAL_FORMAT = DateTimeFormatter.ofPattern("yyyyMMdd'T'HHmmss")
private val UTC_FORMAT = DateTimeFormatter.ofPattern("yyyyMMdd'T'HHmmss'Z'")

private val LINE_BREAK = Regex("\r\n|\r|\n")
private val FORBIDDEN_CONTROL_CHARACTERS = Regex("[\\u0000-\\u0008\\u000B-\\u001F\\u007F]")

private val BERLIN_TIME_ZONE = listOf(
    "BEGIN:VTIMEZONE",
    "TZID:$CHURCH_TIME_ZONE_ID",
    "BEGIN:DAYLIGHT",
    "DTSTART:19810329T020000",
    "RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU",
    "TZOFFSETFROM:+0100",
    "TZOFFSETTO:+0200",
    "TZNAME:CEST",
    "END:DAYLIGHT",
    "BEGIN:STANDARD",
    "DTSTART:19961027T030000",
    "RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU",
    "TZOFFSETFROM:+0200",
    "TZOFFSETTO:+0100",
    "TZNAME:CET",
    "END:STANDARD",
    "END:VTIMEZONE",
)

class ICalendarDocument(private val calendarName: String) {
    fun render(events: List<EventModel>): String {
        val lines = listOf(
            "BEGIN:VCALENDAR",
            "VERSION:2.0",
            "PRODID:-//Nehemia//Kalenderabo//DE",
            "CALSCALE:GREGORIAN",
            "X-WR-CALNAME:${escape(calendarName)}",
        ) + BERLIN_TIME_ZONE + events.flatMap(::eventLines) + "END:VCALENDAR"
        return lines.joinToString(separator = "") { fold(it) + "\r\n" }
    }

    private fun eventLines(event: EventModel): List<String> {
        val lastChange = utc(event.updatedAt)
        return listOfNotNull(
            "BEGIN:VEVENT",
            "UID:${event.id}@nehemia",
            "DTSTAMP:$lastChange",
            "LAST-MODIFIED:$lastChange",
            "DTSTART;TZID=$CHURCH_TIME_ZONE_ID:${local(event.startTime)}",
            "DTEND;TZID=$CHURCH_TIME_ZONE_ID:${local(event.endTime)}".takeIf { event.endTime > event.startTime },
            "SUMMARY:${escape(event.name?.takeIf { it.isNotBlank() } ?: event.type.name)}",
            event.location?.takeIf { it.isNotBlank() }?.let { "LOCATION:${escape(it)}" },
            event.description?.takeIf { it.isNotBlank() }?.let { "DESCRIPTION:${escape(it)}" },
            "CATEGORIES:${escape(event.type.name)}",
            "END:VEVENT",
        )
    }

    private fun local(dateTime: LocalDateTime): String = LOCAL_FORMAT.format(dateTime.toJavaLocalDateTime())

    private fun utc(utcDateTime: LocalDateTime): String = UTC_FORMAT.format(utcDateTime.toJavaLocalDateTime())

    private fun escape(text: String): String = text
        .replace("\\", "\\\\")
        .replace(";", "\\;")
        .replace(",", "\\,")
        .replace(LINE_BREAK, "\\\\n")
        .replace(FORBIDDEN_CONTROL_CHARACTERS, "")

    private fun fold(line: String): String {
        val folded = StringBuilder()
        var octets = 0
        line.codePoints().forEach { codePoint ->
            val character = String(Character.toChars(codePoint))
            val size = character.toByteArray(Charsets.UTF_8).size
            if (octets + size > MAX_LINE_OCTETS) {
                folded.append("\r\n ")
                octets = 1
            }
            folded.append(character)
            octets += size
        }
        return folded.toString()
    }
}
