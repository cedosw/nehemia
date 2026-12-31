package app.nehemia.testclasses

import app.nehemia.core.jsonModule
import app.nehemia.event.EventTypeModel
import app.nehemia.event.EventTypes
import io.ktor.client.*
import io.ktor.client.call.*
import io.ktor.client.plugins.*
import io.ktor.client.plugins.contentnegotiation.*
import io.ktor.client.plugins.resources.*
import io.ktor.client.plugins.resources.get
import io.ktor.client.request.*
import io.ktor.http.*
import io.ktor.http.ContentType.*
import io.ktor.serialization.kotlinx.json.*
import io.ktor.server.testing.*
import net.datafaker.Faker
import kotlin.uuid.Uuid

abstract class BaseTest {

    val faker get(): Faker = Faker()

    val ApplicationTestBuilder.httpClient
        get(): HttpClient = httpClientWithToken(TestTokens.adminToken())

    suspend fun ApplicationTestBuilder.defaultEventTypeId(): Uuid =
        httpClient.get(EventTypes()).body<List<EventTypeModel>>().single { it.isDefault }.id

    fun ApplicationTestBuilder.httpClientWithToken(token: String?): HttpClient = createClient {
        install(Resources)
        install(ContentNegotiation) {
            json(jsonModule)
            json(jsonModule, Application.ProblemJson)
        }

        defaultRequest {
            url("/api/v1/")
            contentType(Application.Json)
            token?.let { bearerAuth(it) }
        }
    }
}
