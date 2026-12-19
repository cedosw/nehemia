@file:OptIn(ExperimentalKtorApi::class)

package de.fegsb.core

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
            ),
        ),
        security = listOf(mapOf(ACCOUNT_AUTHENTICATION to emptyList())),
    ) + routingRoot.descendants()
    return jsonModule.encodeToJsonElement(document).withAnyJsonSchemas()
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
