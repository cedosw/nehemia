@file:OptIn(ExperimentalUuidApi::class)

package app.nehemia.core

import app.nehemia.testApp
import app.nehemia.testclasses.BaseTest
import io.ktor.client.call.*
import io.ktor.client.request.*
import io.ktor.client.statement.*
import io.ktor.http.*
import io.ktor.server.routing.*
import io.ktor.server.testing.*
import org.junit.Test
import strikt.api.expectThat
import strikt.assertions.contains
import strikt.assertions.isEqualTo
import kotlin.uuid.ExperimentalUuidApi

class ProblemDetailsIntegrationTest : BaseTest() {

    @Test
    fun shouldRespondInvalidRequestProblemForMalformedBody() = testApp {
        httpClient.post("persons") {
            contentType(ContentType.Application.Json)
            setBody("{\"firstName\": ")
        }.apply {
            expectThat(status).isEqualTo(HttpStatusCode.BadRequest)
            expectThat(contentType()?.withoutParameters()).isEqualTo(ContentType.Application.ProblemJson)
            expectThat(body<ProblemDetailsModel>().code).isEqualTo(ProblemCode.UNGUELTIGE_ANFRAGE)
        }
    }

    @Test
    fun shouldRespondInvalidRequestProblemForMalformedId() = testApp {
        httpClient.get("persons/not-a-uuid")
            .apply {
                expectThat(status).isEqualTo(HttpStatusCode.BadRequest)
                expectThat(contentType()?.withoutParameters()).isEqualTo(ContentType.Application.ProblemJson)
                expectThat(body<ProblemDetailsModel>().code).isEqualTo(ProblemCode.UNGUELTIGE_ANFRAGE)
            }
    }

    @Test
    fun shouldRespondNotFoundProblemForUnknownRoute() = testApp {
        httpClient.get("does-not-exist")
            .apply {
                expectThat(status).isEqualTo(HttpStatusCode.NotFound)
                expectThat(contentType()?.withoutParameters()).isEqualTo(ContentType.Application.ProblemJson)
                expectThat(body<ProblemDetailsModel>().code).isEqualTo(ProblemCode.NICHT_GEFUNDEN)
            }
    }

    @Test
    fun shouldRespondMethodNotAllowedProblemForWrongMethodOnKnownPath() = testApp {
        httpClient.patch("persons")
            .apply {
                expectThat(status).isEqualTo(HttpStatusCode.MethodNotAllowed)
                expectThat(contentType()?.withoutParameters()).isEqualTo(ContentType.Application.ProblemJson)
                expectThat(body<ProblemDetailsModel>()) {
                    get { code }.isEqualTo(ProblemCode.METHODE_NICHT_ERLAUBT)
                    get { status }.isEqualTo(405)
                }
            }
    }

    @Test
    fun shouldRespondUnsupportedMediaTypeProblemForWrongContentType() = testApp {
        httpClient.post("persons") {
            contentType(ContentType.Text.Plain)
            setBody("kein json")
        }.apply {
            expectThat(status).isEqualTo(HttpStatusCode.UnsupportedMediaType)
            expectThat(contentType()?.withoutParameters()).isEqualTo(ContentType.Application.ProblemJson)
            expectThat(body<ProblemDetailsModel>()) {
                get { code }.isEqualTo(ProblemCode.MEDIENTYP_NICHT_UNTERSTUETZT)
                get { status }.isEqualTo(415)
            }
        }
    }

    @Test
    fun shouldRespondInternalErrorProblemWithoutExceptionText() = testApp {
        val secretExceptionText = "geheimer-exception-text"
        routing { get("/boom") { error(secretExceptionText) } }

        httpClient.get("/boom")
            .apply {
                expectThat(status).isEqualTo(HttpStatusCode.InternalServerError)
                expectThat(contentType()?.withoutParameters()).isEqualTo(ContentType.Application.ProblemJson)
                expectThat(bodyAsText()).not().contains(secretExceptionText)
                expectThat(body<ProblemDetailsModel>()) {
                    get { code }.isEqualTo(ProblemCode.INTERNER_FEHLER)
                    get { status }.isEqualTo(500)
                }
            }
    }
}
