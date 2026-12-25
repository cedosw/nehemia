@file:OptIn(ExperimentalUuidApi::class)

package de.fegsb.user

import kotlinx.serialization.json.JsonObject
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

/** [representation] ist das vollständige Konto, weil Keycloak beim Ändern fehlende Angaben leeren kann. */
class KeycloakAccount(val id: Uuid, val email: String, val representation: JsonObject)
