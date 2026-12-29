package app.nehemia.event

import kotlinx.serialization.Serializable
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

@OptIn(ExperimentalUuidApi::class)
@Serializable
data class EventAssignmentModel(val eventId: Uuid, val personId: Uuid, val roleId: Uuid)
