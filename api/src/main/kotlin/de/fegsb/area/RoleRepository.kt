package de.fegsb.area

import de.fegsb.core.EntityNotFoundException
import de.fegsb.core.InvalidRequestException
import de.fegsb.core.ProblemCode
import de.fegsb.core.ProblemException
import org.jetbrains.exposed.v1.core.ResultRow
import org.jetbrains.exposed.v1.core.and
import org.jetbrains.exposed.v1.core.eq
import org.jetbrains.exposed.v1.core.neq
import org.jetbrains.exposed.v1.exceptions.ExposedSQLException
import org.jetbrains.exposed.v1.jdbc.deleteWhere
import org.jetbrains.exposed.v1.jdbc.insertAndGetId
import org.jetbrains.exposed.v1.jdbc.selectAll
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import org.jetbrains.exposed.v1.jdbc.update
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

private val REFERENCE_VIOLATION_STATES = setOf("23001", "23503")

@OptIn(ExperimentalUuidApi::class)
class RoleRepository {
    fun findByAreaId(areaId: Uuid): List<RoleModel> = transaction {
        requireAreaExists(areaId)
        RoleTable.selectAll().where { RoleTable.areaId eq areaId }.orderBy(RoleTable.name).map { it.toRole() }
    }

    fun findAreaId(roleId: Uuid): Uuid? = transaction {
        RoleTable.selectAll().where { RoleTable.id eq roleId }.map { it[RoleTable.areaId].value }.firstOrNull()
    }

    fun create(areaId: Uuid, request: RoleRequest): RoleModel = transaction {
        requireAreaExists(areaId)
        requireValidName(request)
        requireNameFree(areaId, request.name, ownId = null)
        val insertedId = RoleTable.insertAndGetId {
            it[this.areaId] = areaId
            it[name] = request.name.trim()
            it[mandatory] = request.mandatory
        }
        findInArea(areaId, insertedId.value) ?: error("Role not found after insert.")
    }

    fun update(areaId: Uuid, id: Uuid, request: RoleRequest): RoleModel = transaction {
        findInArea(areaId, id) ?: throw EntityNotFoundException("Role", id)
        requireValidName(request)
        requireNameFree(areaId, request.name, ownId = id)
        RoleTable.update(where = { (RoleTable.id eq id) and (RoleTable.areaId eq areaId) }) {
            it[name] = request.name.trim()
            it[mandatory] = request.mandatory
        }
        findInArea(areaId, id) ?: error("Role not found after update.")
    }

    fun delete(areaId: Uuid, id: Uuid): Boolean = transaction {
        try {
            RoleTable.deleteWhere { (RoleTable.id eq id) and (RoleTable.areaId eq areaId) } == 1
        } catch (exception: ExposedSQLException) {
            if (exception.sqlState !in REFERENCE_VIOLATION_STATES) throw exception
            throw ProblemException(ProblemCode.ROLLE_IN_VERWENDUNG, "Role $id is in use.")
        }
    }

    private fun findInArea(areaId: Uuid, id: Uuid): RoleModel? =
        RoleTable.selectAll().where { (RoleTable.id eq id) and (RoleTable.areaId eq areaId) }
            .map { it.toRole() }
            .firstOrNull()

    private fun requireAreaExists(areaId: Uuid) {
        if (AreaTable.selectAll().where { AreaTable.id eq areaId }.empty()) {
            throw EntityNotFoundException("Area", areaId)
        }
    }

    private fun requireValidName(request: RoleRequest) {
        if (request.name.isBlank()) throw InvalidRequestException("Role name must not be blank.")
    }

    private fun requireNameFree(areaId: Uuid, name: String, ownId: Uuid?) {
        val sameNameQuery = RoleTable.selectAll().where {
            val sameName = (RoleTable.areaId eq areaId) and (RoleTable.name eq name.trim())
            if (ownId == null) sameName else sameName and (RoleTable.id neq ownId)
        }
        if (!sameNameQuery.empty()) {
            throw ProblemException(ProblemCode.ROLLE_EXISTIERT_BEREITS, "Role $name already exists in area $areaId.")
        }
    }

    private fun ResultRow.toRole(): RoleModel = RoleModel(
        id = this[RoleTable.id].value,
        areaId = this[RoleTable.areaId].value,
        name = this[RoleTable.name],
        mandatory = this[RoleTable.mandatory],
        createdAt = this[RoleTable.createdAt],
        updatedAt = this[RoleTable.updatedAt],
    )
}
