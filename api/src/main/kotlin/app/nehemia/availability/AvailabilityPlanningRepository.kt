package app.nehemia.availability

import app.nehemia.event.EventAssignmentModel
import app.nehemia.event.EventAssignmentRepository
import app.nehemia.event.EventModel
import app.nehemia.event.EventRepository
import app.nehemia.ministry.MinistryTable
import app.nehemia.ministry.RoleTable
import app.nehemia.person.PersonPauseModel
import app.nehemia.person.PersonRoleMinistryModel
import app.nehemia.person.PersonRoleModel
import app.nehemia.person.PersonRoleTable
import app.nehemia.person.PersonTable
import org.jetbrains.exposed.v1.core.ResultRow
import org.jetbrains.exposed.v1.core.and
import org.jetbrains.exposed.v1.core.eq
import org.jetbrains.exposed.v1.core.inList
import org.jetbrains.exposed.v1.jdbc.selectAll
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

@OptIn(ExperimentalUuidApi::class)
class AvailabilityPlanningRepository(
    private val availabilityRequestRepository: AvailabilityRequestRepository,
    private val eventRepository: EventRepository,
    private val eventAssignmentRepository: EventAssignmentRepository,
    private val reachabilityRepository: ReachabilityRepository,
) {
    private val warningCalculator = PlanningWarningCalculator()

    fun getPlanning(requestId: Uuid, requireAllowedToPlan: (ministryId: Uuid) -> Unit): AvailabilityPlanningModel =
        getPlanningWithReachability(requestId, requireAllowedToPlan).planning

    fun getPlanningWithReachability(
        requestId: Uuid,
        requireAllowedToPlan: (ministryId: Uuid) -> Unit,
    ): PlanningWithReachability = transaction {
        val request = availabilityRequestRepository.getById(requestId, requireAllowedToPlan)
        val ministryName = MinistryTable.selectAll().where {
            MinistryTable.id eq request.ministryId
        }.first()[MinistryTable.name]
        val ministryRoles = RoleTable.selectAll().where { RoleTable.ministryId eq request.ministryId }.toList()
        val ministryRoleIds = ministryRoles.map { it[RoleTable.id].value }
        val events = eventRepository.findByIds(request.eventIds)
        val assignments = findAssignments(request.eventIds, ministryRoleIds)
        val roleIdsByPerson = findRoleIdsByPerson(ministryRoleIds)
        val assignedPersonIds = assignments.map { it.personId }.toSet()
        val persons = findPersons(roleIdsByPerson.keys + assignedPersonIds)
        val reachabilities = reachabilityRepository.findByPersonIds(persons.map { it[PersonTable.id].value })
        val answers = findAnswers(request.eventIds, persons.map { it[PersonTable.id].value })
        val generalComments = findGeneralComments(requestId)
        val rolesById = ministryRoles.associate {
            it[RoleTable.id].value to PersonRoleModel(
                id = it[RoleTable.id].value,
                name = it[RoleTable.name],
                ministry = PersonRoleMinistryModel(request.ministryId, ministryName),
            )
        }

        val planning = AvailabilityPlanningModel(
            request = request,
            events = events,
            persons = persons.map { person ->
                val personId = person[PersonTable.id].value
                val personAnswers = answers[personId].orEmpty()
                PlanningPersonModel(
                    id = personId,
                    firstName = person[PersonTable.firstName],
                    lastName = person[PersonTable.lastName],
                    pause = person.toPause(),
                    roles = roleIdsByPerson[personId].orEmpty().mapNotNull { rolesById[it] }.sortedBy { it.name },
                    availabilities = request.eventIds.mapNotNull { personAnswers[it] },
                    generalComment = generalComments[personId],
                    assignmentCount = assignments.filter { it.personId == personId }.distinctBy { it.eventId }.size,
                    responseStatus = AvailabilityResponseStatus.of(
                        answeredEventCount = personAnswers.size,
                        eventCount = request.eventIds.size,
                    ),
                    channel = chooseChannel(reachabilities.getValue(personId), pushAllowed = true).channel,
                )
            },
            assignments = assignments,
            previousEvent = findPreviousEvent(events, ministryRoleIds),
            warnings = warningCalculator.calculate(
                eventIds = request.eventIds,
                mandatoryRoleIds = ministryRoles.filter { it[RoleTable.mandatory] }.map { it[RoleTable.id].value },
                assignments = assignments,
                answersByPersonAndEvent = answers.mapValues { (_, byEvent) ->
                    byEvent.mapValues { it.value.answer }
                },
                roleIdsByPerson = roleIdsByPerson,
            ),
        )
        PlanningWithReachability(planning, reachabilities)
    }

    private fun ResultRow.toPause(): PersonPauseModel? =
        PersonPauseModel.of(this[PersonTable.isPaused], this[PersonTable.pausedUntil])

    private fun findAssignments(eventIds: List<Uuid>, ministryRoleIds: List<Uuid>): List<EventAssignmentModel> {
        val ministryRoleIdSet = ministryRoleIds.toSet()
        return eventAssignmentRepository.findByEventIds(eventIds).filter { it.roleId in ministryRoleIdSet }
    }

    private fun findRoleIdsByPerson(ministryRoleIds: List<Uuid>): Map<Uuid, Set<Uuid>> = PersonRoleTable.selectAll()
        .where { PersonRoleTable.roleId inList ministryRoleIds }
        .groupBy({ it[PersonRoleTable.personId].value }, { it[PersonRoleTable.roleId].value })
        .mapValues { it.value.toSet() }

    private fun findPersons(candidateIds: Set<Uuid>): List<ResultRow> = PersonTable.selectAll()
        .where { PersonTable.id inList candidateIds }
        .sortedWith(compareBy({ it[PersonTable.lastName] }, { it[PersonTable.firstName] }))

    private fun findAnswers(
        eventIds: List<Uuid>,
        personIds: List<Uuid>,
    ): Map<Uuid, Map<Uuid, PlanningAvailabilityModel>> = AvailabilityTable.selectAll()
        .where { (AvailabilityTable.eventId inList eventIds) and (AvailabilityTable.personId inList personIds) }
        .groupBy { it[AvailabilityTable.personId].value }
        .mapValues { (_, rows) ->
            rows.associate {
                it[AvailabilityTable.eventId].value to PlanningAvailabilityModel(
                    eventId = it[AvailabilityTable.eventId].value,
                    answer = it[AvailabilityTable.answer],
                    comment = it[AvailabilityTable.comment],
                )
            }
        }

    private fun findGeneralComments(requestId: Uuid): Map<Uuid, String> = AvailabilityRequestCommentTable.selectAll()
        .where { AvailabilityRequestCommentTable.requestId eq requestId }
        .associate { it[AvailabilityRequestCommentTable.personId].value to it[AvailabilityRequestCommentTable.comment] }

    private fun findPreviousEvent(events: List<EventModel>, ministryRoleIds: List<Uuid>): PlanningPreviousEventModel? {
        val firstStart = events.minOfOrNull { it.startTime } ?: return null
        return eventRepository.findLatestStartingBefore(firstStart)
            ?.let { PlanningPreviousEventModel(it, findAssignments(listOf(it.id), ministryRoleIds)) }
    }
}
