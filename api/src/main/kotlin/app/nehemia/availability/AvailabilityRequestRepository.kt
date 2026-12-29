package app.nehemia.availability

import app.nehemia.core.EntityNotFoundException
import app.nehemia.core.InvalidRequestException
import app.nehemia.core.ProblemCode
import app.nehemia.core.ProblemException
import app.nehemia.ministry.MinistryTable
import app.nehemia.user.UserTable
import org.jetbrains.exposed.v1.core.ResultRow
import org.jetbrains.exposed.v1.core.dao.id.EntityID
import org.jetbrains.exposed.v1.core.eq
import org.jetbrains.exposed.v1.datetime.CurrentDateTime
import org.jetbrains.exposed.v1.jdbc.deleteWhere
import org.jetbrains.exposed.v1.jdbc.insertAndGetId
import org.jetbrains.exposed.v1.jdbc.selectAll
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import org.jetbrains.exposed.v1.jdbc.update
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

@OptIn(ExperimentalUuidApi::class)
class AvailabilityRequestRepository(
    private val availabilityRequestEventRepository: AvailabilityRequestEventRepository,
) {
    fun findAll(): List<AvailabilityRequestModel> = transaction {
        val rows = AvailabilityRequestTable.selectAll().orderBy(AvailabilityRequestTable.createdAt).toList()
        val eventIdsByRequest = availabilityRequestEventRepository.findEventIds(
            rows.map {
                it[AvailabilityRequestTable.id].value
            },
        )
        rows.map { it.toAvailabilityRequest(eventIdsByRequest[it[AvailabilityRequestTable.id].value].orEmpty()) }
    }

    fun getById(id: Uuid, requireAllowedToPlan: (ministryId: Uuid) -> Unit): AvailabilityRequestModel = transaction {
        getById(id).also { requireAllowedToPlan(it.ministryId) }
    }

    fun getById(id: Uuid): AvailabilityRequestModel = transaction {
        val row = AvailabilityRequestTable.selectAll().where { AvailabilityRequestTable.id eq id }.firstOrNull()
            ?: throw EntityNotFoundException("AvailabilityRequest", id)
        row.toAvailabilityRequest(availabilityRequestEventRepository.findEventIds(listOf(id))[id].orEmpty())
    }

    fun create(
        request: AvailabilityRequestCreateRequest,
        createdByUserId: Uuid,
        requireAllowedToPlan: (ministryId: Uuid) -> Unit,
    ): AvailabilityRequestModel = transaction {
        requireAllowedToPlan(request.ministryId)
        requireMinistryExists(request.ministryId)
        requireValidTitle(request.title)
        val insertedId = AvailabilityRequestTable.insertAndGetId {
            it[ministryId] = EntityID(request.ministryId, MinistryTable)
            it[title] = request.title.trim()
            it[deadline] = request.deadline
            it[AvailabilityRequestTable.createdByUserId] = EntityID(createdByUserId, UserTable)
        }
        availabilityRequestEventRepository.replace(insertedId.value, request.eventIds)
        getById(insertedId.value)
    }

    fun update(
        id: Uuid,
        request: AvailabilityRequestUpdateRequest,
        requireAllowedToPlan: (ministryId: Uuid) -> Unit,
    ): AvailabilityRequestModel = transaction {
        requireOpenAndAllowed(id, requireAllowedToPlan)
        requireValidTitle(request.title)
        AvailabilityRequestTable.update(where = { AvailabilityRequestTable.id eq id }) {
            it[title] = request.title.trim()
            it[deadline] = request.deadline
            it[updatedAt] = CurrentDateTime
        }
        availabilityRequestEventRepository.replace(id, request.eventIds)
        getById(id)
    }

    fun close(id: Uuid, requireAllowedToPlan: (ministryId: Uuid) -> Unit): AvailabilityRequestModel = transaction {
        requireOpenAndAllowed(id, requireAllowedToPlan)
        AvailabilityRequestTable.update(where = { AvailabilityRequestTable.id eq id }) {
            it[closedAt] = CurrentDateTime
            it[updatedAt] = CurrentDateTime
        }
        getById(id)
    }

    fun delete(id: Uuid, requireAllowedToPlan: (ministryId: Uuid) -> Unit): Boolean = transaction {
        val exists = AvailabilityRequestTable.selectAll().where { AvailabilityRequestTable.id eq id }.forUpdate()
            .any()
        if (!exists) return@transaction false
        requireOpenAndAllowed(id, requireAllowedToPlan)
        AvailabilityRequestTable.deleteWhere { AvailabilityRequestTable.id eq id } == 1
    }

    private fun requireOpenAndAllowed(id: Uuid, requireAllowedToPlan: (ministryId: Uuid) -> Unit) {
        val row = AvailabilityRequestTable.selectAll()
            .where { AvailabilityRequestTable.id eq id }
            .forUpdate()
            .firstOrNull() ?: throw EntityNotFoundException("AvailabilityRequest", id)
        requireAllowedToPlan(row[AvailabilityRequestTable.ministryId].value)
        if (row[AvailabilityRequestTable.closedAt] != null) {
            throw ProblemException(ProblemCode.ABFRAGE_ABGESCHLOSSEN, "Availability request $id is closed.")
        }
    }

    private fun requireMinistryExists(ministryId: Uuid) {
        if (MinistryTable.selectAll().where { MinistryTable.id eq ministryId }.empty()) {
            throw InvalidRequestException("Unknown ministry $ministryId.")
        }
    }

    private fun requireValidTitle(title: String) {
        if (title.isBlank()) throw InvalidRequestException("Title must not be blank.")
    }

    private fun ResultRow.toAvailabilityRequest(eventIds: List<Uuid>): AvailabilityRequestModel =
        AvailabilityRequestModel(
            id = this[AvailabilityRequestTable.id].value,
            ministryId = this[AvailabilityRequestTable.ministryId].value,
            title = this[AvailabilityRequestTable.title],
            deadline = this[AvailabilityRequestTable.deadline],
            createdByUserId = this[AvailabilityRequestTable.createdByUserId]?.value,
            createdAt = this[AvailabilityRequestTable.createdAt],
            closedAt = this[AvailabilityRequestTable.closedAt],
            eventIds = eventIds,
        )
}
