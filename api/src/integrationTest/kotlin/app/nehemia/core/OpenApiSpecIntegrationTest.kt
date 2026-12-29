package app.nehemia.core

import app.nehemia.testApp
import app.nehemia.testclasses.BaseTest
import io.ktor.client.call.*
import io.ktor.client.request.*
import io.ktor.http.*
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import org.junit.Test
import strikt.api.expectThat
import strikt.assertions.contains
import strikt.assertions.isEmpty
import strikt.assertions.isEqualTo
import strikt.assertions.isNotEmpty
import java.io.File

class OpenApiSpecIntegrationTest : BaseTest() {

    @Test
    fun shouldMatchCheckedInOpenApiSpec() = testApp {
        val checkedInSpec = jsonModule.parseToJsonElement(File("openapi.json").readText())

        httpClient.get("/openapi.json")
            .apply {
                expectThat(status).isEqualTo(HttpStatusCode.OK)
                expectThat(body<JsonElement>()).describedAs(
                    "api/openapi.json passt nicht zu den Routen der API. Mit ./gradlew exportOpenApi neu erzeugen.",
                ).isEqualTo(checkedInSpec)
            }
    }

    @Test
    fun shouldDescribeEveryOperationWithOperationId() = testApp {
        httpClient.get("/openapi.json")
            .apply {
                expectThat(status).isEqualTo(HttpStatusCode.OK)
                val paths = body<JsonObject>().getValue("paths").jsonObject
                val operationsWithoutId = paths.flatMap { (path, pathItem) ->
                    pathItem.jsonObject
                        .filterValues { it.jsonObject["operationId"] == null }
                        .keys
                        .map { method -> "$method $path" }
                }
                expectThat(operationsWithoutId).describedAs(
                    "Operationen ohne operationId, Route mit describeJson beschreiben",
                ).isEmpty()
            }
    }

    @Test
    fun shouldReferenceProblemDetailsInEveryErrorResponse() = testApp {
        httpClient.get("/openapi.json")
            .apply {
                expectThat(status).isEqualTo(HttpStatusCode.OK)
                val paths = body<JsonObject>().getValue("paths").jsonObject
                val errorResponsesWithoutProblemDetails = paths.flatMap { (path, pathItem) ->
                    pathItem.jsonObject.flatMap { (method, operation) ->
                        operation.jsonObject.getValue("responses").jsonObject
                            .filterKeys { it.startsWith("4") || it.startsWith("5") }
                            .filterValues { response ->
                                val schema = response.jsonObject["content"]?.jsonObject
                                    ?.get("application/problem+json")?.jsonObject?.get("schema")?.jsonObject
                                schema?.get("\$ref")?.jsonPrimitive?.content != "#/components/schemas/ProblemDetails"
                            }
                            .keys
                            .map { statusCode -> "$method $path $statusCode" }
                    }
                }
                expectThat(errorResponsesWithoutProblemDetails).describedAs(
                    "Fehlerantworten ohne Schema ProblemDetails, Route mit describeJson beschreiben",
                ).isEmpty()
            }
    }

    @Test
    fun shouldDescribeBadRequestForEveryOperationWithPathParameter() = testApp {
        httpClient.get("/openapi.json")
            .apply {
                expectThat(status).isEqualTo(HttpStatusCode.OK)
                val paths = body<JsonObject>().getValue("paths").jsonObject
                val operationsWithoutBadRequest = paths.filterKeys { it.contains('{') }.flatMap { (path, pathItem) ->
                    pathItem.jsonObject
                        .filterValues { it.jsonObject.getValue("responses").jsonObject["400"] == null }
                        .keys
                        .map { method -> "$method $path" }
                }
                expectThat(operationsWithoutBadRequest).describedAs(
                    "Operationen mit Pfad-Parametern ohne 400-Antwort, Route mit describeJson beschreiben",
                ).isEmpty()
            }
    }

    @Test
    fun shouldAllowNullInEveryNullableEnum() = testApp {
        httpClient.get("/openapi.json")
            .apply {
                expectThat(status).isEqualTo(HttpStatusCode.OK)
                expectThat(nullableEnumsWithoutNull(body<JsonElement>(), "")).describedAs(
                    "Enums mit Typ null ohne null unter enum, der Client lehnt null sonst ab",
                ).isEmpty()
            }
    }

    @Test
    fun shouldDeclareEverySecuritySchemeThatOperationsRequire() = testApp {
        httpClient.get("/openapi.json")
            .apply {
                expectThat(status).isEqualTo(HttpStatusCode.OK)
                val spec = body<JsonObject>()
                val declared = spec.getValue("components").jsonObject.getValue("securitySchemes").jsonObject.keys
                val required = securityRequirementNames(spec)
                expectThat(required - declared).describedAs(
                    "Sicherheitsanforderungen ohne Eintrag unter components.securitySchemes",
                ).isEmpty()
                expectThat(declared).contains(LINK_AUTHENTICATION)
            }
    }

    @Test
    fun shouldRequireLinkOnMeEndpointsOnly() = testApp {
        httpClient.get("/openapi.json")
            .apply {
                expectThat(status).isEqualTo(HttpStatusCode.OK)
                val paths = body<JsonObject>().getValue("paths").jsonObject
                val operations = paths.flatMap { (path, pathItem) ->
                    pathItem.jsonObject.filterKeys { it in httpMethods }.map { (method, operation) ->
                        Triple(path, method, securityRequirementNames(operation))
                    }
                }
                val meOperations = operations.filter { (path, _, _) ->
                    path.startsWith("/api/v1/me/") ||
                        path == "/api/v1/me"
                }
                expectThat(meOperations).isNotEmpty()
                expectThat(
                    meOperations.filterNot { (_, _, names) ->
                        names == setOf(LINK_AUTHENTICATION)
                    }.map { "${it.second} ${it.first}" },
                )
                    .describedAs("/me-Endpunkte ohne genau die Anforderung link").isEmpty()
                expectThat(
                    operations.filterNot {
                        it in meOperations
                    }.filter { (_, _, names) -> LINK_AUTHENTICATION in names }.map { "${it.second} ${it.first}" },
                )
                    .describedAs("Endpunkte außerhalb von /me mit der Anforderung link").isEmpty()
            }
    }

    private val httpMethods = setOf("get", "put", "post", "delete", "patch", "head", "options", "trace")

    private fun securityRequirementNames(element: JsonElement?): Set<String> = when (element) {
        is JsonObject -> element.flatMap { (key, value) ->
            if (key == "security") {
                (value as? JsonArray).orEmpty().flatMap { it.jsonObject.keys }
            } else {
                securityRequirementNames(value)
            }
        }.toSet()

        is JsonArray -> element.flatMap { securityRequirementNames(it) }.toSet()

        else -> emptySet()
    }

    private fun nullableEnumsWithoutNull(element: JsonElement, path: String): List<String> = when (element) {
        is JsonObject -> {
            val types = element["type"] as? JsonArray
            val values = element["enum"] as? JsonArray
            val isNullableEnumWithoutNull = types?.contains(JsonPrimitive("null")) == true &&
                values != null && JsonNull !in values
            listOfNotNull(path.takeIf { isNullableEnumWithoutNull }) +
                element.flatMap { (key, value) -> nullableEnumsWithoutNull(value, "$path.$key") }
        }

        is JsonArray -> element.flatMapIndexed { index, value -> nullableEnumsWithoutNull(value, "$path[$index]") }

        else -> emptyList()
    }
}
