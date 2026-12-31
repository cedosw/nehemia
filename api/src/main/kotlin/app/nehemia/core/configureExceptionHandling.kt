package app.nehemia.core

import io.ktor.http.*
import io.ktor.server.application.*
import io.ktor.server.plugins.*
import io.ktor.server.plugins.statuspages.*
import io.ktor.server.response.*
import kotlinx.serialization.encodeToString

fun Application.configureExceptionHandling() {
    install(StatusPages) {
        exception<ProblemException> { call, cause ->
            call.respondProblem(cause.code, cause.message.orEmpty())
        }
        exception<BadRequestException> { call, _ ->
            call.respondProblem(ProblemCode.UNGUELTIGE_ANFRAGE, "The request could not be read.")
        }
        exception<UnsupportedMediaTypeException> { call, _ ->
            call.respondProblem(ProblemCode.MEDIENTYP_NICHT_UNTERSTUETZT, "The content type is not supported.")
        }
        exception<ContentTransformationException> { call, _ ->
            call.respondProblem(ProblemCode.UNGUELTIGE_ANFRAGE, "The request body could not be read.")
        }
        exception<Throwable> { call, cause ->
            call.application.log.error(
                "Unexpected error on ${call.request.local.method.value} ${call.request.local.uri.withoutSecrets()}",
                cause,
            )
            call.respondProblem(ProblemCode.INTERNER_FEHLER, "An unexpected error occurred.")
        }
        status(HttpStatusCode.Unauthorized) { call, _ ->
            call.respondProblem(ProblemCode.NICHT_ANGEMELDET, "A valid bearer token is required.")
        }
        status(HttpStatusCode.NotFound) { call, _ ->
            call.respondProblem(ProblemCode.NICHT_GEFUNDEN, "Resource not found.")
        }
        status(HttpStatusCode.UnsupportedMediaType) { call, _ ->
            call.respondProblem(ProblemCode.MEDIENTYP_NICHT_UNTERSTUETZT, "The content type is not supported.")
        }
        status(HttpStatusCode.MethodNotAllowed) { call, _ ->
            call.respondProblem(ProblemCode.METHODE_NICHT_ERLAUBT, "The method is not allowed for this resource.")
        }
    }
}

private suspend fun ApplicationCall.respondProblem(code: ProblemCode, detail: String) {
    val problem = ProblemDetailsModel(
        type = "about:blank",
        title = code.status.description,
        status = code.status.value,
        detail = detail,
        code = code,
    )
    respondText(jsonModule.encodeToString(problem), ContentType.Application.ProblemJson, code.status)
}
