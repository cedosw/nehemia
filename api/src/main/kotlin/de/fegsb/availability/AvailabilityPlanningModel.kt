package de.fegsb.availability

import de.fegsb.event.EventAssignmentModel
import de.fegsb.event.EventModel
import kotlinx.serialization.Serializable

@Serializable
data class AvailabilityPlanningModel(
    val request: AvailabilityRequestModel,
    val events: List<EventModel>,
    val persons: List<PlanningPersonModel>,
    val assignments: List<EventAssignmentModel>,
    val previousEvent: PlanningPreviousEventModel?,
    val warnings: List<PlanningWarningModel>,
)
