@file:OptIn(ExperimentalKtorApi::class)

package app.nehemia.core

import io.ktor.openapi.*
import io.ktor.server.application.*
import io.ktor.server.response.*
import io.ktor.server.routing.*
import io.ktor.server.routing.openapi.*
import io.ktor.utils.io.*
import kotlinx.serialization.json.*

private const val ANY_JSON_SCHEMA_TITLE = "kotlinx.serialization.json.JsonElement"

fun Application.createOpenApiSpec(): JsonElement {
    val document = OpenApiDoc(
        info = OpenApiInfo("Nehemia API", "1.0.0"),
        components = Components(
            securitySchemes = mapOf(
                ACCOUNT_AUTHENTICATION to ReferenceOr.Value(
                    HttpSecurityScheme(
                        scheme = "bearer",
                        bearerFormat = "JWT",
                        description = "Access token of an account from Keycloak.",
                    ),
                ),
                LINK_AUTHENTICATION to ReferenceOr.Value(
                    HttpSecurityScheme(
                        scheme = "bearer",
                        description = "Personal link of a user or device token of a bound device.",
                    ),
                ),
            ),
        ),
        security = listOf(mapOf(ACCOUNT_AUTHENTICATION to emptyList())),
    ) + routingRoot.descendants()
    return jsonModule.encodeToJsonElement(document).withAnyJsonSchemas().withNullInNullableEnums()
}

fun Application.configureDocumentation() {
    routing {
        get("/openapi.json") {
            call.respond(call.application.createOpenApiSpec())
        }.hide()
    }
}

private fun JsonElement.withAnyJsonSchemas(): JsonElement = when (this) {
    is JsonObject ->
        if ((this["title"] as? JsonPrimitive)?.contentOrNull == ANY_JSON_SCHEMA_TITLE) {
            JsonObject(emptyMap())
        } else {
            JsonObject(mapValues { (_, value) -> value.withAnyJsonSchemas() })
        }

    is JsonArray -> JsonArray(map { it.withAnyJsonSchemas() })

    else -> this
}

private fun JsonElement.withNullInNullableEnums(): JsonElement = when (this) {
    is JsonObject -> {
        val withNullInChildren = mapValues { (_, value) -> value.withNullInNullableEnums() }
        val values = this["enum"] as? JsonArray
        val isNullable = (this["type"] as? JsonArray)?.contains(JsonPrimitive("null")) == true
        if (isNullable && values != null && JsonNull !in values) {
            JsonObject(withNullInChildren + ("enum" to JsonArray(values + JsonNull)))
        } else {
            JsonObject(withNullInChildren)
        }
    }

    is JsonArray -> JsonArray(map { it.withNullInNullableEnums() })

    else -> this
}
