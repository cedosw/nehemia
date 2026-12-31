package app.nehemia.event

import kotlinx.serialization.Serializable
import kotlin.uuid.Uuid

@Serializable
data class EventTypeModel(
    val id: Uuid,
    val name: String,
    val color: EventTypeColor,
    val isDefault: Boolean,
    val isArchived: Boolean,
    val eventCount: Int,
)
