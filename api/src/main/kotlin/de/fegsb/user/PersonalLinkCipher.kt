package de.fegsb.user

import java.security.SecureRandom
import java.util.Base64
import javax.crypto.Cipher
import javax.crypto.spec.GCMParameterSpec
import javax.crypto.spec.SecretKeySpec

private const val KEY_BYTES = 32
private const val IV_BYTES = 12
private const val TAG_BITS = 128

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
        val cipher = Cipher.getInstance("AES/GCM/NoPadding").apply {
            init(Cipher.ENCRYPT_MODE, key, GCMParameterSpec(TAG_BITS, iv))
        }
        return Base64.getEncoder().encodeToString(iv + cipher.doFinal(plainText.toByteArray(Charsets.UTF_8)))
    }

    fun decrypt(encrypted: String): String {
        val bytes = Base64.getDecoder().decode(encrypted)
        val cipher = Cipher.getInstance("AES/GCM/NoPadding").apply {
            init(Cipher.DECRYPT_MODE, key, GCMParameterSpec(TAG_BITS, bytes.copyOfRange(0, IV_BYTES)))
        }
        return String(cipher.doFinal(bytes, IV_BYTES, bytes.size - IV_BYTES), Charsets.UTF_8)
    }
}
