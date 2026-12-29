@file:OptIn(ExperimentalUuidApi::class)

package app.nehemia.user

import kotlinx.datetime.LocalDateTime
import kotlinx.serialization.Serializable
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

@Serializable
data class UserModel(
    val id: Uuid,
    val keycloakId: Uuid?,
    val personId: Uuid,
    val email: String,
    val status: UserStatus,
    val createdAt: LocalDateTime,
    val updatedAt: LocalDateTime,
)
