@file:OptIn(ExperimentalUuidApi::class)

package app.nehemia.availability

import kotlinx.datetime.LocalDateTime
import kotlinx.serialization.Serializable
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

@Serializable
data class MyAvailabilityRequestSummaryModel(
    val id: Uuid,
    val title: String,
    val ministryName: String,
    val deadline: LocalDateTime,
    val plannerName: String?,
    val eventCount: Int,
    val answeredEventCount: Int,
)
