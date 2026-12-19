package de.fegsb.core

import io.ktor.http.*

enum class ProblemCode(val status: HttpStatusCode) {
    NICHT_GEFUNDEN(HttpStatusCode.NotFound),
    UNGUELTIGE_ANFRAGE(HttpStatusCode.BadRequest),
    KONFLIKT(HttpStatusCode.Conflict),
    INTERNER_FEHLER(HttpStatusCode.InternalServerError),
}
