@file:OptIn(ExperimentalUuidApi::class)

package app.nehemia.user

import kotlinx.datetime.LocalDateTime
import kotlinx.serialization.Serializable
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

@Serializable
data class BoundDeviceModel(
    val id: Uuid,
    val name: String,
    val createdAt: LocalDateTime,
    val lastSeenAt: LocalDateTime,
    val isPushAllowed: Boolean,
)
