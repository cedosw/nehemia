@file:OptIn(ExperimentalUuidApi::class)

package app.nehemia.core

import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

data class TokenIdentity(
    val accountId: Uuid,
    val email: String,
    val isEmailVerified: Boolean,
    val givenName: String?,
    val familyName: String?,
)
