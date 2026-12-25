@file:OptIn(ExperimentalUuidApi::class)

package de.fegsb.user

import de.fegsb.core.ProblemCode
import de.fegsb.core.ProblemException
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import org.slf4j.LoggerFactory
import java.io.IOException
import java.net.URI
import java.net.URLEncoder
import java.net.http.HttpClient
import java.net.http.HttpRequest
import java.net.http.HttpResponse
import kotlin.uuid.ExperimentalUuidApi

private const val SUCCESS_STATUS_CODE = 200

/**
 * Zugang zur Admin-API von Keycloak mit dem Service-Account der API. Weder Anfragen noch Antworten werden geloggt oder
 * in Fehlermeldungen übernommen, weil sie das Secret und Passwörter enthalten.
 */
class KeycloakClient(private val settings: KeycloakSettings) {
    private val logger = LoggerFactory.getLogger(KeycloakClient::class.java)
    private val client = HttpClient.newBuilder().connectTimeout(settings.timeout).build()
    private val baseUrl = settings.url.trimEnd('/')

    fun signIn(): KeycloakSession {
        val form = mapOf(
            "grant_type" to "client_credentials",
            "client_id" to settings.clientId,
            "client_secret" to settings.clientSecret,
        ).entries.joinToString("&") { "${it.key}=${URLEncoder.encode(it.value, Charsets.UTF_8)}" }
        val response = send(
            request("$baseUrl/realms/${settings.realm}/protocol/openid-connect/token")
                .header("Content-Type", "application/x-www-form-urlencoded")
                .POST(HttpRequest.BodyPublishers.ofString(form)),
        )
        if (response.statusCode() != SUCCESS_STATUS_CODE) {
            throw unavailable("Keycloak rejected the client ${settings.clientId}: status ${response.statusCode()}.")
        }
        val accessToken = readAnswer {
            Json.parseToJsonElement(response.body()).jsonObject.getValue("access_token").jsonPrimitive.content
        }
        return KeycloakSession(this, "$baseUrl/admin/realms/${settings.realm}", accessToken)
    }

    fun request(url: String): HttpRequest.Builder = HttpRequest.newBuilder(URI.create(url)).timeout(settings.timeout)

    fun send(request: HttpRequest.Builder): HttpResponse<String> = try {
        client.send(request.build(), HttpResponse.BodyHandlers.ofString())
    } catch (exception: IOException) {
        throw unavailable("Keycloak is not reachable.", exception)
    } catch (exception: InterruptedException) {
        Thread.currentThread().interrupt()
        throw unavailable("The request to Keycloak was interrupted.", exception)
    }

    fun <T> readAnswer(read: () -> T): T = try {
        read()
    } catch (@Suppress("TooGenericExceptionCaught", "SwallowedException") exception: RuntimeException) {
        // Die Exception bleibt weg, weil ihr Text die Antwort mit dem Token zitieren kann.
        throw unavailable("Keycloak answered with an unreadable body.")
    }

    /** [exception] nur ohne Antworttext von Keycloak übergeben, sie landet im Log. */
    fun unavailable(description: String, exception: Exception? = null): ProblemException {
        logger.warn(description, exception)
        return ProblemException(ProblemCode.ANMELDEDIENST_NICHT_ERREICHBAR, "The sign-in service is not available.")
    }
}
