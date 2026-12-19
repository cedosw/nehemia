package de.fegsb.availability

import de.fegsb.core.InvalidRequestException
import de.fegsb.event.EventTable
import org.jetbrains.exposed.v1.core.dao.id.EntityID
import org.jetbrains.exposed.v1.core.eq
import org.jetbrains.exposed.v1.core.inList
import org.jetbrains.exposed.v1.exceptions.ExposedSQLException
import org.jetbrains.exposed.v1.jdbc.batchInsert
import org.jetbrains.exposed.v1.jdbc.deleteWhere
import org.jetbrains.exposed.v1.jdbc.selectAll
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

private val REFERENCE_VIOLATION_STATES = setOf("23001", "23503")

@OptIn(ExperimentalUuidApi::class)
class AvailabilityRequestEventRepository {
    fun findEventIds(requestIds: Collection<Uuid>): Map<Uuid, List<Uuid>> = transaction {
        AvailabilityRequestEventTable
            .innerJoin(EventTable)
            .selectAll()
            .where { AvailabilityRequestEventTable.requestId inList requestIds }
            .orderBy(EventTable.startTime)
            .groupBy(
                { it[AvailabilityRequestEventTable.requestId].value },
                { it[AvailabilityRequestEventTable.eventId].value },
            )
    }

    fun replace(requestId: Uuid, eventIds: List<Uuid>) = transaction {
        val distinctEventIds = eventIds.distinct()
        requireEventsExist(distinctEventIds)
        AvailabilityRequestEventTable.deleteWhere { AvailabilityRequestEventTable.requestId eq requestId }
        try {
            AvailabilityRequestEventTable.batchInsert(distinctEventIds) { eventId ->
                this[AvailabilityRequestEventTable.requestId] = EntityID(requestId, AvailabilityRequestTable)
                this[AvailabilityRequestEventTable.eventId] = EntityID(eventId, EventTable)
            }
        } catch (exception: ExposedSQLException) {
            if (exception.sqlState !in REFERENCE_VIOLATION_STATES) throw exception
            throw InvalidRequestException("One of the events no longer exists.")
        }
    }

    private fun requireEventsExist(eventIds: List<Uuid>) {
        if (eventIds.isEmpty()) throw InvalidRequestException("An availability request needs at least one event.")
        val existingEventIds = EventTable.selectAll()
            .where { EventTable.id inList eventIds }
            .map { it[EventTable.id].value }
            .toSet()
        val unknownEventIds = eventIds.toSet() - existingEventIds
        if (unknownEventIds.isNotEmpty()) throw InvalidRequestException("Unknown events: $unknownEventIds.")
    }
}
