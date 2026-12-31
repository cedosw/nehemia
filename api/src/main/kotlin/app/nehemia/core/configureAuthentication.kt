@file:OptIn(ExperimentalUuidApi::class)

package app.nehemia.core

import com.auth0.jwk.JwkProviderBuilder
import com.auth0.jwt.JWT
import com.auth0.jwt.algorithms.Algorithm
import com.auth0.jwt.interfaces.Payload
import io.ktor.http.auth.*
import io.ktor.server.application.*
import io.ktor.server.auth.*
import io.ktor.server.auth.jwt.*
import io.ktor.server.config.*
import io.ktor.server.request.*
import io.ktor.server.response.*
import org.koin.ktor.ext.getKoin
import java.net.URI
import java.security.KeyFactory
import java.security.interfaces.RSAPublicKey
import java.security.spec.X509EncodedKeySpec
import java.util.Base64
import java.util.concurrent.TimeUnit
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

const val ACCOUNT_AUTHENTICATION = "account"
const val LINK_AUTHENTICATION = "link"
const val NO_AUTHENTICATION = "none"

const val ACCESS_TOKEN_TYPE = "Bearer"
const val TOKEN_TYPE_CLAIM = "typ"
const val AUTHORIZED_PARTY_CLAIM = "azp"

private const val CLOCK_LEEWAY_SECONDS = 5L
private const val JWKS_CACHE_SIZE = 10L
private const val JWKS_CACHE_HOURS = 24L
private const val JWKS_REQUESTS_PER_MINUTE = 10L

fun Application.configureAuthentication() {
    val authConfig = environment.config.config("nehemia.auth")
    val issuer = authConfig.property("issuer").getString()
    val clientId = authConfig.property("clientId").getString()

    val linkResolver: LinkResolver = getKoin().get()

    install(Authentication) {
        bearer(LINK_AUTHENTICATION) {
            realm = "Nehemia"
            authenticate { credential -> LinkToken(credential.token) }
        }
        jwt(ACCOUNT_AUTHENTICATION) {
            realm = "Nehemia"
            challenge { defaultScheme, realm ->
                val presentedToken = call.request.parseAuthorizationHeader()
                    ?.let { it as? HttpAuthHeader.Single }
                    ?.takeIf { it.authScheme.equals(defaultScheme, ignoreCase = true) }
                    ?.blob
                if (presentedToken != null && linkResolver.isValidToken(LinkToken(presentedToken))) {
                    throw ForbiddenException(
                        ProblemCode.KEINE_BERECHTIGUNG,
                        "A personal link gives no permissions.",
                    )
                }
                call.respond(
                    UnauthorizedResponse(
                        HttpAuthHeader.Parameterized(defaultScheme, mapOf(HttpAuthHeader.Parameters.Realm to realm)),
                    ),
                )
            }
            val fixedPublicKey = authConfig.propertyOrNull("publicKey")?.getString()
            if (fixedPublicKey != null) {
                verifier(
                    JWT.require(Algorithm.RSA256(fixedPublicKey.toRsaPublicKey(), null))
                        .withIssuer(issuer)
                        .withClaim(TOKEN_TYPE_CLAIM, ACCESS_TOKEN_TYPE)
                        .withClaim(AUTHORIZED_PARTY_CLAIM, clientId)
                        .build(),
                )
            } else {
                val jwksUrl = URI("${issuer.trimEnd('/')}/protocol/openid-connect/certs").toURL()
                val jwkProvider = JwkProviderBuilder(jwksUrl)
                    .cached(JWKS_CACHE_SIZE, JWKS_CACHE_HOURS, TimeUnit.HOURS)
                    .rateLimited(JWKS_REQUESTS_PER_MINUTE, 1, TimeUnit.MINUTES)
                    .build()
                verifier(jwkProvider, issuer) {
                    acceptLeeway(CLOCK_LEEWAY_SECONDS)
                    withClaim(TOKEN_TYPE_CLAIM, ACCESS_TOKEN_TYPE)
                    withClaim(AUTHORIZED_PARTY_CLAIM, clientId)
                }
            }
            validate { credential -> credential.payload.toTokenIdentity() }
        }
    }
}

private fun Payload.toTokenIdentity(): TokenIdentity? {
    val accountId = subject?.let { runCatching { Uuid.parse(it) }.getOrNull() }
    val email = getClaim("email").asString()
    return if (accountId != null && email != null) {
        TokenIdentity(
            accountId = accountId,
            email = email,
            isEmailVerified = getClaim("email_verified").asBoolean() == true,
            givenName = getClaim("given_name").asString(),
            familyName = getClaim("family_name").asString(),
        )
    } else {
        null
    }
}

private fun String.toRsaPublicKey(): RSAPublicKey =
    KeyFactory.getInstance("RSA").generatePublic(X509EncodedKeySpec(Base64.getDecoder().decode(this))) as RSAPublicKey
