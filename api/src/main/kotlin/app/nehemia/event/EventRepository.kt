package app.nehemia.event

import app.nehemia.core.EntityNotFoundException
import kotlinx.datetime.LocalDateTime
import org.jetbrains.exposed.v1.core.Coalesce
import org.jetbrains.exposed.v1.core.ResultRow
import org.jetbrains.exposed.v1.core.SortOrder
import org.jetbrains.exposed.v1.core.and
import org.jetbrains.exposed.v1.core.eq
import org.jetbrains.exposed.v1.core.greater
import org.jetbrains.exposed.v1.core.inList
import org.jetbrains.exposed.v1.core.less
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
    fun findInPeriod(period: EventPeriod): List<EventModel> = transaction {
        period.validate()
        EventTable
            .selectAll()
            .where { (EventTable.startTime less period.endsBefore) and (EventTable.endTime greater period.startsAt) }
            .orderBy(
                EventTable.startTime to SortOrder.ASC,
                Coalesce(EventTable.name, EventTable.type) to SortOrder.ASC,
            )
            .map { it.toEvent() }
    }

    fun findById(id: Uuid): EventModel? = transaction {
        EventTable
            .selectAll()
            .where { EventTable.id eq id }
            .map { it.toEvent() }
            .firstOrNull()
    }

    fun findByIds(ids: Collection<Uuid>): List<EventModel> = transaction {
        EventTable
            .selectAll()
            .where { EventTable.id inList ids }
            .orderBy(EventTable.startTime)
            .map { it.toEvent() }
    }

    fun findLatestStartingBefore(startTime: LocalDateTime): EventModel? = transaction {
        EventTable
            .selectAll()
            .where { EventTable.startTime less startTime }
            .orderBy(EventTable.startTime, SortOrder.DESC)
            .limit(1)
            .map { it.toEvent() }
            .firstOrNull()
    }

    fun create(eventRequest: EventRequest): EventModel = transaction {
        val insertedId = EventTable.insertAndGetId { mapRequestToStatement(it, eventRequest) }

        findById(insertedId.value) ?: error("Event not found after insert.")
    }

    fun createSeries(request: EventSeriesRequest): EventSeriesModel = transaction {
        request.validate()
        val created = mutableListOf<EventModel>()
        val skipped = mutableListOf<EventModel>()
        request.occurrenceDates().forEach { date ->
            val startTime = LocalDateTime(date, request.startTime)
            val existing = findByTypeAndStartTime(request.type, startTime)
            if (existing != null) {
                skipped += existing
            } else {
                created += create(request.toEventRequest(startTime))
            }
        }
        EventSeriesModel(created, skipped)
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

    private fun findByTypeAndStartTime(type: String, startTime: LocalDateTime): EventModel? = EventTable
        .selectAll()
        .where { (EventTable.type eq type) and (EventTable.startTime eq startTime) }
        .map { it.toEvent() }
        .firstOrNull()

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
