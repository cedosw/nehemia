package app.nehemia.event

import app.nehemia.core.EntityNotFoundException
import app.nehemia.core.InvalidRequestException
import app.nehemia.core.ProblemCode
import app.nehemia.core.ProblemException
import app.nehemia.core.db.REFERENCE_VIOLATION_STATES
import app.nehemia.core.db.UNIQUE_VIOLATION_STATE
import app.nehemia.ministry.RoleTable
import app.nehemia.person.PersonTable
import org.jetbrains.exposed.v1.core.ResultRow
import org.jetbrains.exposed.v1.core.and
import org.jetbrains.exposed.v1.core.dao.id.EntityID
import org.jetbrains.exposed.v1.core.eq
import org.jetbrains.exposed.v1.core.inList
import org.jetbrains.exposed.v1.exceptions.ExposedSQLException
import org.jetbrains.exposed.v1.jdbc.deleteWhere
import org.jetbrains.exposed.v1.jdbc.insert
import org.jetbrains.exposed.v1.jdbc.selectAll
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

@OptIn(ExperimentalUuidApi::class)
class EventAssignmentRepository {
    fun findByEventId(eventId: Uuid): List<EventAssignmentModel> = transaction {
        requireEventExists(eventId)
        EventAssignmentTable
            .selectAll()
            .where { EventAssignmentTable.eventId eq eventId }
            .map { it.toEventAssignment() }
    }

    fun findByEventIds(eventIds: Collection<Uuid>): List<EventAssignmentModel> = transaction {
        EventAssignmentTable
            .selectAll()
            .where { EventAssignmentTable.eventId inList eventIds }
            .map { it.toEventAssignment() }
    }

    fun find(eventId: Uuid, personId: Uuid, roleId: Uuid): EventAssignmentModel? = transaction {
        EventAssignmentTable
            .selectAll()
            .where {
                (EventAssignmentTable.eventId eq eventId) and
                    (EventAssignmentTable.personId eq personId) and
                    (EventAssignmentTable.roleId eq roleId)
            }
            .map { it.toEventAssignment() }
            .firstOrNull()
    }

    fun create(eventId: Uuid, request: EventAssignmentCreateRequest): EventAssignmentModel = transaction {
        requireEventExists(eventId)
        if (PersonTable.selectAll().where { PersonTable.id eq request.personId }.empty()) {
            throw InvalidRequestException("Unknown person ${request.personId}.")
        }
        if (RoleTable.selectAll().where { RoleTable.id eq request.roleId }.empty()) {
            throw InvalidRequestException("Unknown role ${request.roleId}.")
        }
        if (find(eventId, request.personId, request.roleId) != null) {
            throw assignmentAlreadyExists(request)
        }

        try {
            EventAssignmentTable.insert {
                it[this.eventId] = EntityID(eventId, EventTable)
                it[personId] = EntityID(request.personId, PersonTable)
                it[roleId] = EntityID(request.roleId, RoleTable)
            }
        } catch (exception: ExposedSQLException) {
            throw when (exception.sqlState) {
                UNIQUE_VIOLATION_STATE -> assignmentAlreadyExists(request)

                in REFERENCE_VIOLATION_STATES ->
                    InvalidRequestException("Person ${request.personId} or role ${request.roleId} no longer exists.")

                else -> exception
            }
        }
        find(eventId, request.personId, request.roleId) ?: error("Event assignment not found after insert.")
    }

    fun delete(eventId: Uuid, personId: Uuid, roleId: Uuid): Boolean = transaction {
        val deletedRows = EventAssignmentTable.deleteWhere {
            (EventAssignmentTable.eventId eq eventId) and
                (EventAssignmentTable.personId eq personId) and
                (EventAssignmentTable.roleId eq roleId)
        }
        deletedRows > 0
    }

    private fun requireEventExists(eventId: Uuid) {
        if (EventTable.selectAll().where { EventTable.id eq eventId }.empty()) {
            throw EntityNotFoundException("Event", eventId)
        }
    }

    private fun assignmentAlreadyExists(request: EventAssignmentCreateRequest) = ProblemException(
        ProblemCode.DIENSTEINTEILUNG_EXISTIERT_BEREITS,
        "Person ${request.personId} is already assigned to role ${request.roleId}.",
    )

    private fun ResultRow.toEventAssignment(): EventAssignmentModel = EventAssignmentModel(
        eventId = this[EventAssignmentTable.eventId].value,
        personId = this[EventAssignmentTable.personId].value,
        roleId = this[EventAssignmentTable.roleId].value,
    )
}
