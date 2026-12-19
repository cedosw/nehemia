package de.fegsb.core

import io.ktor.http.*

enum class ProblemCode(val status: HttpStatusCode) {
    NICHT_GEFUNDEN(HttpStatusCode.NotFound),
    UNGUELTIGE_ANFRAGE(HttpStatusCode.BadRequest),
    ZEITRAUM_ZU_LANG(HttpStatusCode.BadRequest),
    METHODE_NICHT_ERLAUBT(HttpStatusCode.MethodNotAllowed),
    MEDIENTYP_NICHT_UNTERSTUETZT(HttpStatusCode.UnsupportedMediaType),
    KONFLIKT(HttpStatusCode.Conflict),
    INTERNER_FEHLER(HttpStatusCode.InternalServerError),
}
