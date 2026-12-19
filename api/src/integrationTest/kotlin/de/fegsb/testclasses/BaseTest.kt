package de.fegsb.testclasses

import de.fegsb.core.jsonModule
import io.ktor.client.*
import io.ktor.client.plugins.*
import io.ktor.client.plugins.contentnegotiation.*
import io.ktor.client.plugins.resources.*
import io.ktor.client.request.*
import io.ktor.http.*
import io.ktor.http.ContentType.*
import io.ktor.serialization.kotlinx.json.*
import io.ktor.server.testing.*
import net.datafaker.Faker

abstract class BaseTest {

    companion object {
        const val BEARER_TEST_TOKEN = "ultimate-test-token"
    }

    val faker get(): Faker = Faker()

    val ApplicationTestBuilder.httpClient
        get(): HttpClient = createClient {
            install(Resources)
            install(ContentNegotiation) {
                json(jsonModule)
                json(jsonModule, Application.ProblemJson)
            }

            defaultRequest {
                url("/api/v1/")
                contentType(Application.Json)
                bearerAuth(BEARER_TEST_TOKEN)
            }
        }
}
