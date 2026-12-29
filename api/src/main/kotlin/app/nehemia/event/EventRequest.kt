package app.nehemia.event

import kotlinx.datetime.LocalDateTime
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.JsonElement

@Serializable
data class EventRequest(
    val name: String?,
    val type: String,
    val startTime: LocalDateTime,
    val endTime: LocalDateTime,
    val location: String? = null,
    val description: String? = null,
    val sequence: Map<String, JsonElement>? = null,
)
