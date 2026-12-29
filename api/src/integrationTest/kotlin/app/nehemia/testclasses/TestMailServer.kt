package app.nehemia.testclasses

import com.icegreen.greenmail.util.GreenMail
import com.icegreen.greenmail.util.ServerSetup
import jakarta.mail.internet.MimeMessage
import java.net.ServerSocket

object TestMailServer {
    private val greenMail: GreenMail by lazy {
        val freePort = ServerSocket(0).use { it.localPort }
        GreenMail(ServerSetup(freePort, "localhost", ServerSetup.PROTOCOL_SMTP)).also { it.start() }
    }

    val port: Int get() = greenMail.smtp.port

    init {
        Runtime.getRuntime().addShutdownHook(Thread { greenMail.stop() })
    }

    fun messagesTo(emailAddress: String): List<MimeMessage> = greenMail.receivedMessages.filter { message ->
        message.allRecipients.any { it.toString() == emailAddress }
    }
}
