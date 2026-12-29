package app.nehemia.testclasses

import com.sun.net.httpserver.HttpServer
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import java.net.InetSocketAddress
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.CopyOnWriteArrayList

object TestExpoServer {
    const val UNREGISTERED_MARKER = "unregistered"
    const val FAILING_MARKER = "failing"
    const val RECEIPT_UNREGISTERED_MARKER = "receiptgone"

    class ReceivedPush(val to: String, val title: String, val body: String, val data: Map<String, String>)

    private val received = CopyOnWriteArrayList<ReceivedPush>()
    private val sendRequests = CopyOnWriteArrayList<List<String>>()
    private val tokenByTicketId = ConcurrentHashMap<String, String>()
    private val requestedReceiptIds = CopyOnWriteArrayList<String>()

    @Volatile
    var failReceiptRequests = false

    private val server: HttpServer by lazy {
        HttpServer.create(InetSocketAddress("localhost", 0), 0).apply {
            createContext("/push/send") { exchange ->
                val messages = Json.parseToJsonElement(exchange.requestBody.readBytes().decodeToString()).jsonArray
                    .map { it.jsonObject }
                received += messages.map { it.toReceivedPush() }
                sendRequests += listOf(messages.map { it.getValue("to").jsonPrimitive.content })
                if (messages.any { it.getValue("to").jsonPrimitive.content.contains(FAILING_MARKER) }) {
                    exchange.sendResponseHeaders(500, -1)
                    exchange.close()
                    return@createContext
                }
                val answer = JsonObject(mapOf("data" to JsonArray(messages.map { it.toTicket() }))).toString()
                    .encodeToByteArray()
                exchange.responseHeaders.add("Content-Type", "application/json")
                exchange.sendResponseHeaders(200, answer.size.toLong())
                exchange.responseBody.use { it.write(answer) }
            }
            createContext("/push/getReceipts") { exchange ->
                val ids = Json.parseToJsonElement(exchange.requestBody.readBytes().decodeToString()).jsonObject
                    .getValue("ids").jsonArray.map { it.jsonPrimitive.content }
                requestedReceiptIds += ids
                if (failReceiptRequests) {
                    exchange.sendResponseHeaders(500, -1)
                    exchange.close()
                    return@createContext
                }
                val receipts = ids.filter { tokenByTicketId.containsKey(it) }
                    .associateWith { receiptFor(tokenByTicketId.getValue(it)) }
                val answer = JsonObject(mapOf("data" to JsonObject(receipts))).toString().encodeToByteArray()
                exchange.responseHeaders.add("Content-Type", "application/json")
                exchange.sendResponseHeaders(200, answer.size.toLong())
                exchange.responseBody.use { it.write(answer) }
            }
            start()
        }
    }

    val baseUrl: String get() = "http://localhost:${server.address.port}"

    init {
        Runtime.getRuntime().addShutdownHook(Thread { server.stop(0) })
    }

    fun pushesTo(expoPushToken: String): List<ReceivedPush> = received.filter { it.to == expoPushToken }

    fun sendRequestSizesContaining(expoPushToken: String): List<Int> =
        sendRequests.filter { expoPushToken in it }.map { it.size }

    fun receiptRequestsFor(ticketId: String): Int = requestedReceiptIds.count { it == ticketId }

    fun ticketIdsOf(expoPushToken: String): List<String> =
        tokenByTicketId.filterValues { it == expoPushToken }.keys.toList()

    fun receiptUnregisteredToken(): String =
        "ExponentPushToken[$RECEIPT_UNREGISTERED_MARKER-${java.util.UUID.randomUUID()}]"

    fun unregisteredToken(): String = "ExponentPushToken[$UNREGISTERED_MARKER-${java.util.UUID.randomUUID()}]"

    fun failingToken(): String = "ExponentPushToken[$FAILING_MARKER-${java.util.UUID.randomUUID()}]"

    fun registeredToken(): String = "ExponentPushToken[${java.util.UUID.randomUUID()}]"

    private fun JsonObject.toReceivedPush() = ReceivedPush(
        to = getValue("to").jsonPrimitive.content,
        title = getValue("title").jsonPrimitive.content,
        body = getValue("body").jsonPrimitive.content,
        data = getValue("data").jsonObject.mapValues { it.value.jsonPrimitive.content },
    )

    private fun JsonObject.toTicket(): JsonObject =
        if (getValue("to").jsonPrimitive.content.contains(UNREGISTERED_MARKER)) {
            JsonObject(
                mapOf(
                    "status" to JsonPrimitive("error"),
                    "message" to JsonPrimitive("The recipient device is not registered with FCM."),
                    "details" to JsonObject(mapOf("error" to JsonPrimitive("DeviceNotRegistered"))),
                ),
            )
        } else {
            val ticketId = "ticket-${java.util.UUID.randomUUID()}"
            tokenByTicketId[ticketId] = getValue("to").jsonPrimitive.content
            JsonObject(mapOf("status" to JsonPrimitive("ok"), "id" to JsonPrimitive(ticketId)))
        }

    private fun receiptFor(token: String): JsonObject = if (token.contains(RECEIPT_UNREGISTERED_MARKER)) {
        JsonObject(
            mapOf(
                "status" to JsonPrimitive("error"),
                "message" to JsonPrimitive("The device cannot receive push notifications anymore."),
                "details" to JsonObject(mapOf("error" to JsonPrimitive("DeviceNotRegistered"))),
            ),
        )
    } else {
        JsonObject(mapOf("status" to JsonPrimitive("ok")))
    }
}
