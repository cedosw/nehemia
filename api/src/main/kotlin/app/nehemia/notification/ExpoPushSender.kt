package app.nehemia.notification

import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.contentOrNull
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import org.slf4j.LoggerFactory
import java.io.IOException
import java.net.URI
import java.net.http.HttpClient
import java.net.http.HttpRequest
import java.net.http.HttpResponse
import java.time.Duration

private const val TIMEOUT_SECONDS = 10L
private const val DEVICE_NOT_REGISTERED = "DeviceNotRegistered"
private const val SUCCESS_STATUS_CODE = 200
private const val MAX_MESSAGES_PER_REQUEST = 100

class ExpoPushSender(private val settings: ExpoPushSettings) : PushSender {
    private val logger = LoggerFactory.getLogger(ExpoPushSender::class.java)
    private val client = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(TIMEOUT_SECONDS)).build()

    private val sendUrl = "${settings.baseUrl.trimEnd('/')}/push/send"
    private val receiptsUrl = "${settings.baseUrl.trimEnd('/')}/push/getReceipts"

    override fun send(expoPushTokens: List<String>, content: PushContent): List<PushDeliveryResult> =
        expoPushTokens.chunked(MAX_MESSAGES_PER_REQUEST).flatMap { tokens ->
            try {
                sendChunk(tokens, content)
            } catch (exception: PushDeliveryException) {
                logger.warn("Push to {} devices failed.", tokens.size, exception)
                tokens.map { PushDeliveryResult(PushDeliveryStatus.REJECTED, exception.message) }
            }
        }

    override fun fetchReceipts(ticketIds: List<String>): Map<String, PushDeliveryResult> {
        val body = JsonObject(mapOf("ids" to JsonArray(ticketIds.map { JsonPrimitive(it) })))
        return parseReceipts(post(jsonPostRequest(receiptsUrl, body)))
    }

    private fun sendChunk(expoPushTokens: List<String>, content: PushContent): List<PushDeliveryResult> {
        val results = parseResults(post(jsonPostRequest(sendUrl, toMessages(expoPushTokens, content))))
        if (results.size != expoPushTokens.size) {
            throw PushDeliveryException(
                "Expo Push Service answered ${results.size} results for ${expoPushTokens.size} tokens.",
            )
        }
        return results
    }

    private fun post(request: HttpRequest): String {
        val response = sendRequest(request)
        if (response.statusCode() != SUCCESS_STATUS_CODE) {
            throw PushDeliveryException("Expo Push Service answered with status ${response.statusCode()}.")
        }
        return response.body()
    }

    private fun sendRequest(request: HttpRequest): HttpResponse<String> {
        try {
            return client.send(request, HttpResponse.BodyHandlers.ofString())
        } catch (exception: IOException) {
            throw PushDeliveryException("Push could not be sent: ${exception.message}", exception)
        } catch (exception: InterruptedException) {
            Thread.currentThread().interrupt()
            throw PushDeliveryException("Push was interrupted.", exception)
        }
    }

    private fun toMessages(expoPushTokens: List<String>, content: PushContent): JsonArray = JsonArray(
        expoPushTokens.map { token ->
            JsonObject(
                mapOf(
                    "to" to JsonPrimitive(token),
                    "title" to JsonPrimitive(content.title),
                    "body" to JsonPrimitive(content.body),
                    "data" to JsonObject(content.data.mapValues { JsonPrimitive(it.value) }),
                ),
            )
        },
    )

    private fun jsonPostRequest(url: String, body: JsonElement): HttpRequest = HttpRequest.newBuilder(URI.create(url))
        .timeout(Duration.ofSeconds(TIMEOUT_SECONDS))
        .header("Content-Type", "application/json")
        .header("Accept", "application/json")
        .apply { settings.accessToken?.let { header("Authorization", "Bearer $it") } }
        .POST(HttpRequest.BodyPublishers.ofString(body.toString()))
        .build()

    private fun parseResults(body: String): List<PushDeliveryResult> =
        parseData(body) { data -> data.jsonArray.map { it.jsonObject.toResult() } }

    private fun parseReceipts(body: String): Map<String, PushDeliveryResult> =
        parseData(body) { data -> data.jsonObject.mapValues { it.value.jsonObject.toResult() } }

    private fun <T> parseData(body: String, read: (JsonElement) -> T): T = try {
        read(Json.parseToJsonElement(body).jsonObject.getValue("data"))
    } catch (@Suppress("TooGenericExceptionCaught") exception: RuntimeException) {
        throw PushDeliveryException("Expo Push Service answered with an unreadable body.", exception)
    }

    private fun JsonObject.toResult(): PushDeliveryResult {
        if (getValue("status").jsonPrimitive.content == "ok") {
            return PushDeliveryResult(PushDeliveryStatus.ACCEPTED, ticketId = get("id")?.jsonPrimitive?.contentOrNull)
        }
        val message = get("message")?.jsonPrimitive?.contentOrNull
        val errorCode = get("details")?.jsonObject?.get("error")?.jsonPrimitive?.contentOrNull
        val status = if (errorCode == DEVICE_NOT_REGISTERED) {
            PushDeliveryStatus.DEVICE_NOT_REGISTERED
        } else {
            PushDeliveryStatus.REJECTED
        }
        return PushDeliveryResult(status, message ?: errorCode)
    }
}
