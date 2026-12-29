package app.nehemia.availability

import app.nehemia.event.EventAssignmentModel
import app.nehemia.event.EventModel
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
