package de.fegsb.person

import de.fegsb.area.AreaTable
import de.fegsb.area.RoleTable
import de.fegsb.core.ConflictException
import de.fegsb.core.EntityNotFoundException
import de.fegsb.core.InvalidRequestException
import org.jetbrains.exposed.v1.core.ResultRow
import org.jetbrains.exposed.v1.core.and
import org.jetbrains.exposed.v1.core.dao.id.EntityID
import org.jetbrains.exposed.v1.core.eq
import org.jetbrains.exposed.v1.core.inList
import org.jetbrains.exposed.v1.core.notInList
import org.jetbrains.exposed.v1.exceptions.ExposedSQLException
import org.jetbrains.exposed.v1.jdbc.deleteWhere
import org.jetbrains.exposed.v1.jdbc.insert
import org.jetbrains.exposed.v1.jdbc.selectAll
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

private const val UNIQUE_VIOLATION_STATE = "23505"
private val REFERENCE_VIOLATION_STATES = setOf("23001", "23503")

@OptIn(ExperimentalUuidApi::class)
class PersonRoleRepository {
    fun findByPersonId(personId: Uuid): List<PersonRoleModel> = transaction {
        requirePersonExists(personId)
        findByPersonIds(listOf(personId))[personId].orEmpty()
    }

    fun findByPersonIds(personIds: Collection<Uuid>): Map<Uuid, List<PersonRoleModel>> = transaction {
        PersonRoleTable
            .innerJoin(RoleTable)
            .innerJoin(AreaTable)
            .selectAll()
            .where { PersonRoleTable.personId inList personIds }
            .orderBy(AreaTable.name)
            .orderBy(RoleTable.name)
            .groupBy({ it[PersonRoleTable.personId].value }, { it.toPersonRole() })
    }

    fun findAreaIdsOfChangedRoles(personId: Uuid, request: PersonRolesRequest): Set<Uuid> = transaction {
        requirePersonExists(personId)
        val currentRoleIds = PersonRoleTable.selectAll()
            .where { PersonRoleTable.personId eq personId }
            .map { it[PersonRoleTable.roleId].value }
            .toSet()
        val requestedRoleIds = request.roleIds.toSet()
        val changedRoleIds = (currentRoleIds - requestedRoleIds) + (requestedRoleIds - currentRoleIds)
        RoleTable.selectAll()
            .where { RoleTable.id inList changedRoleIds }
            .map { it[RoleTable.areaId].value }
            .toSet()
    }

    fun replace(personId: Uuid, request: PersonRolesRequest): List<PersonRoleModel> = transaction {
        requirePersonExists(personId)
        val roleIds = request.roleIds.toSet()
        requireRolesExist(roleIds)

        PersonRoleTable.deleteWhere {
            (PersonRoleTable.personId eq personId) and (PersonRoleTable.roleId notInList roleIds)
        }
        val alreadyAssigned = PersonRoleTable.selectAll()
            .where { PersonRoleTable.personId eq personId }
            .map { it[PersonRoleTable.roleId].value }
            .toSet()
        try {
            (roleIds - alreadyAssigned).forEach { newRoleId ->
                PersonRoleTable.insert {
                    it[this.personId] = EntityID(personId, PersonTable)
                    it[roleId] = EntityID(newRoleId, RoleTable)
                }
            }
        } catch (exception: ExposedSQLException) {
            throw when (exception.sqlState) {
                UNIQUE_VIOLATION_STATE -> ConflictException("Roles of person $personId were changed concurrently.")

                in REFERENCE_VIOLATION_STATES ->
                    InvalidRequestException("Person $personId or one of the roles no longer exists.")

                else -> exception
            }
        }
        findByPersonIds(listOf(personId))[personId].orEmpty()
    }

    private fun requirePersonExists(personId: Uuid) {
        if (PersonTable.selectAll().where { PersonTable.id eq personId }.empty()) {
            throw EntityNotFoundException("Person", personId)
        }
    }

    private fun requireRolesExist(roleIds: Set<Uuid>) {
        val existingRoleIds = RoleTable.selectAll()
            .where { RoleTable.id inList roleIds }
            .map { it[RoleTable.id].value }
            .toSet()
        val unknownRoleIds = roleIds - existingRoleIds
        if (unknownRoleIds.isNotEmpty()) throw InvalidRequestException("Unknown roles: $unknownRoleIds.")
    }

    private fun ResultRow.toPersonRole(): PersonRoleModel = PersonRoleModel(
        id = this[RoleTable.id].value,
        name = this[RoleTable.name],
        area = PersonRoleAreaModel(id = this[AreaTable.id].value, name = this[AreaTable.name]),
    )
}
