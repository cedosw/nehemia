@file:OptIn(ExperimentalUuidApi::class)

package de.fegsb.testclasses

import com.sun.net.httpserver.HttpExchange
import com.sun.net.httpserver.HttpServer
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.boolean
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import java.net.InetSocketAddress
import java.net.URLDecoder
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.CopyOnWriteArrayList
import java.util.concurrent.Executors
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

/** Stellt die Teile der Admin-API von Keycloak nach, die die API nutzt. */
object TestKeycloakServer {
    const val CLIENT_SECRET = "test-client-secret"
    private const val ACCESS_TOKEN = "test-access-token"
    private const val REALM_PATH = "/admin/realms/nehemia"

    class Account(
        val id: Uuid,
        val username: String,
        val email: String,
        val firstName: String,
        val lastName: String,
        val emailVerified: Boolean,
        val enabled: Boolean = true,
        val password: String? = null,
        val isPasswordTemporary: Boolean = false,
    )

    private val accounts = ConcurrentHashMap<Uuid, Account>()
    private val endedSessions = CopyOnWriteArrayList<Uuid>()
    private val receivedRequests = CopyOnWriteArrayList<String>()

    @Volatile
    var responseDelayMillis = 0L

    @Volatile
    var failPasswordRequests = false

    @Volatile
    var beforePasswordIsSet: () -> Unit = {}

    private val server: HttpServer by lazy {
        HttpServer.create(InetSocketAddress("localhost", 0), 0).apply {
            executor = Executors.newCachedThreadPool { runnable -> Thread(runnable).apply { isDaemon = true } }
            createContext("/") { exchange -> exchange.use { handle(it) } }
            start()
        }
    }

    val url: String get() = "http://localhost:${server.address.port}"

    init {
        Runtime.getRuntime().addShutdownHook(Thread { server.stop(0) })
    }

    fun reset() {
        responseDelayMillis = 0
        failPasswordRequests = false
        beforePasswordIsSet = {}
    }

    fun accountsWithEmail(email: String): List<Account> = accounts.values.filter { it.email.equals(email, true) }

    fun requestCount(): Int = receivedRequests.size

    fun hasEndedSessions(accountId: Uuid): Boolean = accountId in endedSessions

    fun addAccount(email: String, username: String = email, emailVerified: Boolean = false): Account {
        val account = Account(Uuid.random(), username, email, "Von", "Hand", emailVerified)
        accounts[account.id] = account
        return account
    }

    private fun handle(exchange: HttpExchange) {
        val path = exchange.requestURI.path
        val body = exchange.requestBody.readBytes().decodeToString()
        receivedRequests += "${exchange.requestMethod} $path"
        Thread.sleep(responseDelayMillis)
        if (path == "/realms/nehemia/protocol/openid-connect/token") {
            answerTokenRequest(exchange, body)
        } else if (exchange.requestHeaders.getFirst("Authorization") != "Bearer $ACCESS_TOKEN") {
            exchange.sendStatus(401)
        } else if (path == "$REALM_PATH/users") {
            if (exchange.requestMethod == "POST") create(exchange, body) else search(exchange)
        } else {
            val segments = path.removePrefix("$REALM_PATH/users/").split('/')
            val account = accounts[Uuid.parse(segments.first())]
            when {
                account == null -> exchange.sendStatus(404)

                segments.size == 1 && exchange.requestMethod == "GET" -> exchange.sendJson(account.toJson())

                segments.size == 1 -> update(exchange, account, body)

                segments[1] == "reset-password" -> setPassword(exchange, account, body)

                else -> {
                    endedSessions += account.id
                    exchange.sendStatus(204)
                }
            }
        }
    }

    private fun answerTokenRequest(exchange: HttpExchange, body: String) {
        val form = body.split('&').associate { field ->
            val (name, value) = field.split('=', limit = 2)
            name to URLDecoder.decode(value, Charsets.UTF_8)
        }
        if (form["client_id"] == "nehemia-api" && form["client_secret"] == CLIENT_SECRET) {
            exchange.sendJson(JsonObject(mapOf("access_token" to JsonPrimitive(ACCESS_TOKEN))))
        } else {
            exchange.sendStatus(401)
        }
    }

    private fun search(exchange: HttpExchange) {
        val email = URLDecoder.decode(
            exchange.requestURI.rawQuery.substringAfter("email=").substringBefore('&'),
            Charsets.UTF_8,
        )
        exchange.sendJson(JsonArray(accountsWithEmail(email).map { it.toJson() }))
    }

    private fun create(exchange: HttpExchange, body: String) {
        val request = Json.parseToJsonElement(body).jsonObject
        val email = request.text("email").lowercase()
        val username = request.text("username")
        if (accounts.values.any { it.email == email || it.username == username }) {
            exchange.sendStatus(409)
            return
        }
        val account = Account(
            id = Uuid.random(),
            username = username,
            email = email,
            firstName = request.text("firstName"),
            lastName = request.text("lastName"),
            emailVerified = request.getValue("emailVerified").jsonPrimitive.boolean,
            enabled = request.getValue("enabled").jsonPrimitive.boolean,
        )
        accounts[account.id] = account
        exchange.responseHeaders.add("Location", "$url$REALM_PATH/users/${account.id}")
        exchange.sendStatus(201)
    }

    private fun update(exchange: HttpExchange, account: Account, body: String) {
        val request = Json.parseToJsonElement(body).jsonObject
        accounts[account.id] = Account(
            id = account.id,
            username = account.username,
            email = request.text("email"),
            firstName = request.text("firstName"),
            lastName = request.text("lastName"),
            emailVerified = request.getValue("emailVerified").jsonPrimitive.boolean,
            enabled = request.getValue("enabled").jsonPrimitive.boolean,
            password = account.password,
            isPasswordTemporary = account.isPasswordTemporary,
        )
        exchange.sendStatus(204)
    }

    private fun setPassword(exchange: HttpExchange, account: Account, body: String) {
        beforePasswordIsSet()
        val request = Json.parseToJsonElement(body).jsonObject
        if (failPasswordRequests) {
            // Wie ein Fehler, der die Anfrage zitiert: Die API darf den Text nicht loggen.
            exchange.sendJson(request, status = 500)
            return
        }
        accounts[account.id] = Account(
            id = account.id,
            username = account.username,
            email = account.email,
            firstName = account.firstName,
            lastName = account.lastName,
            emailVerified = account.emailVerified,
            enabled = account.enabled,
            password = request.text("value"),
            isPasswordTemporary = request.getValue("temporary").jsonPrimitive.boolean,
        )
        exchange.sendStatus(204)
    }

    private fun Account.toJson() = JsonObject(
        mapOf(
            "id" to JsonPrimitive(id.toString()),
            "username" to JsonPrimitive(username),
            "email" to JsonPrimitive(email),
            "firstName" to JsonPrimitive(firstName),
            "lastName" to JsonPrimitive(lastName),
            "emailVerified" to JsonPrimitive(emailVerified),
            "enabled" to JsonPrimitive(enabled),
        ),
    )

    private fun JsonObject.text(name: String) = getValue(name).jsonPrimitive.content

    private fun HttpExchange.sendStatus(status: Int) = sendResponseHeaders(status, -1)

    private fun HttpExchange.sendJson(body: JsonElement, status: Int = 200) {
        val answer = body.toString().encodeToByteArray()
        responseHeaders.add("Content-Type", "application/json")
        sendResponseHeaders(status, answer.size.toLong())
        responseBody.write(answer)
    }
}
