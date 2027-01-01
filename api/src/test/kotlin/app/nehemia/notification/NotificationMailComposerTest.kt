@file:OptIn(ExperimentalUuidApi::class)

package app.nehemia.notification

import app.nehemia.availability.AvailabilityRequestModel
import kotlinx.datetime.LocalDateTime
import org.junit.Test
import strikt.api.expectThat
import strikt.assertions.contains
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

class NotificationMailComposerTest {
    private val recipient = MailRecipient("anna@mail.test", "Anna", "https://nehemia.test/p/abc")

    private fun request(eventCount: Int) = AvailabilityRequestModel(
        id = Uuid.random(),
        ministryId = Uuid.random(),
        title = "Musik im Mai",
        deadline = LocalDateTime(2030, 5, 3, 18, 0),
        createdByUserId = null,
        createdAt = LocalDateTime(2030, 4, 1, 12, 0),
        closedAt = null,
        eventIds = List(eventCount) { Uuid.random() },
    )

    @Test
    fun shouldAskForAttendanceAtEachOfSeveralEventsCalledTermine() {
        val mail = NotificationMailComposer().requestStarted(recipient, request(3), "Ben Beispiel")

        expectThat(mail.text).contains(
            "Ben Beispiel möchte für „Musik im Mai“ wissen, wann du Zeit hast. " +
                "Bitte gib bis 03.05.2030 um 18:00 Uhr an, bei welchen der 3 Termine du dabei sein kannst.",
        )
    }
}
