package app.nehemia.event

import kotlinx.datetime.LocalDateTime
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.JsonElement
import kotlin.uuid.Uuid

@Serializable
data class EventRequest(
    val name: String?,
    val typeId: Uuid,
    val startTime: LocalDateTime,
    val endTime: LocalDateTime,
    val location: String? = null,
    val description: String? = null,
    val sequence: Map<String, JsonElement>? = null,
)
