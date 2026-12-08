package de.fegsb.event

import kotlinx.serialization.Serializable
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

@OptIn(ExperimentalUuidApi::class)
@Serializable
data class EventAssignmentCreateRequest(
    val userId: Uuid,
    val roleId: Uuid,
    val status: EventAssignmentStatus = EventAssignmentStatus.UNCONFIRMED,
)

@Serializable
data class EventAssignmentUpdateRequest(
    val status: EventAssignmentStatus,
)
