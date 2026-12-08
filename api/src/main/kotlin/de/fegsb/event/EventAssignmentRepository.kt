package de.fegsb.event

import de.fegsb.core.EntityNotFoundException
import org.jetbrains.exposed.v1.core.ResultRow
import org.jetbrains.exposed.v1.core.and
import org.jetbrains.exposed.v1.core.eq
import org.jetbrains.exposed.v1.jdbc.deleteWhere
import org.jetbrains.exposed.v1.jdbc.insert
import org.jetbrains.exposed.v1.jdbc.selectAll
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import org.jetbrains.exposed.v1.jdbc.update
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

@OptIn(ExperimentalUuidApi::class)
class EventAssignmentRepository {
    fun findByEventId(eventId: Uuid): List<EventAssignmentModel> = transaction {
        EventAssignmentTable
            .selectAll()
            .where { EventAssignmentTable.eventId eq eventId }
            .toList()
            .map { it.toEventAssignment() }
    }

    fun find(eventId: Uuid, userId: Uuid, roleId: Uuid): EventAssignmentModel? = transaction {
        EventAssignmentTable
            .selectAll()
            .where {
                (EventAssignmentTable.eventId eq eventId) and
                    (EventAssignmentTable.userId eq userId) and
                    (EventAssignmentTable.roleId eq roleId)
            }
            .map { it.toEventAssignment() }
            .firstOrNull()
    }

    fun create(eventId: Uuid, request: EventAssignmentCreateRequest): EventAssignmentModel = transaction {
        val existing = find(eventId, request.userId, request.roleId)
        if (existing != null) return@transaction existing

        EventAssignmentTable.insert {
            it[this.eventId] = eventId
            it[this.userId] = request.userId
            it[this.roleId] = request.roleId
            it[this.status] = request.status
        }
        find(eventId, request.userId, request.roleId) ?: error("Event assignment not found after insert.")
    }

    fun update(eventId: Uuid, userId: Uuid, roleId: Uuid, request: EventAssignmentUpdateRequest): EventAssignmentModel =
        transaction {
            val updatedRows = EventAssignmentTable.update(
                where = {
                    (EventAssignmentTable.eventId eq eventId) and
                        (EventAssignmentTable.userId eq userId) and
                        (EventAssignmentTable.roleId eq roleId)
                },
            ) {
                it[status] = request.status
            }
            if (updatedRows == 0) throw EntityNotFoundException("EventAssignment", "$eventId/$userId/$roleId")
            find(eventId, userId, roleId) ?: error("Event assignment not found after update.")
        }

    fun delete(eventId: Uuid, userId: Uuid, roleId: Uuid): Boolean = transaction {
        val deletedRows = EventAssignmentTable.deleteWhere {
            (EventAssignmentTable.eventId eq eventId) and
                (EventAssignmentTable.userId eq userId) and
                (EventAssignmentTable.roleId eq roleId)
        }
        deletedRows > 0
    }

    private fun ResultRow.toEventAssignment(): EventAssignmentModel = EventAssignmentModel(
        eventId = this[EventAssignmentTable.eventId].value,
        userId = this[EventAssignmentTable.userId].value,
        roleId = this[EventAssignmentTable.roleId].value,
        status = this[EventAssignmentTable.status],
    )
}
