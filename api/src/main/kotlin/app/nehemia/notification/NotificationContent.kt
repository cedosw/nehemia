package app.nehemia.notification

class NotificationContent(val push: PushContent?, val composeMail: (MailRecipient) -> MailMessage) {
    companion object {
        fun mailOnly(composeMail: (MailRecipient) -> MailMessage) = NotificationContent(null, composeMail)
    }
}
