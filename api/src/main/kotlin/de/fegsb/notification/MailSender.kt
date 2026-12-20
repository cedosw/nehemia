package de.fegsb.notification

fun interface MailSender {
    fun send(message: MailMessage)
}
