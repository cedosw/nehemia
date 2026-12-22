package de.fegsb.notification

import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.contentOrNull
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import java.io.IOException
import java.net.URI
import java.net.http.HttpClient
import java.net.http.HttpRequest
import java.net.http.HttpResponse
import java.time.Duration

private const val TIMEOUT_SECONDS = 10L
private const val DEVICE_NOT_REGISTERED = "DeviceNotRegistered"
private const val SUCCESS_STATUS_CODE = 200

class ExpoPushSender(private val settings: ExpoPushSettings) : PushSender {
    private val client = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(TIMEOUT_SECONDS)).build()

    override fun send(expoPushTokens: List<String>, content: PushContent): List<PushDeliveryResult> {
        val response = post(toHttpRequest(expoPushTokens, content))
        val results = parseResults(response)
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

    private fun toHttpRequest(expoPushTokens: List<String>, content: PushContent): HttpRequest {
        val messages = JsonArray(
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
        return HttpRequest.newBuilder(URI.create(settings.url))
            .timeout(Duration.ofSeconds(TIMEOUT_SECONDS))
            .header("Content-Type", "application/json")
            .header("Accept", "application/json")
            .apply { settings.accessToken?.let { header("Authorization", "Bearer $it") } }
            .POST(HttpRequest.BodyPublishers.ofString(messages.toString()))
            .build()
    }

    private fun parseResults(body: String): List<PushDeliveryResult> = try {
        Json.parseToJsonElement(body).jsonObject.getValue("data").jsonArray.map { it.jsonObject.toResult() }
    } catch (exception: IllegalArgumentException) {
        throw PushDeliveryException("Expo Push Service answered with an unreadable body.", exception)
    } catch (exception: NoSuchElementException) {
        throw PushDeliveryException("Expo Push Service answered with an unreadable body.", exception)
    }

    private fun JsonObject.toResult(): PushDeliveryResult {
        if (getValue("status").jsonPrimitive.content == "ok") return PushDeliveryResult(PushDeliveryStatus.ACCEPTED)
        val message = get("message")?.jsonPrimitive?.contentOrNull
        val errorCode = get("details")?.jsonObject?.get("error")?.jsonPrimitive?.contentOrNull
        val status =
            if (errorCode ==
                DEVICE_NOT_REGISTERED
            ) {
                PushDeliveryStatus.DEVICE_NOT_REGISTERED
            } else {
                PushDeliveryStatus.REJECTED
            }
        return PushDeliveryResult(status, message ?: errorCode)
    }
}
