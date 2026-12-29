package app.nehemia.availability

import app.nehemia.event.EventAssignmentModel
import app.nehemia.event.EventModel
import kotlinx.serialization.Serializable

@Serializable
data class PlanningPreviousEventModel(val event: EventModel, val assignments: List<EventAssignmentModel>)
