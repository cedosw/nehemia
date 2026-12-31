package app.nehemia.availability

import app.nehemia.core.EntityNotFoundException
import app.nehemia.core.ProblemCode
import app.nehemia.core.ProblemException
import app.nehemia.event.EventModel
import app.nehemia.event.EventRepository
import app.nehemia.event.EventTable
import app.nehemia.ministry.MinistryTable
import app.nehemia.ministry.RoleTable
import app.nehemia.person.PersonRoleTable
import app.nehemia.person.PersonTable
import app.nehemia.user.UserTable
import org.jetbrains.exposed.v1.core.ResultRow
import org.jetbrains.exposed.v1.core.and
import org.jetbrains.exposed.v1.core.dao.id.EntityID
import org.jetbrains.exposed.v1.core.eq
import org.jetbrains.exposed.v1.core.inList
import org.jetbrains.exposed.v1.core.isNull
import org.jetbrains.exposed.v1.core.vendors.ForUpdateOption
import org.jetbrains.exposed.v1.jdbc.andWhere
import org.jetbrains.exposed.v1.jdbc.deleteWhere
import org.jetbrains.exposed.v1.jdbc.selectAll
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import org.jetbrains.exposed.v1.jdbc.upsert
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

@OptIn(ExperimentalUuidApi::class)
class MyAvailabilityRepository(
    private val availabilityRequestEventRepository: AvailabilityRequestEventRepository,
    private val eventRepository: EventRepository,
) {
    fun findOpenRequests(personId: Uuid): List<MyAvailabilityRequestSummaryModel> = transaction {
        val requests = openRequestRows(personId).orderBy(AvailabilityRequestTable.deadline).toList()
        val eventIdsByRequest = availabilityRequestEventRepository.findEventIds(
            requests.map { it[AvailabilityRequestTable.id].value },
        )
        val answeredEventIds = findAnswers(personId, eventIdsByRequest.values.flatten().toSet()).keys
        val plannerNames = findPlannerNames(requests)
        val ministryNames = findMinistryNames(requests)
        requests.map { row ->
            val eventIds = eventIdsByRequest[row[AvailabilityRequestTable.id].value].orEmpty()
            MyAvailabilityRequestSummaryModel(
                id = row[AvailabilityRequestTable.id].value,
                title = row[AvailabilityRequestTable.title],
                ministryName = ministryNames.getValue(row[AvailabilityRequestTable.ministryId].value),
                deadline = row[AvailabilityRequestTable.deadline],
                plannerName = row[AvailabilityRequestTable.createdByUserId]?.value?.let { plannerNames[it] },
                eventCount = eventIds.size,
                answeredEventCount = eventIds.count { it in answeredEventIds },
            )
        }
    }

    fun getOpenRequest(personId: Uuid, requestId: Uuid): MyAvailabilityRequestModel = transaction {
        val row = openRequestRows(personId).andWhere { AvailabilityRequestTable.id eq requestId }.firstOrNull()
            ?: throw EntityNotFoundException("AvailabilityRequest", requestId)
        toRequestModel(personId, row)
    }

    fun answer(personId: Uuid, eventId: Uuid, request: MyAvailabilityRequest): MyAvailabilityEventModel = transaction {
        val event = eventRepository.findById(eventId) ?: throw EntityNotFoundException("Event", eventId)
        requireEventInOpenRequest(personId, eventId)
        AvailabilityTable.upsert {
            it[AvailabilityTable.personId] = EntityID(personId, PersonTable)
            it[AvailabilityTable.eventId] = EntityID(eventId, EventTable)
            it[answer] = request.answer
            it[comment] = request.comment.normalized()
        }
        event.toMyEvent(findAnswers(personId, setOf(eventId))[eventId])
    }

    fun comment(personId: Uuid, requestId: Uuid, request: MyGeneralCommentRequest): MyAvailabilityRequestModel =
        transaction {
            val row = AvailabilityRequestTable.selectAll()
                .where {
                    (AvailabilityRequestTable.id eq requestId) and
                        (AvailabilityRequestTable.ministryId inList findMinistryIds(personId))
                }
                .forUpdate(SHARED_LOCK_AGAINST_CLOSING)
                .firstOrNull() ?: throw EntityNotFoundException("AvailabilityRequest", requestId)
            if (row[AvailabilityRequestTable.closedAt] != null) throw requestClosed(requestId)
            val comment = request.comment.normalized()
            if (comment == null) {
                AvailabilityRequestCommentTable.deleteWhere {
                    (AvailabilityRequestCommentTable.requestId eq requestId) and
                        (AvailabilityRequestCommentTable.personId eq personId)
                }
            } else {
                AvailabilityRequestCommentTable.upsert {
                    it[AvailabilityRequestCommentTable.requestId] = EntityID(requestId, AvailabilityRequestTable)
                    it[AvailabilityRequestCommentTable.personId] = EntityID(personId, PersonTable)
                    it[AvailabilityRequestCommentTable.comment] = comment
                }
            }
            toRequestModel(personId, row)
        }

    private fun requireEventInOpenRequest(personId: Uuid, eventId: Uuid) {
        val lockedOpenRequestIds = openRequestRows(personId).forUpdate(SHARED_LOCK_AGAINST_CLOSING).map {
            it[AvailabilityRequestTable.id].value
        }
        val hasOpenRequest = AvailabilityRequestEventTable.selectAll()
            .where {
                (AvailabilityRequestEventTable.eventId eq eventId) and
                    (AvailabilityRequestEventTable.requestId inList lockedOpenRequestIds)
            }
            .any()
        if (!hasOpenRequest) {
            throw ProblemException(
                ProblemCode.ABFRAGE_ABGESCHLOSSEN,
                "No open availability request of the person contains event $eventId.",
            )
        }
    }

    private fun openRequestRows(personId: Uuid) = AvailabilityRequestTable.selectAll()
        .where {
            (AvailabilityRequestTable.ministryId inList findMinistryIds(personId)) and
                AvailabilityRequestTable.closedAt.isNull()
        }

    private fun findMinistryIds(personId: Uuid): Set<Uuid> = PersonRoleTable.innerJoin(RoleTable)
        .selectAll()
        .where { PersonRoleTable.personId eq personId }
        .map { it[RoleTable.ministryId].value }
        .toSet()

    private fun toRequestModel(personId: Uuid, row: ResultRow): MyAvailabilityRequestModel {
        val requestId = row[AvailabilityRequestTable.id].value
        val eventIds = availabilityRequestEventRepository.findEventIds(listOf(requestId))[requestId].orEmpty()
        val answers = findAnswers(personId, eventIds.toSet())
        return MyAvailabilityRequestModel(
            id = requestId,
            title = row[AvailabilityRequestTable.title],
            ministryName = findMinistryNames(listOf(row)).getValue(row[AvailabilityRequestTable.ministryId].value),
            deadline = row[AvailabilityRequestTable.deadline],
            plannerName = findPlannerNames(listOf(row)).values.firstOrNull(),
            generalComment = AvailabilityRequestCommentTable.selectAll()
                .where {
                    (AvailabilityRequestCommentTable.requestId eq requestId) and
                        (AvailabilityRequestCommentTable.personId eq personId)
                }
                .firstOrNull()?.get(AvailabilityRequestCommentTable.comment),
            events = eventRepository.findByIds(eventIds).map { it.toMyEvent(answers[it.id]) },
        )
    }

    private fun findAnswers(personId: Uuid, eventIds: Set<Uuid>): Map<Uuid, AvailabilityAnswerWithComment> =
        AvailabilityTable.selectAll()
            .where { (AvailabilityTable.personId eq personId) and (AvailabilityTable.eventId inList eventIds) }
            .associate {
                it[AvailabilityTable.eventId].value to
                    AvailabilityAnswerWithComment(it[AvailabilityTable.answer], it[AvailabilityTable.comment])
            }

    private fun findMinistryNames(requests: List<ResultRow>): Map<Uuid, String> = MinistryTable.selectAll()
        .where { MinistryTable.id inList requests.map { it[AvailabilityRequestTable.ministryId].value } }
        .associate { it[MinistryTable.id].value to it[MinistryTable.name] }

    private fun findPlannerNames(requests: List<ResultRow>): Map<Uuid, String> {
        val userIds = requests.mapNotNull { it[AvailabilityRequestTable.createdByUserId]?.value }
        return UserTable.innerJoin(PersonTable)
            .selectAll()
            .where { UserTable.id inList userIds }
            .associate { it[UserTable.id].value to "${it[PersonTable.firstName]} ${it[PersonTable.lastName]}" }
    }
}

@OptIn(ExperimentalUuidApi::class)
private fun EventModel.toMyEvent(answer: AvailabilityAnswerWithComment?) = MyAvailabilityEventModel(
    eventId = id,
    name = name,
    type = type.name,
    startTime = startTime,
    endTime = endTime,
    description = description,
    answer = answer?.answer,
    comment = answer?.comment,
)

// Geteilte Sperre: Schließen und Ändern der Abfrage warten darauf, gleichzeitige Antworten blockieren sich nicht
// und können keinen Deadlock auslösen.
private val SHARED_LOCK_AGAINST_CLOSING = ForUpdateOption.PostgreSQL.ForShare

private fun requestClosed(requestId: Uuid) =
    ProblemException(ProblemCode.ABFRAGE_ABGESCHLOSSEN, "Availability request $requestId is closed.")

private fun String?.normalized(): String? = this?.trim()?.ifEmpty { null }
