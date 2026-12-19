package de.fegsb.availability

import de.fegsb.event.EventAssignmentModel
import de.fegsb.event.EventModel
import kotlinx.serialization.Serializable

@Serializable
data class PlanningPreviousEventModel(val event: EventModel, val assignments: List<EventAssignmentModel>)
