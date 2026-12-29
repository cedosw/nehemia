@file:OptIn(ExperimentalUuidApi::class)

package app.nehemia.user

import app.nehemia.core.ProblemCode
import app.nehemia.core.ProblemException
import kotlinx.serialization.json.JsonObject
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

/** [representation] ist das vollständige Konto, weil Keycloak beim Ändern fehlende Angaben leeren kann. */
class KeycloakAccount(val id: Uuid, val email: String, val isEnabled: Boolean, val representation: JsonObject) {
    // Nehemia deaktiviert nie selbst, das war also jemand bewusst in der Admin-Konsole.
    fun requireEnabled() {
        if (!isEnabled) {
            throw ProblemException(ProblemCode.KONTOZUGANG_DEAKTIVIERT, "The account is disabled.")
        }
    }
}
