@file:OptIn(ExperimentalUuidApi::class)

package de.fegsb.user

import kotlinx.serialization.Serializable
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

@Serializable
data class UserRequest(
    val personId: Uuid,
    val email: String,
    val status: UserStatus,
)
