package de.fegsb.area

import de.fegsb.core.EntityNotFoundException
import de.fegsb.core.InvalidRequestException
import de.fegsb.core.ProblemCode
import de.fegsb.core.ProblemException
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
class AreaRepository {
    fun findAll(): List<AreaModel> = transaction {
        AreaTable.selectAll().orderBy(AreaTable.name).map { it.toArea() }
    }

    fun findById(id: Uuid): AreaModel? = transaction {
        AreaTable.selectAll().where { AreaTable.id eq id }.map { it.toArea() }.firstOrNull()
    }

    fun create(request: AreaRequest): AreaModel = transaction {
        requireValidName(request)
        requireNameFree(request.name, ownId = null)
        val insertedId = AreaTable.insertAndGetId { it[name] = request.name.trim() }
        findById(insertedId.value) ?: error("Area not found after insert.")
    }

    fun update(id: Uuid, request: AreaRequest): AreaModel = transaction {
        requireValidName(request)
        requireNameFree(request.name, ownId = id)
        val updatedRows = AreaTable.update(where = { AreaTable.id eq id }) { it[name] = request.name.trim() }
        if (updatedRows == 0) throw EntityNotFoundException("Area", id)
        findById(id) ?: error("Area not found after update.")
    }

    fun deleteById(id: Uuid): Boolean = transaction {
        val hasRoles = !RoleTable.selectAll().where { RoleTable.areaId eq id }.empty()
        if (hasRoles) throw ProblemException(ProblemCode.BEREICH_HAT_ROLLEN, "Area $id still has roles.")
        AreaTable.deleteWhere { AreaTable.id eq id } == 1
    }

    private fun requireValidName(request: AreaRequest) {
        if (request.name.isBlank()) throw InvalidRequestException("Area name must not be blank.")
    }

    private fun requireNameFree(name: String, ownId: Uuid?) {
        val sameNameQuery = AreaTable.selectAll().where {
            val sameName = AreaTable.name eq name.trim()
            if (ownId == null) sameName else sameName and (AreaTable.id neq ownId)
        }
        if (!sameNameQuery.empty()) {
            throw ProblemException(
                ProblemCode.BEREICH_EXISTIERT_BEREITS,
                "Area $name already exists.",
            )
        }
    }

    private fun ResultRow.toArea(): AreaModel = AreaModel(
        id = this[AreaTable.id].value,
        name = this[AreaTable.name],
        createdAt = this[AreaTable.createdAt],
        updatedAt = this[AreaTable.updatedAt],
    )
}
