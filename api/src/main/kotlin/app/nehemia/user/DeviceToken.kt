package app.nehemia.user

import app.nehemia.core.SecretToken
import java.security.SecureRandom
import java.util.Base64

private const val TOKEN_BYTES = 32

object DeviceToken {
    // Der Punkt kommt in persönlichen Links (Base64-URL) nie vor, so unterscheidet schon das Präfix den Gerätetoken.
    private const val PREFIX = "device."
    private val random = SecureRandom()

    fun generate(): String {
        val bytes = ByteArray(TOKEN_BYTES).also(random::nextBytes)
        return PREFIX + Base64.getUrlEncoder().withoutPadding().encodeToString(bytes)
    }

    fun isDeviceToken(token: String): Boolean = token.startsWith(PREFIX)

    fun hash(token: String): String = SecretToken.hash(token)
}
