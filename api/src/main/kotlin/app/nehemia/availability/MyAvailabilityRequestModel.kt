@file:OptIn(ExperimentalUuidApi::class)

package app.nehemia.availability

import kotlinx.datetime.LocalDateTime
import kotlinx.serialization.Serializable
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

@Serializable
data class MyAvailabilityRequestModel(
    val id: Uuid,
    val title: String,
    val ministryName: String,
    val deadline: LocalDateTime,
    val plannerName: String?,
    val generalComment: String?,
    val events: List<MyAvailabilityEventModel>,
)
