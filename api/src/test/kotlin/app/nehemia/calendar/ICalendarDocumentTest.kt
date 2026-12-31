package app.nehemia.calendar

import app.nehemia.event.EventModel
import app.nehemia.event.EventTypeColor
import app.nehemia.event.EventTypeSummaryModel
import kotlinx.datetime.LocalDateTime
import org.junit.Test
import strikt.api.expectThat
import strikt.assertions.all
import strikt.assertions.contains
import strikt.assertions.isEqualTo
import strikt.assertions.isLessThanOrEqualTo
import java.time.ZoneId
import kotlin.uuid.Uuid

class ICalendarDocumentTest {
    private val document = ICalendarDocument("Gemeinde, Saar; Süd", ZoneId.of("Europe/Berlin"))

    @Test
    fun shouldEscapeSpecialCharacters() {
        val lines = unfoldedLines(event(name = "a\\b;c,d", description = "eins\r\nzwei\ndrei\u0007"))

        expectThat(lines).contains(
            "X-WR-CALNAME:Gemeinde\\, Saar\\; Süd",
            "SUMMARY:a\\\\b\\;c\\,d",
            "DESCRIPTION:eins\\nzwei\\ndrei",
        )
    }

    @Test
    fun shouldFoldLinesAfterSeventyFiveOctetsWithoutSplittingCharacters() {
        val description = "ä€😀".repeat(40)

        val rendered = document.render(listOf(event(description = description)))

        expectThat(rendered.split("\r\n")).all { get { toByteArray(Charsets.UTF_8).size }.isLessThanOrEqualTo(75) }
        expectThat(rendered.replace("\r\n ", "")).contains("DESCRIPTION:$description\r\n")
    }

    @Test
    fun shouldUseEventTypeNameWithoutTitle() {
        expectThat(unfoldedLines(event(name = null))).contains("SUMMARY:Konzert", "CATEGORIES:Konzert")
    }

    @Test
    fun shouldGiveTimestampsInUtcAndEventTimesInBerlin() {
        val lines = unfoldedLines(event())

        expectThat(lines.filter { it.startsWith("DT") || it.startsWith("LAST-MODIFIED") }).isEqualTo(
            listOf(
                "DTSTART:19810329T020000",
                "DTSTART:19961027T030000",
                "DTSTAMP:20260701T100000Z",
                "LAST-MODIFIED:20260701T100000Z",
                "DTSTART;TZID=Europe/Berlin:20261224T170000",
                "DTEND;TZID=Europe/Berlin:20261224T180000",
            ),
        )
    }

    @Test
    fun shouldOmitEndThatIsNotAfterStart() {
        val lines = unfoldedLines(event().copy(endTime = LocalDateTime(2026, 12, 24, 17, 0)))

        expectThat(lines.filter { it.startsWith("DTEND") }).isEqualTo(emptyList())
    }

    private fun unfoldedLines(event: EventModel): List<String> =
        document.render(listOf(event)).replace("\r\n ", "").split("\r\n")

    private fun event(name: String? = "Titel", description: String? = null) = EventModel(
        id = Uuid.random(),
        name = name,
        type = EventTypeSummaryModel(Uuid.random(), "Konzert", EventTypeColor.TON),
        startTime = LocalDateTime(2026, 12, 24, 17, 0),
        endTime = LocalDateTime(2026, 12, 24, 18, 0),
        description = description,
        createdAt = LocalDateTime(2026, 7, 1, 12, 0),
        updatedAt = LocalDateTime(2026, 7, 1, 12, 0),
    )
}
