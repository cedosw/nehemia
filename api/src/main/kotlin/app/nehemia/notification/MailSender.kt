package app.nehemia.notification

fun interface MailSender {
    fun send(message: MailMessage)
}
