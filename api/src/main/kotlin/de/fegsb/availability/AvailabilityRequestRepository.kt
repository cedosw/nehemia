package de.fegsb.availability

import de.fegsb.area.AreaTable
import de.fegsb.core.EntityNotFoundException
import de.fegsb.core.InvalidRequestException
import de.fegsb.core.ProblemCode
import de.fegsb.core.ProblemException
import de.fegsb.user.UserTable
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

    fun getById(id: Uuid, requireAllowedToPlan: (areaId: Uuid) -> Unit): AvailabilityRequestModel = transaction {
        getById(id).also { requireAllowedToPlan(it.areaId) }
    }

    fun getById(id: Uuid): AvailabilityRequestModel = transaction {
        val row = AvailabilityRequestTable.selectAll().where { AvailabilityRequestTable.id eq id }.firstOrNull()
            ?: throw EntityNotFoundException("AvailabilityRequest", id)
        row.toAvailabilityRequest(availabilityRequestEventRepository.findEventIds(listOf(id))[id].orEmpty())
    }

    fun create(
        request: AvailabilityRequestCreateRequest,
        createdByUserId: Uuid,
        requireAllowedToPlan: (areaId: Uuid) -> Unit,
    ): AvailabilityRequestModel = transaction {
        requireAllowedToPlan(request.areaId)
        requireAreaExists(request.areaId)
        requireValidTitle(request.title)
        val insertedId = AvailabilityRequestTable.insertAndGetId {
            it[areaId] = EntityID(request.areaId, AreaTable)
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
        requireAllowedToPlan: (areaId: Uuid) -> Unit,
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

    fun close(id: Uuid, requireAllowedToPlan: (areaId: Uuid) -> Unit): AvailabilityRequestModel = transaction {
        requireOpenAndAllowed(id, requireAllowedToPlan)
        AvailabilityRequestTable.update(where = { AvailabilityRequestTable.id eq id }) {
            it[closedAt] = CurrentDateTime
            it[updatedAt] = CurrentDateTime
        }
        getById(id)
    }

    fun delete(id: Uuid, requireAllowedToPlan: (areaId: Uuid) -> Unit): Boolean = transaction {
        val areaId = AvailabilityRequestTable.selectAll()
            .where { AvailabilityRequestTable.id eq id }
            .map { it[AvailabilityRequestTable.areaId].value }
            .firstOrNull() ?: return@transaction false
        requireAllowedToPlan(areaId)
        AvailabilityRequestTable.deleteWhere { AvailabilityRequestTable.id eq id } == 1
    }

    private fun requireOpenAndAllowed(id: Uuid, requireAllowedToPlan: (areaId: Uuid) -> Unit) {
        val row = AvailabilityRequestTable.selectAll()
            .where { AvailabilityRequestTable.id eq id }
            .forUpdate()
            .firstOrNull() ?: throw EntityNotFoundException("AvailabilityRequest", id)
        requireAllowedToPlan(row[AvailabilityRequestTable.areaId].value)
        if (row[AvailabilityRequestTable.closedAt] != null) {
            throw ProblemException(ProblemCode.ABFRAGE_ABGESCHLOSSEN, "Availability request $id is closed.")
        }
    }

    private fun requireAreaExists(areaId: Uuid) {
        if (AreaTable.selectAll().where { AreaTable.id eq areaId }.empty()) {
            throw InvalidRequestException("Unknown area $areaId.")
        }
    }

    private fun requireValidTitle(title: String) {
        if (title.isBlank()) throw InvalidRequestException("Title must not be blank.")
    }

    private fun ResultRow.toAvailabilityRequest(eventIds: List<Uuid>): AvailabilityRequestModel =
        AvailabilityRequestModel(
            id = this[AvailabilityRequestTable.id].value,
            areaId = this[AvailabilityRequestTable.areaId].value,
            title = this[AvailabilityRequestTable.title],
            deadline = this[AvailabilityRequestTable.deadline],
            createdByUserId = this[AvailabilityRequestTable.createdByUserId]?.value,
            createdAt = this[AvailabilityRequestTable.createdAt],
            closedAt = this[AvailabilityRequestTable.closedAt],
            eventIds = eventIds,
        )
}
