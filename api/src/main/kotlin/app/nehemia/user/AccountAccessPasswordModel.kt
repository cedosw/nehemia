package app.nehemia.user

import kotlinx.serialization.Serializable

/** Bewusst keine data class: `toString()` darf das Passwort nicht in ein Log tragen. */
@Serializable
class AccountAccessPasswordModel(val signInEmail: String, val temporaryPassword: String)
