package app.nehemia.event

import app.nehemia.core.EntityNotFoundException
import app.nehemia.core.InvalidRequestException
import app.nehemia.core.ProblemCode
import app.nehemia.core.ProblemException
import kotlinx.datetime.LocalDateTime
import kotlinx.datetime.TimeZone
import kotlinx.datetime.toLocalDateTime
import org.jetbrains.exposed.v1.core.Coalesce
import org.jetbrains.exposed.v1.core.ResultRow
import org.jetbrains.exposed.v1.core.SortOrder
import org.jetbrains.exposed.v1.core.and
import org.jetbrains.exposed.v1.core.countDistinct
import org.jetbrains.exposed.v1.core.dao.id.EntityID
import org.jetbrains.exposed.v1.core.eq
import org.jetbrains.exposed.v1.core.greater
import org.jetbrains.exposed.v1.core.greaterEq
import org.jetbrains.exposed.v1.core.inList
import org.jetbrains.exposed.v1.core.innerJoin
import org.jetbrains.exposed.v1.core.less
import org.jetbrains.exposed.v1.core.statements.UpdateBuilder
import org.jetbrains.exposed.v1.core.vendors.ForUpdateOption
import org.jetbrains.exposed.v1.jdbc.deleteWhere
import org.jetbrains.exposed.v1.jdbc.insertAndGetId
import org.jetbrains.exposed.v1.jdbc.select
import org.jetbrains.exposed.v1.jdbc.selectAll
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import org.jetbrains.exposed.v1.jdbc.update
import kotlin.time.Clock
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

@ExperimentalUuidApi
class EventRepository {
    fun findInPeriod(period: EventPeriod): List<EventModel> = transaction {
        eventsWithType()
            .selectAll()
            .where { (EventTable.startTime less period.endsBefore) and (EventTable.endTime greater period.startsAt) }
            .orderBy(
                EventTable.startTime to SortOrder.ASC,
                Coalesce(EventTable.name, EventTypeTable.name) to SortOrder.ASC,
            )
            .toList()
            .toEvents()
    }

    fun findStartingFrom(startTime: LocalDateTime): List<EventModel> = transaction {
        eventsWithType()
            .selectAll()
            .where { EventTable.startTime greaterEq startTime }
            .orderBy(EventTable.startTime)
            .map { it.toEvent() }
    }

    fun findById(id: Uuid): EventModel? = transaction {
        eventsWithType()
            .selectAll()
            .where { EventTable.id eq id }
            .toList()
            .toEvents()
            .firstOrNull()
    }

    fun findByIds(ids: Collection<Uuid>): List<EventModel> = transaction {
        eventsWithType()
            .selectAll()
            .where { EventTable.id inList ids }
            .orderBy(EventTable.startTime)
            .toList()
            .toEvents()
    }

    fun findLatestStartingBefore(startTime: LocalDateTime): EventModel? = transaction {
        eventsWithType()
            .selectAll()
            .where { EventTable.startTime less startTime }
            .orderBy(EventTable.startTime, SortOrder.DESC)
            .limit(1)
            .toList()
            .toEvents()
            .firstOrNull()
    }

    fun create(eventRequest: EventRequest): EventModel = transaction {
        requireSelectableType(eventRequest.typeId)
        val insertedId = EventTable.insertAndGetId {
            mapRequestToStatement(it, eventRequest)
            val now = nowInUtc()
            it[createdAt] = now
            it[updatedAt] = now
        }

        findById(insertedId.value) ?: error("Event not found after insert.")
    }

    fun createSeries(request: EventSeriesRequest): EventSeriesModel = transaction {
        request.validate()
        requireSelectableType(request.typeId)
        val created = mutableListOf<EventModel>()
        val skipped = mutableListOf<EventModel>()
        request.occurrenceDates().forEach { date ->
            val startTime = LocalDateTime(date, request.startTime)
            val existing = findByTypeAndStartTime(request.typeId, startTime)
            if (existing != null) {
                skipped += existing
            } else {
                created += create(request.toEventRequest(startTime))
            }
        }
        EventSeriesModel(created, skipped)
    }

    fun update(id: Uuid, eventRequest: EventRequest): EventModel = transaction {
        val current = findById(id) ?: throw EntityNotFoundException("Event", id)
        if (eventRequest.typeId != current.type.id) requireSelectableType(eventRequest.typeId)
        EventTable.update(
            where = { EventTable.id eq id },
        ) {
            mapRequestToStatement(it, eventRequest)
            it[updatedAt] = nowInUtc()
        }
        findById(id) ?: error("Event not found after update.")
    }

    fun deleteById(id: Uuid): Boolean = transaction {
        val deletedRows = EventTable.deleteWhere { EventTable.id eq id }
        deletedRows == 1
    }

    private fun findByTypeAndStartTime(typeId: Uuid, startTime: LocalDateTime): EventModel? = eventsWithType()
        .selectAll()
        .where { (EventTable.eventTypeId eq typeId) and (EventTable.startTime eq startTime) }
        .toList()
        .toEvents()
        .firstOrNull()

    private fun EventTable.mapRequestToStatement(statement: UpdateBuilder<*>, eventRequest: EventRequest) {
        statement[name] = eventRequest.name
        statement[eventTypeId] = EntityID(eventRequest.typeId, EventTypeTable)
        statement[startTime] = eventRequest.startTime
        statement[endTime] = eventRequest.endTime
        statement[location] = eventRequest.location
        statement[description] = eventRequest.description
        statement[sequence] = eventRequest.sequence
    }
}

private fun nowInUtc(): LocalDateTime = Clock.System.now().toLocalDateTime(TimeZone.UTC)

private fun eventsWithType() = EventTable.innerJoin(EventTypeTable)

private fun requireSelectableType(typeId: Uuid) {
    val type = EventTypeTable.selectAll()
        .where { EventTypeTable.id eq typeId }
        .forUpdate(ForUpdateOption.PostgreSQL.ForShare)
        .firstOrNull()
        ?: throw InvalidRequestException("Unknown event type $typeId.")
    if (type[EventTypeTable.isArchived]) {
        throw ProblemException(ProblemCode.VERANSTALTUNGSART_ARCHIVIERT, "Event type $typeId is archived.")
    }
}

private fun List<ResultRow>.toEvents(): List<EventModel> {
    val counts = assignedPersonCounts(map { it[EventTable.id].value })
    return map { it.toEvent(counts[it[EventTable.id].value] ?: 0) }
}

private fun assignedPersonCounts(eventIds: List<Uuid>): Map<Uuid, Int> {
    val personCount = EventAssignmentTable.personId.countDistinct()
    return EventAssignmentTable
        .select(EventAssignmentTable.eventId, personCount)
        .where { EventAssignmentTable.eventId inList eventIds }
        .groupBy(EventAssignmentTable.eventId)
        .associate { it[EventAssignmentTable.eventId].value to it[personCount].toInt() }
}

private fun ResultRow.toEvent(assignedPersonCount: Int): EventModel = EventModel(
    id = this[EventTable.id].value,
    name = this[EventTable.name],
    type = EventTypeSummaryModel(
        id = this[EventTypeTable.id].value,
        name = this[EventTypeTable.name],
        color = this[EventTypeTable.color],
    ),
    startTime = this[EventTable.startTime],
    endTime = this[EventTable.endTime],
    location = this[EventTable.location],
    description = this[EventTable.description],
    sequence = this[EventTable.sequence],
    assignedPersonCount = assignedPersonCount,
    createdAt = this[EventTable.createdAt],
    updatedAt = this[EventTable.updatedAt],
)
