package app.nehemia.user

import java.security.SecureRandom

/** Ohne 0, O, 1, l und I, weil das Passwort abgelesen und abgetippt wird. */
const val TEMPORARY_PASSWORD_ALPHABET = "abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789"
const val TEMPORARY_PASSWORD_LENGTH = 20

object TemporaryPasswordGenerator {
    private val random = SecureRandom()

    fun generate(): String = buildString {
        repeat(TEMPORARY_PASSWORD_LENGTH) {
            append(TEMPORARY_PASSWORD_ALPHABET[random.nextInt(TEMPORARY_PASSWORD_ALPHABET.length)])
        }
    }
}
