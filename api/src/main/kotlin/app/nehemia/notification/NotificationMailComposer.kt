package app.nehemia.notification

import app.nehemia.availability.AvailabilityRequestModel

class NotificationMailComposer {
    fun requestStarted(
        recipient: MailRecipient,
        request: AvailabilityRequestModel,
        plannerName: String?,
    ): MailMessage = mail(
        recipient = recipient,
        subject = "Verfügbarkeiten: ${request.title}",
        paragraph = "${plannerName ?: "die Planung"} möchte für „${request.title}“ wissen, wann du Zeit hast. " +
            "Bitte gib bis ${request.deadline.formattedForNotification()} an, " +
            "${attendanceQuestion(request.eventIds.size)}.",
    )

    fun reminder(recipient: MailRecipient, request: AvailabilityRequestModel): MailMessage = mail(
        recipient = recipient,
        subject = "Erinnerung: Verfügbarkeiten: ${request.title}",
        paragraph = "du hast noch nicht alle Verfügbarkeiten für „${request.title}“ angegeben. " +
            "Bitte hole das bis ${request.deadline.formattedForNotification()} nach.",
    )

    fun personalLink(recipient: MailRecipient): MailMessage = mail(
        recipient = recipient,
        subject = "Dein persönlicher Link zu Nehemia",
        paragraph = "über deinen persönlichen Link gibst du an, wann du Zeit hast.",
    )

    private fun mail(recipient: MailRecipient, subject: String, paragraph: String): MailMessage {
        val greeting = "Hallo ${recipient.firstName},"
        val linkIntroduction = "Dein persönlicher Link:"
        val closing = "Der Link gehört nur dir. Bitte gib ihn nicht weiter."
        val link = recipient.personalLinkUrl
        val text = listOf(greeting, paragraph, linkIntroduction, link, closing).joinToString("\n\n")
        val html = "<p>${greeting.escapedHtml()}</p>" +
            "<p>${paragraph.escapedHtml()}</p>" +
            "<p>${linkIntroduction.escapedHtml()}<br><a href=\"${link.escapedHtml()}\">${link.escapedHtml()}</a></p>" +
            "<p>${closing.escapedHtml()}</p>"
        return MailMessage(to = recipient.emailAddress, subject = subject, text = text, html = html)
    }

    private fun attendanceQuestion(eventCount: Int): String = if (eventCount == 1) {
        "ob du beim Termin dabei sein kannst"
    } else {
        "bei welchen der $eventCount Termine du dabei sein kannst"
    }

    private fun String.escapedHtml(): String = replace("&", "&amp;")
        .replace("<", "&lt;")
        .replace(">", "&gt;")
        .replace("\"", "&quot;")
}
