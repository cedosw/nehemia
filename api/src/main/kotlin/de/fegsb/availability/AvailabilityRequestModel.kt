@file:OptIn(ExperimentalUuidApi::class)

package de.fegsb.availability

import kotlinx.datetime.LocalDateTime
import kotlinx.serialization.Serializable
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

@Serializable
data class AvailabilityRequestModel(
    val id: Uuid,
    val areaId: Uuid,
    val title: String,
    val deadline: LocalDateTime,
    val createdByUserId: Uuid?,
    val createdAt: LocalDateTime,
    val closedAt: LocalDateTime?,
    val eventIds: List<Uuid>,
)
