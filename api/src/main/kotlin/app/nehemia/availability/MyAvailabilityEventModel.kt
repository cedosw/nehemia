@file:OptIn(ExperimentalUuidApi::class)

package app.nehemia.availability

import kotlinx.datetime.LocalDateTime
import kotlinx.serialization.Serializable
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

@Serializable
data class MyAvailabilityEventModel(
    val eventId: Uuid,
    val name: String?,
    val type: String,
    val startTime: LocalDateTime,
    val endTime: LocalDateTime,
    val description: String?,
    val answer: AvailabilityAnswer?,
    val comment: String?,
)
