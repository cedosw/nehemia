package de.fegsb.event

import kotlinx.serialization.Serializable

@Serializable
data class EventAssignmentUpdateRequest(val status: EventAssignmentStatus)
