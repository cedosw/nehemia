package app.nehemia.notification

import jakarta.mail.Authenticator
import jakarta.mail.MessagingException
import jakarta.mail.PasswordAuthentication
import jakarta.mail.Session
import jakarta.mail.Transport
import jakarta.mail.internet.InternetAddress
import jakarta.mail.internet.MimeBodyPart
import jakarta.mail.internet.MimeMessage
import jakarta.mail.internet.MimeMultipart
import java.util.Properties

private const val TIMEOUT_MILLISECONDS = "10000"
private const val SENDER_NAME = "Nehemia"

class SmtpMailSender(private val settings: SmtpSettings) : MailSender {
    private val session: Session = Session.getInstance(sessionProperties(), authenticator())

    override fun send(message: MailMessage) {
        try {
            Transport.send(toMimeMessage(message))
        } catch (exception: MessagingException) {
            throw MailDeliveryException("Mail to ${message.to} could not be sent: ${exception.message}", exception)
        }
    }

    private fun toMimeMessage(message: MailMessage): MimeMessage = MimeMessage(session).apply {
        setFrom(sender())
        setRecipient(jakarta.mail.Message.RecipientType.TO, InternetAddress(message.to))
        setSubject(message.subject, Charsets.UTF_8.name())
        setContent(
            MimeMultipart("alternative").apply {
                addBodyPart(MimeBodyPart().apply { setText(message.text, Charsets.UTF_8.name(), "plain") })
                addBodyPart(MimeBodyPart().apply { setText(message.html, Charsets.UTF_8.name(), "html") })
            },
        )
    }

    private fun sender(): InternetAddress =
        InternetAddress(settings.from).apply { setPersonal(SENDER_NAME, Charsets.UTF_8.name()) }

    private fun sessionProperties(): Properties = Properties().apply {
        put("mail.smtp.host", settings.host)
        put("mail.smtp.port", settings.port.toString())
        put("mail.smtp.connectiontimeout", TIMEOUT_MILLISECONDS)
        put("mail.smtp.timeout", TIMEOUT_MILLISECONDS)
        put("mail.smtp.writetimeout", TIMEOUT_MILLISECONDS)
        if (settings.user != null) {
            put("mail.smtp.auth", "true")
            put("mail.smtp.starttls.enable", "true")
        }
    }

    private fun authenticator(): Authenticator? = settings.user?.let { user ->
        object : Authenticator() {
            override fun getPasswordAuthentication() = PasswordAuthentication(user, settings.password.orEmpty())
        }
    }
}
