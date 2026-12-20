package de.fegsb.availability

import de.fegsb.area.AreaTable
import de.fegsb.area.RoleTable
import de.fegsb.event.EventAssignmentModel
import de.fegsb.event.EventAssignmentRepository
import de.fegsb.event.EventModel
import de.fegsb.event.EventRepository
import de.fegsb.person.PersonRoleAreaModel
import de.fegsb.person.PersonRoleModel
import de.fegsb.person.PersonRoleTable
import de.fegsb.person.PersonStatus
import de.fegsb.person.PersonTable
import de.fegsb.user.PersonalLinkRepository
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
    private val personalLinkRepository: PersonalLinkRepository,
) {
    private val warningCalculator = PlanningWarningCalculator()

    fun getPlanning(requestId: Uuid, requireAllowedToPlan: (areaId: Uuid) -> Unit): AvailabilityPlanningModel =
        transaction {
            val request = availabilityRequestRepository.getById(requestId, requireAllowedToPlan)
            val areaName = AreaTable.selectAll().where { AreaTable.id eq request.areaId }.first()[AreaTable.name]
            val areaRoles = RoleTable.selectAll().where { RoleTable.areaId eq request.areaId }.toList()
            val areaRoleIds = areaRoles.map { it[RoleTable.id].value }
            val events = eventRepository.findByIds(request.eventIds)
            val assignments = findAssignments(request.eventIds, areaRoleIds)
            val roleIdsByPerson = findRoleIdsByPerson(areaRoleIds)
            val assignedPersonIds = assignments.map { it.personId }.toSet()
            val persons = findPersons(roleIdsByPerson.keys + assignedPersonIds, assignedPersonIds)
            val answers = findAnswers(request.eventIds, persons.map { it[PersonTable.id].value })
            val generalComments = findGeneralComments(requestId)
            val rolesById = areaRoles.associate {
                it[RoleTable.id].value to PersonRoleModel(
                    id = it[RoleTable.id].value,
                    name = it[RoleTable.name],
                    area = PersonRoleAreaModel(request.areaId, areaName),
                )
            }

            AvailabilityPlanningModel(
                request = request,
                events = events,
                persons = persons.map { person ->
                    val personId = person[PersonTable.id].value
                    val personAnswers = answers[personId].orEmpty()
                    PlanningPersonModel(
                        id = personId,
                        firstName = person[PersonTable.firstName],
                        lastName = person[PersonTable.lastName],
                        roles = roleIdsByPerson[personId].orEmpty().mapNotNull { rolesById[it] }.sortedBy { it.name },
                        availabilities = request.eventIds.mapNotNull { personAnswers[it] },
                        generalComment = generalComments[personId],
                        assignmentCount = assignments.filter { it.personId == personId }.distinctBy { it.eventId }.size,
                        responseStatus = AvailabilityResponseStatus.of(
                            answeredEventCount = personAnswers.size,
                            eventCount = request.eventIds.size,
                        ),
                        channel = NotificationChannel.of(
                            emailAddress = person[PersonTable.emailAddresses].firstOrNull { it.isNotBlank() },
                            personalLinkUrl = personalLinkRepository.findValidForPerson(personId)?.url,
                        ),
                    )
                },
                assignments = assignments,
                previousEvent = findPreviousEvent(events, areaRoleIds),
                warnings = warningCalculator.calculate(
                    eventIds = request.eventIds,
                    mandatoryRoleIds = areaRoles.filter { it[RoleTable.mandatory] }.map { it[RoleTable.id].value },
                    assignments = assignments,
                    answersByPersonAndEvent = answers.mapValues { (_, byEvent) ->
                        byEvent.mapValues { it.value.answer }
                    },
                    roleIdsByPerson = roleIdsByPerson,
                ),
            )
        }

    private fun findAssignments(eventIds: List<Uuid>, areaRoleIds: List<Uuid>): List<EventAssignmentModel> {
        val areaRoleIdSet = areaRoleIds.toSet()
        return eventAssignmentRepository.findByEventIds(eventIds).filter { it.roleId in areaRoleIdSet }
    }

    private fun findRoleIdsByPerson(areaRoleIds: List<Uuid>): Map<Uuid, Set<Uuid>> = PersonRoleTable.selectAll()
        .where { PersonRoleTable.roleId inList areaRoleIds }
        .groupBy({ it[PersonRoleTable.personId].value }, { it[PersonRoleTable.roleId].value })
        .mapValues { it.value.toSet() }

    private fun findPersons(candidateIds: Set<Uuid>, assignedPersonIds: Set<Uuid>): List<ResultRow> =
        PersonTable.selectAll()
            .where { PersonTable.id inList candidateIds }
            .filter { it[PersonTable.status] == PersonStatus.ACTIVE || it[PersonTable.id].value in assignedPersonIds }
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

    private fun findPreviousEvent(events: List<EventModel>, areaRoleIds: List<Uuid>): PlanningPreviousEventModel? {
        val firstStart = events.minOfOrNull { it.startTime } ?: return null
        return eventRepository.findLatestStartingBefore(firstStart)
            ?.let { PlanningPreviousEventModel(it, findAssignments(listOf(it.id), areaRoleIds)) }
    }
}
