@file:OptIn(ExperimentalUuidApi::class)

package app.nehemia.user

import app.nehemia.core.ProblemCode
import app.nehemia.core.ProblemException
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.booleanOrNull
import kotlinx.serialization.json.contentOrNull
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import kotlinx.serialization.json.long
import java.net.URLEncoder
import java.net.http.HttpRequest
import java.net.http.HttpResponse
import kotlin.time.Instant
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

private const val OK = 200
private const val CREATED = 201
private const val NO_CONTENT = 204
private const val BAD_REQUEST = 400
private const val NOT_FOUND = 404
private const val CONFLICT = 409

private fun rejected() =
    ProblemException(ProblemCode.KONTOZUGANG_ABGELEHNT, "The sign-in service rejected the account.")

class KeycloakSession(
    private val client: KeycloakClient,
    private val realmUrl: String,
    private val accessToken: String,
) {
    fun findByEmail(email: String): KeycloakAccount? {
        val query = "email=${URLEncoder.encode(email, Charsets.UTF_8)}&exact=true"
        val response = client.send(authorized("$realmUrl/users?$query").GET())
        requireStatus(response, OK)
        return client.readAnswer {
            Json.parseToJsonElement(response.body()).jsonArray
                .map { it.jsonObject.toAccount() }
                .firstOrNull { it.email.equals(email, ignoreCase = true) }
        }
    }

    fun findById(accountId: Uuid): KeycloakAccount? {
        val response = client.send(authorized("$realmUrl/users/$accountId").GET())
        if (response.statusCode() == NOT_FOUND) return null
        requireStatus(response, OK)
        return client.readAnswer { Json.parseToJsonElement(response.body()).jsonObject.toAccount() }
    }

    /** Liefert `null`, wenn es schon ein Konto mit diesem Benutzernamen oder dieser Adresse gibt. */
    fun create(email: String, firstName: String, lastName: String): Uuid? {
        val account = JsonObject(
            mapOf(
                "username" to JsonPrimitive(email.lowercase()),
                "email" to JsonPrimitive(email),
                "firstName" to JsonPrimitive(firstName),
                "lastName" to JsonPrimitive(lastName),
                "emailVerified" to JsonPrimitive(true),
                "enabled" to JsonPrimitive(true),
            ),
        )
        val response = client.send(json("$realmUrl/users", "POST", account))
        return when (response.statusCode()) {
            CONFLICT -> null

            BAD_REQUEST -> throw rejected()

            else -> {
                requireStatus(response, CREATED)
                client.readAnswer {
                    Uuid.parse(response.headers().firstValue("Location").orElseThrow().substringAfterLast('/'))
                }
            }
        }
    }

    fun confirmEmail(account: KeycloakAccount) {
        val confirmed = JsonObject(account.representation + ("emailVerified" to JsonPrimitive(true)))
        requireAccepted(client.send(json("$realmUrl/users/${account.id}", "PUT", confirmed)))
    }

    fun setTemporaryPassword(accountId: Uuid, password: String) {
        val credential = JsonObject(
            mapOf(
                "type" to JsonPrimitive("password"),
                "value" to JsonPrimitive(password),
                "temporary" to JsonPrimitive(true),
            ),
        )
        requireAccepted(client.send(json("$realmUrl/users/$accountId/reset-password", "PUT", credential)))
    }

    /** Nur Authenticator-Apps. Alles, was Keycloak sonst zu ihnen speichert, bleibt hier. */
    fun findSecondFactors(accountId: Uuid): List<SecondFactorModel> {
        val response = client.send(authorized("$realmUrl/users/$accountId/credentials").GET())
        requireStatus(response, OK)
        return client.readAnswer {
            Json.parseToJsonElement(response.body()).jsonArray
                .map { it.jsonObject }
                .filter { it.getValue("type").jsonPrimitive.content == "otp" }
                .map { it.toSecondFactor() }
        }
    }

    fun endSessions(accountId: Uuid) {
        val request = authorized("$realmUrl/users/$accountId/logout").POST(HttpRequest.BodyPublishers.noBody())
        requireStatus(client.send(request), NO_CONTENT)
    }

    private fun authorized(url: String): HttpRequest.Builder =
        client.request(url).header("Authorization", "Bearer $accessToken")

    private fun json(url: String, method: String, body: JsonElement): HttpRequest.Builder = authorized(url)
        .header("Content-Type", "application/json")
        .method(method, HttpRequest.BodyPublishers.ofString(body.toString()))

    private fun requireAccepted(response: HttpResponse<String>) {
        if (response.statusCode() == BAD_REQUEST || response.statusCode() == CONFLICT) throw rejected()
        requireStatus(response, NO_CONTENT)
    }

    private fun requireStatus(response: HttpResponse<String>, expected: Int) {
        if (response.statusCode() != expected) {
            val request = response.request()
            throw client.unavailable(
                "Keycloak answered ${request.method()} ${request.uri().path} with status ${response.statusCode()}.",
            )
        }
    }
}

private fun JsonObject.toSecondFactor() = SecondFactorModel(
    id = getValue("id").jsonPrimitive.content,
    label = get("userLabel")?.jsonPrimitive?.contentOrNull?.ifBlank { null },
    createdAt = Instant.fromEpochMilliseconds(getValue("createdDate").jsonPrimitive.long),
)

private fun JsonObject.toAccount() = KeycloakAccount(
    id = Uuid.parse(getValue("id").jsonPrimitive.content),
    email = get("email")?.jsonPrimitive?.contentOrNull.orEmpty(),
    isEnabled = get("enabled")?.jsonPrimitive?.booleanOrNull != false,
    representation = this,
)
