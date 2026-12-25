package de.fegsb.core

import io.ktor.http.*

enum class ProblemCode(val status: HttpStatusCode) {
    NICHT_GEFUNDEN(HttpStatusCode.NotFound),
    UNGUELTIGE_ANFRAGE(HttpStatusCode.BadRequest),
    ZEITRAUM_ZU_LANG(HttpStatusCode.BadRequest),
    NICHT_ANGEMELDET(HttpStatusCode.Unauthorized),
    LINK_UNGUELTIG(HttpStatusCode.Unauthorized),
    GERAET_UNGUELTIG(HttpStatusCode.Unauthorized),
    KEINE_BERECHTIGUNG(HttpStatusCode.Forbidden),
    NUTZER_GESPERRT(HttpStatusCode.Forbidden),
    METHODE_NICHT_ERLAUBT(HttpStatusCode.MethodNotAllowed),
    MEDIENTYP_NICHT_UNTERSTUETZT(HttpStatusCode.UnsupportedMediaType),
    KONFLIKT(HttpStatusCode.Conflict),
    BEREICH_HAT_ROLLEN(HttpStatusCode.Conflict),
    BEREICH_EXISTIERT_BEREITS(HttpStatusCode.Conflict),
    ROLLE_IN_VERWENDUNG(HttpStatusCode.Conflict),
    ROLLE_EXISTIERT_BEREITS(HttpStatusCode.Conflict),
    DIENSTEINTEILUNG_EXISTIERT_BEREITS(HttpStatusCode.Conflict),
    ABFRAGE_ABGESCHLOSSEN(HttpStatusCode.Conflict),
    EMAIL_ADRESSE_FEHLT(HttpStatusCode.Conflict),
    EMAIL_ADRESSE_VERGEBEN(HttpStatusCode.Conflict),
    EIGENE_VERWALTUNG_NICHT_ENTZIEHBAR(HttpStatusCode.Conflict),
    INTERNER_FEHLER(HttpStatusCode.InternalServerError),
}
