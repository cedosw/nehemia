package de.fegsb.notification

import de.fegsb.availability.AvailabilityRequestModel
import kotlinx.datetime.LocalDateTime

class NotificationMailComposer {
    fun requestStarted(
        recipient: MailRecipient,
        request: AvailabilityRequestModel,
        plannerName: String?,
    ): MailMessage = mail(
        recipient = recipient,
        subject = "Verfügbarkeiten: ${request.title}",
        paragraph = "${plannerName ?: "Die Planung"} möchte wissen, wann Du Zeit hast. " +
            "Bitte gib bis ${request.deadline.formatted()} an, bei welchen der " +
            "${eventCountText(request.eventIds.size)} Du dabei sein kannst: ${request.title}.",
    )

    fun reminder(recipient: MailRecipient, request: AvailabilityRequestModel): MailMessage = mail(
        recipient = recipient,
        subject = "Erinnerung: Verfügbarkeiten: ${request.title}",
        paragraph = "Du hast noch nicht alle Verfügbarkeiten für \"${request.title}\" angegeben. " +
            "Bitte hole das bis ${request.deadline.formatted()} nach.",
    )

    fun personalLink(recipient: MailRecipient): MailMessage = mail(
        recipient = recipient,
        subject = "Dein persönlicher Link zu Nehemia",
        paragraph = "hier ist Dein persönlicher Link zu Nehemia.",
    )

    private fun mail(recipient: MailRecipient, subject: String, paragraph: String): MailMessage {
        val greeting = "Hallo ${recipient.firstName},"
        val linkIntroduction = "Dein persönlicher Link:"
        val closing = "Der Link gehört nur Dir. Bitte gib ihn nicht weiter."
        val link = recipient.personalLinkUrl
        val text = listOf(greeting, paragraph, linkIntroduction, link, closing).joinToString("\n\n")
        val html = "<p>${greeting.escapedHtml()}</p>" +
            "<p>${paragraph.escapedHtml()}</p>" +
            "<p>${linkIntroduction.escapedHtml()}<br><a href=\"${link.escapedHtml()}\">${link.escapedHtml()}</a></p>" +
            "<p>${closing.escapedHtml()}</p>"
        return MailMessage(to = recipient.emailAddress, subject = subject, text = text, html = html)
    }

    private fun eventCountText(eventCount: Int): String =
        if (eventCount == 1) "1 Veranstaltung" else "$eventCount Veranstaltungen"

    private fun LocalDateTime.formatted(): String = "${twoDigits(day)}.${twoDigits(month.ordinal + 1)}.$year " +
        "um ${twoDigits(hour)}:${twoDigits(minute)} Uhr"

    private fun twoDigits(value: Int): String = value.toString().padStart(2, '0')

    private fun String.escapedHtml(): String = replace("&", "&amp;")
        .replace("<", "&lt;")
        .replace(">", "&gt;")
        .replace("\"", "&quot;")
}
