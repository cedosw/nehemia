package de.fegsb.core

import io.ktor.http.*
import io.ktor.server.application.*
import io.ktor.server.plugins.statuspages.*
import io.ktor.server.response.*

fun Application.configureExceptionHandling() {
    install(StatusPages) {
        exception<EntityNotFoundException> { call, cause ->
            call.respond(HttpStatusCode.NotFound, cause.message.orEmpty())
        }
        exception<InvalidRequestException> { call, cause ->
            call.respond(HttpStatusCode.BadRequest, cause.message.orEmpty())
        }
    }
}
