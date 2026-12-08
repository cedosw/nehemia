package de.fegsb.core

import de.fegsb.testApp
import de.fegsb.testclasses.BaseTest
import io.ktor.client.call.*
import io.ktor.client.request.*
import io.ktor.http.*
import kotlinx.serialization.json.JsonElement
import org.junit.Test
import strikt.api.expectThat
import strikt.assertions.isEqualTo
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
}
