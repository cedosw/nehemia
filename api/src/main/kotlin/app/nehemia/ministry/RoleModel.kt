package app.nehemia.ministry

import kotlinx.datetime.LocalDateTime
import kotlinx.serialization.Serializable
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

@OptIn(ExperimentalUuidApi::class)
@Serializable
data class RoleModel(
    val id: Uuid,
    val ministryId: Uuid,
    val name: String,
    val mandatory: Boolean,
    val createdAt: LocalDateTime,
    val updatedAt: LocalDateTime,
)
