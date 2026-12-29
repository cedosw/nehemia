package app.nehemia.notification

data class MailMessage(val to: String, val subject: String, val text: String, val html: String)
