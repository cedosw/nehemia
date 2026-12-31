package app.nehemia.event

import kotlinx.serialization.Serializable
import kotlin.uuid.Uuid

@Serializable
data class EventTypeSummaryModel(val id: Uuid, val name: String, val color: EventTypeColor)
