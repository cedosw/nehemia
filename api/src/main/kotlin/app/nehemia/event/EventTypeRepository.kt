package app.nehemia.event

import app.nehemia.core.EntityNotFoundException
import app.nehemia.core.InvalidRequestException
import app.nehemia.core.ProblemCode
import app.nehemia.core.ProblemException
import app.nehemia.core.db.REFERENCE_VIOLATION_STATES
import org.jetbrains.exposed.v1.core.ResultRow
import org.jetbrains.exposed.v1.core.and
import org.jetbrains.exposed.v1.core.count
import org.jetbrains.exposed.v1.core.eq
import org.jetbrains.exposed.v1.core.lowerCase
import org.jetbrains.exposed.v1.core.neq
import org.jetbrains.exposed.v1.core.statements.UpdateBuilder
import org.jetbrains.exposed.v1.exceptions.ExposedSQLException
import org.jetbrains.exposed.v1.jdbc.deleteWhere
import org.jetbrains.exposed.v1.jdbc.insertAndGetId
import org.jetbrains.exposed.v1.jdbc.select
import org.jetbrains.exposed.v1.jdbc.selectAll
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import org.jetbrains.exposed.v1.jdbc.update
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

@OptIn(ExperimentalUuidApi::class)
class EventTypeRepository {
    fun findAll(): List<EventTypeModel> = transaction {
        val eventCounts = countEventsByType()
        EventTypeTable.selectAll()
            .orderBy(EventTypeTable.name.lowerCase())
            .map { it.toEventType(eventCounts[it[EventTypeTable.id].value] ?: 0) }
    }

    fun create(request: EventTypeRequest): EventTypeModel = transaction {
        lockAllToKeepExactlyOneDefault()
        val name = request.validatedName()
        if (request.isDefault && request.isArchived) throw defaultNotRemovable("The default type cannot be archived.")
        requireNameFree(name, ownId = null)
        if (request.isDefault) clearDefault()
        val insertedId = EventTypeTable.insertAndGetId { mapRequestToStatement(it, request, name) }

        find(insertedId.value) ?: error("Event type not found after insert.")
    }

    fun update(id: Uuid, request: EventTypeRequest): EventTypeModel = transaction {
        lockAllToKeepExactlyOneDefault()
        val current = find(id) ?: throw EntityNotFoundException("EventType", id)
        val name = request.validatedName()
        if (request.isArchived && (request.isDefault || current.isDefault)) {
            throw defaultNotRemovable("The default type cannot be archived.")
        }
        if (current.isDefault && !request.isDefault) {
            throw InvalidRequestException("The default can only be moved by making another type the default.")
        }
        requireNameFree(name, ownId = id)
        if (request.isDefault) clearDefault()
        EventTypeTable.update(where = { EventTypeTable.id eq id }) { mapRequestToStatement(it, request, name) }

        find(id) ?: error("Event type not found after update.")
    }

    fun deleteById(id: Uuid): Boolean = transaction {
        lockAllToKeepExactlyOneDefault()
        val current = find(id)
        if (current?.isDefault == true) throw defaultNotRemovable("The default type cannot be deleted.")
        if (current != null && current.eventCount > 0) throw inUse(id)
        try {
            EventTypeTable.deleteWhere { EventTypeTable.id eq id } == 1
        } catch (exception: ExposedSQLException) {
            if (exception.sqlState !in REFERENCE_VIOLATION_STATES) throw exception
            throw inUse(id)
        }
    }

    private fun lockAllToKeepExactlyOneDefault() {
        EventTypeTable.selectAll().forUpdate().toList()
    }

    private fun find(id: Uuid): EventTypeModel? = EventTypeTable.selectAll()
        .where { EventTypeTable.id eq id }
        .firstOrNull()
        ?.toEventType(countEventsByType()[id] ?: 0)

    private fun clearDefault() {
        EventTypeTable.update(where = { EventTypeTable.isDefault eq true }) { it[isDefault] = false }
    }

    private fun requireNameFree(name: String, ownId: Uuid?) {
        val sameNameQuery = EventTypeTable.selectAll().where {
            val sameName = EventTypeTable.name.lowerCase() eq name.lowercase()
            if (ownId == null) sameName else sameName and (EventTypeTable.id neq ownId)
        }
        if (!sameNameQuery.empty()) {
            throw ProblemException(ProblemCode.VERANSTALTUNGSART_EXISTIERT, "Event type $name already exists.")
        }
    }

    private fun EventTypeTable.mapRequestToStatement(
        statement: UpdateBuilder<*>,
        request: EventTypeRequest,
        validatedName: String,
    ) {
        statement[name] = validatedName
        statement[color] = request.color
        statement[isDefault] = request.isDefault
        statement[isArchived] = request.isArchived
    }
}

private fun countEventsByType(): Map<Uuid, Int> {
    val eventCount = EventTable.id.count()
    return EventTable.select(EventTable.eventTypeId, eventCount)
        .groupBy(EventTable.eventTypeId)
        .associate { it[EventTable.eventTypeId].value to it[eventCount].toInt() }
}

private fun defaultNotRemovable(message: String) = ProblemException(ProblemCode.VERANSTALTUNGSART_IST_STANDARD, message)

private fun inUse(id: Uuid) =
    ProblemException(ProblemCode.VERANSTALTUNGSART_IN_VERWENDUNG, "Event type $id is used by events.")

private fun ResultRow.toEventType(eventCount: Int): EventTypeModel = EventTypeModel(
    id = this[EventTypeTable.id].value,
    name = this[EventTypeTable.name],
    color = this[EventTypeTable.color],
    isDefault = this[EventTypeTable.isDefault],
    isArchived = this[EventTypeTable.isArchived],
    eventCount = eventCount,
)
