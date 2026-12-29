@file:OptIn(ExperimentalUuidApi::class)

package app.nehemia.testclasses

import com.auth0.jwt.JWT
import com.auth0.jwt.algorithms.Algorithm
import java.security.KeyPairGenerator
import java.security.interfaces.RSAPrivateKey
import java.security.interfaces.RSAPublicKey
import java.util.Base64
import java.util.Date
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

object TestTokens {
    const val ISSUER = "http://keycloak.test/realms/nehemia"
    const val CLIENT_ID = "nehemia-web"
    const val ADMIN_EMAIL = "admin@nehemia.test"

    private const val RSA_KEY_SIZE = 2048
    private const val TOKEN_VALIDITY_MILLIS = 60_000L

    private val keyPair = KeyPairGenerator.getInstance("RSA").apply { initialize(RSA_KEY_SIZE) }.generateKeyPair()

    val publicKeyBase64: String = Base64.getEncoder().encodeToString(keyPair.public.encoded)

    val linkKeyBase64: String = Base64.getEncoder().encodeToString(ByteArray(32) { it.toByte() })

    val adminAccountId: Uuid = Uuid.random()

    fun tokenFor(
        accountId: Uuid,
        email: String,
        emailVerified: Boolean = true,
        givenName: String = "Test",
        familyName: String = "Konto",
        issuer: String = ISSUER,
        tokenType: String = "Bearer",
        clientId: String = CLIENT_ID,
        privateKey: RSAPrivateKey = keyPair.private as RSAPrivateKey,
        expiresAt: Date = Date(System.currentTimeMillis() + TOKEN_VALIDITY_MILLIS),
    ): String = JWT.create()
        .withIssuer(issuer)
        .withSubject(accountId.toString())
        .withClaim("typ", tokenType)
        .withClaim("azp", clientId)
        .withClaim("email", email)
        .withClaim("email_verified", emailVerified)
        .withClaim("given_name", givenName)
        .withClaim("family_name", familyName)
        .withExpiresAt(expiresAt)
        .sign(Algorithm.RSA256(keyPair.public as RSAPublicKey, privateKey))

    fun adminToken(): String = tokenFor(adminAccountId, ADMIN_EMAIL)

    fun unknownPrivateKey(): RSAPrivateKey = KeyPairGenerator.getInstance("RSA").apply {
        initialize(RSA_KEY_SIZE)
    }.generateKeyPair().private as RSAPrivateKey
}
