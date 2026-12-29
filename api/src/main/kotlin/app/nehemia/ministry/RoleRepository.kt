package app.nehemia.ministry

import app.nehemia.core.EntityNotFoundException
import app.nehemia.core.InvalidRequestException
import app.nehemia.core.ProblemCode
import app.nehemia.core.ProblemException
import app.nehemia.core.db.REFERENCE_VIOLATION_STATES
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

@OptIn(ExperimentalUuidApi::class)
class RoleRepository {
    fun findByMinistryId(ministryId: Uuid): List<RoleModel> = transaction {
        requireMinistryExists(ministryId)
        RoleTable.selectAll().where { RoleTable.ministryId eq ministryId }.orderBy(RoleTable.name).map { it.toRole() }
    }

    fun findMinistryId(roleId: Uuid): Uuid? = transaction {
        RoleTable.selectAll().where { RoleTable.id eq roleId }.map { it[RoleTable.ministryId].value }.firstOrNull()
    }

    fun create(ministryId: Uuid, request: RoleRequest): RoleModel = transaction {
        requireMinistryExists(ministryId)
        requireValidName(request)
        requireNameFree(ministryId, request.name, ownId = null)
        val insertedId = RoleTable.insertAndGetId {
            it[this.ministryId] = ministryId
            it[name] = request.name.trim()
            it[mandatory] = request.mandatory
        }
        findInMinistry(ministryId, insertedId.value) ?: error("Role not found after insert.")
    }

    fun update(ministryId: Uuid, id: Uuid, request: RoleRequest): RoleModel = transaction {
        findInMinistry(ministryId, id) ?: throw EntityNotFoundException("Role", id)
        requireValidName(request)
        requireNameFree(ministryId, request.name, ownId = id)
        RoleTable.update(where = { (RoleTable.id eq id) and (RoleTable.ministryId eq ministryId) }) {
            it[name] = request.name.trim()
            it[mandatory] = request.mandatory
        }
        findInMinistry(ministryId, id) ?: error("Role not found after update.")
    }

    fun delete(ministryId: Uuid, id: Uuid): Boolean = transaction {
        try {
            RoleTable.deleteWhere { (RoleTable.id eq id) and (RoleTable.ministryId eq ministryId) } == 1
        } catch (exception: ExposedSQLException) {
            if (exception.sqlState !in REFERENCE_VIOLATION_STATES) throw exception
            throw ProblemException(ProblemCode.ROLLE_IN_VERWENDUNG, "Role $id is in use.")
        }
    }

    private fun findInMinistry(ministryId: Uuid, id: Uuid): RoleModel? =
        RoleTable.selectAll().where { (RoleTable.id eq id) and (RoleTable.ministryId eq ministryId) }
            .map { it.toRole() }
            .firstOrNull()

    private fun requireMinistryExists(ministryId: Uuid) {
        if (MinistryTable.selectAll().where { MinistryTable.id eq ministryId }.empty()) {
            throw EntityNotFoundException("Ministry", ministryId)
        }
    }

    private fun requireValidName(request: RoleRequest) {
        if (request.name.isBlank()) throw InvalidRequestException("Role name must not be blank.")
    }

    private fun requireNameFree(ministryId: Uuid, name: String, ownId: Uuid?) {
        val sameNameQuery = RoleTable.selectAll().where {
            val sameName = (RoleTable.ministryId eq ministryId) and (RoleTable.name eq name.trim())
            if (ownId == null) sameName else sameName and (RoleTable.id neq ownId)
        }
        if (!sameNameQuery.empty()) {
            throw ProblemException(
                ProblemCode.ROLLE_EXISTIERT_BEREITS,
                "Role $name already exists in ministry $ministryId.",
            )
        }
    }

    private fun ResultRow.toRole(): RoleModel = RoleModel(
        id = this[RoleTable.id].value,
        ministryId = this[RoleTable.ministryId].value,
        name = this[RoleTable.name],
        mandatory = this[RoleTable.mandatory],
        createdAt = this[RoleTable.createdAt],
        updatedAt = this[RoleTable.updatedAt],
    )
}
