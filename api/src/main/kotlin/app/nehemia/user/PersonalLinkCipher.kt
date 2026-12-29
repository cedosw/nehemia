package app.nehemia.user

import org.slf4j.LoggerFactory
import java.security.GeneralSecurityException
import java.security.SecureRandom
import java.util.Base64
import javax.crypto.Cipher
import javax.crypto.spec.GCMParameterSpec
import javax.crypto.spec.SecretKeySpec

private const val KEY_BYTES = 32
private const val IV_BYTES = 12
private const val TAG_BITS = 128

private val logger = LoggerFactory.getLogger(PersonalLinkCipher::class.java)

class PersonalLinkCipher(base64Key: String?) {
    private val key: SecretKeySpec

    init {
        val keyBytes = base64Key?.takeIf {
            it.isNotBlank()
        }?.let { runCatching { Base64.getDecoder().decode(it) }.getOrNull() }
        require(keyBytes != null && keyBytes.size == KEY_BYTES) {
            "NEHEMIA_LINK_KEY must be set to 32 random bytes encoded as Base64, e.g. from `openssl rand -base64 32`."
        }
        key = SecretKeySpec(keyBytes, "AES")
    }

    fun encrypt(plainText: String): String {
        val iv = ByteArray(IV_BYTES).also(SecureRandom()::nextBytes)
        val cipher = newCipher(Cipher.ENCRYPT_MODE, iv)
        return Base64.getEncoder().encodeToString(iv + cipher.doFinal(plainText.toByteArray(Charsets.UTF_8)))
    }

    fun decrypt(encrypted: String): String {
        val bytes = Base64.getDecoder().decode(encrypted)
        val cipher = newCipher(Cipher.DECRYPT_MODE, bytes.copyOfRange(0, IV_BYTES))
        return String(cipher.doFinal(bytes, IV_BYTES, bytes.size - IV_BYTES), Charsets.UTF_8)
    }

    fun decryptOrNull(encrypted: String): String? = try {
        decrypt(encrypted)
    } catch (exception: GeneralSecurityException) {
        logger.error(
            "A stored personal link cannot be decrypted, was NEHEMIA_LINK_KEY changed? It is treated as missing.",
            exception,
        )
        null
    } catch (exception: IllegalArgumentException) {
        logger.error("A stored personal link is not valid Base64. It is treated as missing.", exception)
        null
    }

    private fun newCipher(mode: Int, iv: ByteArray): Cipher = Cipher.getInstance("AES/GCM/NoPadding").apply {
        init(mode, key, GCMParameterSpec(TAG_BITS, iv))
    }
}
