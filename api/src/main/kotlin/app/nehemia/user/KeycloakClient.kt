@file:OptIn(ExperimentalUuidApi::class)

package app.nehemia.user

import app.nehemia.core.ProblemCode
import app.nehemia.core.ProblemException
import kotlinx.coroutines.CoroutineDispatcher
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import org.slf4j.LoggerFactory
import java.net.URI
import java.net.URLEncoder
import java.net.http.HttpClient
import java.net.http.HttpRequest
import java.net.http.HttpResponse
import java.time.Duration
import java.util.concurrent.ExecutionException
import java.util.concurrent.TimeUnit
import java.util.concurrent.TimeoutException
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

private const val SUCCESS_STATUS_CODE = 200

/**
 * Zugang zur Admin-API von Keycloak mit dem Service-Account der API. Weder Anfragen noch Antworten werden geloggt oder
 * in Fehlermeldungen übernommen, weil sie das Secret und Passwörter enthalten.
 */
class KeycloakClient(
    private val settings: KeycloakSettings,
    private val dispatcher: CoroutineDispatcher = Dispatchers.IO,
) {
    private val logger = LoggerFactory.getLogger(KeycloakClient::class.java)
    private val client = HttpClient.newBuilder().connectTimeout(settings.timeout).build()
    private val baseUrl = settings.url.trimEnd('/')
    val timeout: Duration = settings.timeout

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

    suspend fun findSecondFactors(accountId: Uuid): List<SecondFactorModel> =
        withContext(dispatcher) { signIn().findSecondFactors(accountId) }

    fun request(url: String): HttpRequest.Builder = HttpRequest.newBuilder(URI.create(url))

    // Nicht HttpRequest.timeout: Das endet mit den Headern, ein danach hängender Antworttext bliebe unbegrenzt offen.
    fun send(request: HttpRequest.Builder): HttpResponse<String> {
        val answer = client.sendAsync(request.build(), HttpResponse.BodyHandlers.ofString())
        val failure = try {
            return answer.get(timeout.toMillis(), TimeUnit.MILLISECONDS)
        } catch (exception: TimeoutException) {
            answer.cancel(true)
            unavailable("Keycloak did not answer in time.", exception)
        } catch (exception: ExecutionException) {
            unavailable("Keycloak is not reachable.", exception)
        } catch (exception: InterruptedException) {
            Thread.currentThread().interrupt()
            unavailable("The request to Keycloak was interrupted.", exception)
        }
        throw failure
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
