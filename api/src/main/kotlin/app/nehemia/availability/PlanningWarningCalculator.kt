@file:OptIn(ExperimentalUuidApi::class)

package app.nehemia.availability

import app.nehemia.event.EventAssignmentModel
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

class PlanningWarningCalculator {
    fun calculate(
        eventIds: List<Uuid>,
        mandatoryRoleIds: List<Uuid>,
        assignments: List<EventAssignmentModel>,
        answersByPersonAndEvent: Map<Uuid, Map<Uuid, AvailabilityAnswer>>,
        roleIdsByPerson: Map<Uuid, Set<Uuid>>,
    ): List<PlanningWarningModel> = eventIds.flatMap { eventId ->
        val eventAssignments = assignments.filter { it.eventId == eventId }
        unfilledMandatoryRoles(eventId, mandatoryRoleIds, eventAssignments) +
            eventAssignments.flatMap { assignment ->
                listOfNotNull(
                    assignment.takeIf { answersByPersonAndEvent[it.personId]?.get(eventId) == AvailabilityAnswer.NO }
                        ?.toWarning(PlanningWarningType.ASSIGNED_DESPITE_UNAVAILABLE),
                    assignment.takeIf { it.roleId !in roleIdsByPerson[it.personId].orEmpty() }
                        ?.toWarning(PlanningWarningType.ASSIGNED_WITHOUT_MATCHING_ROLE),
                )
            }
    }

    private fun unfilledMandatoryRoles(
        eventId: Uuid,
        mandatoryRoleIds: List<Uuid>,
        eventAssignments: List<EventAssignmentModel>,
    ): List<PlanningWarningModel> {
        val filledRoleIds = eventAssignments.map { it.roleId }.toSet()
        return mandatoryRoleIds.filter { it !in filledRoleIds }.map {
            PlanningWarningModel(PlanningWarningType.MANDATORY_ROLE_UNFILLED, eventId = eventId, roleId = it)
        }
    }

    private fun EventAssignmentModel.toWarning(type: PlanningWarningType) =
        PlanningWarningModel(type, eventId = eventId, roleId = roleId, personId = personId)
}
