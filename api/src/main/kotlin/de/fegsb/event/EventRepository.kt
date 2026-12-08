package de.fegsb.event

import de.fegsb.core.EntityNotFoundException
import org.jetbrains.exposed.v1.core.ResultRow
import org.jetbrains.exposed.v1.core.eq
import org.jetbrains.exposed.v1.core.statements.UpdateBuilder
import org.jetbrains.exposed.v1.jdbc.deleteWhere
import org.jetbrains.exposed.v1.jdbc.insertAndGetId
import org.jetbrains.exposed.v1.jdbc.selectAll
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import org.jetbrains.exposed.v1.jdbc.update
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

@ExperimentalUuidApi
class EventRepository {
    fun findAll(): List<EventModel> = transaction {
        EventTable
            .selectAll()
            .toList()
            .map { it.toEvent() }
    }

    fun findById(id: Uuid): EventModel? = transaction {
        EventTable
            .selectAll()
            .where { EventTable.id eq id }
            .map { it.toEvent() }
            .firstOrNull()
    }

    fun create(eventRequest: EventRequest): EventModel = transaction {
        val insertedId = EventTable.insertAndGetId { mapRequestToStatement(it, eventRequest) }

        findById(insertedId.value) ?: error("Event not found after insert.")
    }

    fun update(id: Uuid, eventRequest: EventRequest): EventModel = transaction {
        val updatedRows = EventTable.update(
            where = { EventTable.id eq id },
        ) { mapRequestToStatement(it, eventRequest) }
        if (updatedRows == 0) throw EntityNotFoundException("Event", id)

        findById(id) ?: error("Event not found after update.")
    }

    fun deleteById(id: Uuid): Boolean = transaction {
        val deletedRows = EventTable.deleteWhere { EventTable.id eq id }
        deletedRows == 1
    }

    private fun EventTable.mapRequestToStatement(statement: UpdateBuilder<*>, eventRequest: EventRequest) {
        statement[name] = eventRequest.name
        statement[type] = eventRequest.type
        statement[startTime] = eventRequest.startTime
        statement[endTime] = eventRequest.endTime
        statement[location] = eventRequest.location
        statement[description] = eventRequest.description
        statement[sequence] = eventRequest.sequence
    }

    private fun ResultRow.toEvent(): EventModel = EventModel(
        id = this[EventTable.id].value,
        name = this[EventTable.name],
        type = this[EventTable.type],
        startTime = this[EventTable.startTime],
        endTime = this[EventTable.endTime],
        location = this[EventTable.location],
        description = this[EventTable.description],
        sequence = this[EventTable.sequence],
        createdAt = this[EventTable.createdAt],
        updatedAt = this[EventTable.updatedAt],
    )
}
