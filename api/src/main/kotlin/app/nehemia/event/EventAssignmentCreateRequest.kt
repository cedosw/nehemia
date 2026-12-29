package app.nehemia.event

import kotlinx.serialization.Serializable
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

@OptIn(ExperimentalUuidApi::class)
@Serializable
data class EventAssignmentCreateRequest(val personId: Uuid, val roleId: Uuid)
