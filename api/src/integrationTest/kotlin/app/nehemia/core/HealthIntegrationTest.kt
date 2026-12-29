package app.nehemia.core

import app.nehemia.TEST_APPLICATION_VERSION
import app.nehemia.testApp
import app.nehemia.testclasses.BaseTest
import app.nehemia.testclasses.SingletonTestContainers
import io.ktor.client.call.*
import io.ktor.client.request.*
import io.ktor.client.statement.*
import io.ktor.http.*
import strikt.api.expectThat
import strikt.assertions.contains
import strikt.assertions.isEqualTo
import kotlin.test.Test

class HealthIntegrationTest : BaseTest() {

    @Test
    fun `health antwortet ohne Anmeldung mit 200 und der Version`() = testApp {
        val response = httpClientWithToken(null).get("/health")

        expectThat(response.status).isEqualTo(HttpStatusCode.OK)
        expectThat(response.body<HealthModel>().version).isEqualTo(TEST_APPLICATION_VERSION)
    }

    @Test
    fun `health antwortet mit 503 wenn die Datenbank nicht erreichbar ist`() {
        SingletonTestContainers.newPostgresContainer().use { database ->
            database.start()
            testApp(database = database) {
                val client = httpClientWithToken(null)
                expectThat(client.get("/health").status).isEqualTo(HttpStatusCode.OK)

                database.stop()
                val response = client.get("/health")

                expectThat(response.status).isEqualTo(HttpStatusCode.ServiceUnavailable)
                expectThat(response.body<HealthModel>().version).isEqualTo(TEST_APPLICATION_VERSION)
            }
        }
    }

    @Test
    fun `health steht nicht in der OpenAPI-Spec`() = testApp {
        val spec = httpClient.get("/openapi.json")

        expectThat(spec.status).isEqualTo(HttpStatusCode.OK)
        expectThat(spec.bodyAsText()).contains("/api/v1/persons").not().contains("/health")
    }
}
