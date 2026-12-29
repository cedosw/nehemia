package app.nehemia.ministry

import app.nehemia.core.EntityNotFoundException
import app.nehemia.core.InvalidRequestException
import app.nehemia.core.ProblemCode
import app.nehemia.core.ProblemException
import org.jetbrains.exposed.v1.core.ResultRow
import org.jetbrains.exposed.v1.core.and
import org.jetbrains.exposed.v1.core.eq
import org.jetbrains.exposed.v1.core.neq
import org.jetbrains.exposed.v1.jdbc.deleteWhere
import org.jetbrains.exposed.v1.jdbc.insertAndGetId
import org.jetbrains.exposed.v1.jdbc.selectAll
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import org.jetbrains.exposed.v1.jdbc.update
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

@OptIn(ExperimentalUuidApi::class)
class MinistryRepository {
    fun findAll(): List<MinistryModel> = transaction {
        MinistryTable.selectAll().orderBy(MinistryTable.name).map { it.toMinistry() }
    }

    fun findById(id: Uuid): MinistryModel? = transaction {
        MinistryTable.selectAll().where { MinistryTable.id eq id }.map { it.toMinistry() }.firstOrNull()
    }

    fun create(request: MinistryRequest): MinistryModel = transaction {
        requireValidName(request)
        requireNameFree(request.name, ownId = null)
        val insertedId = MinistryTable.insertAndGetId { it[name] = request.name.trim() }
        findById(insertedId.value) ?: error("Ministry not found after insert.")
    }

    fun update(id: Uuid, request: MinistryRequest): MinistryModel = transaction {
        requireValidName(request)
        requireNameFree(request.name, ownId = id)
        val updatedRows = MinistryTable.update(where = { MinistryTable.id eq id }) { it[name] = request.name.trim() }
        if (updatedRows == 0) throw EntityNotFoundException("Ministry", id)
        findById(id) ?: error("Ministry not found after update.")
    }

    fun deleteById(id: Uuid): Boolean = transaction {
        val hasRoles = !RoleTable.selectAll().where { RoleTable.ministryId eq id }.empty()
        if (hasRoles) throw ProblemException(ProblemCode.BEREICH_HAT_ROLLEN, "Ministry $id still has roles.")
        MinistryTable.deleteWhere { MinistryTable.id eq id } == 1
    }

    private fun requireValidName(request: MinistryRequest) {
        if (request.name.isBlank()) throw InvalidRequestException("Ministry name must not be blank.")
    }

    private fun requireNameFree(name: String, ownId: Uuid?) {
        val sameNameQuery = MinistryTable.selectAll().where {
            val sameName = MinistryTable.name eq name.trim()
            if (ownId == null) sameName else sameName and (MinistryTable.id neq ownId)
        }
        if (!sameNameQuery.empty()) {
            throw ProblemException(
                ProblemCode.BEREICH_EXISTIERT_BEREITS,
                "Ministry $name already exists.",
            )
        }
    }

    private fun ResultRow.toMinistry(): MinistryModel = MinistryModel(
        id = this[MinistryTable.id].value,
        name = this[MinistryTable.name],
        createdAt = this[MinistryTable.createdAt],
        updatedAt = this[MinistryTable.updatedAt],
    )
}
