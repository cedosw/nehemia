@file:OptIn(kotlin.uuid.ExperimentalUuidApi::class)

package de.fegsb.user

import de.fegsb.core.EntityNotFoundException
import de.fegsb.person.PersonTable
import org.jetbrains.exposed.v1.core.ResultRow
import org.jetbrains.exposed.v1.core.dao.id.EntityID
import org.jetbrains.exposed.v1.core.eq
import org.jetbrains.exposed.v1.core.statements.UpdateBuilder
import org.jetbrains.exposed.v1.jdbc.deleteWhere
import org.jetbrains.exposed.v1.jdbc.insertAndGetId
import org.jetbrains.exposed.v1.jdbc.selectAll
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import org.jetbrains.exposed.v1.jdbc.update
import kotlin.uuid.Uuid

class UserRepository {
    fun findAll(): List<UserModel> = transaction {
        UserTable.selectAll().map { it.toUser() }
    }

    fun findById(id: Uuid): UserModel? = transaction {
        UserTable.selectAll()
            .where { UserTable.id eq id }
            .map { it.toUser() }
            .firstOrNull()
    }

    fun findByPersonId(personId: Uuid): UserModel? = transaction {
        UserTable.selectAll()
            .where { UserTable.personId eq personId }
            .map { it.toUser() }
            .firstOrNull()
    }

    fun create(userRequest: UserRequest): UserModel = transaction {
        val insertedId = UserTable.insertAndGetId {
            mapRequestToStatement(it, userRequest)
            it[keycloakId] = Uuid.random()
        }
        findById(insertedId.value) ?: error("User not found after insert.")
    }

    fun update(id: Uuid, userRequest: UserRequest): UserModel = transaction {
        val updatedRows = UserTable.update(
            where = { UserTable.id eq id },
        ) { mapRequestToStatement(it, userRequest) }
        if (updatedRows == 0) throw EntityNotFoundException("User", id)

        findById(id) ?: error("User not found after update.")
    }

    fun deleteById(id: Uuid): Boolean = transaction {
        val deletedRows = UserTable.deleteWhere { UserTable.id eq id }
        deletedRows == 1
    }

    private fun UserTable.mapRequestToStatement(statement: UpdateBuilder<*>, userRequest: UserRequest) {
        statement[personId] = EntityID(userRequest.personId, PersonTable)
        statement[email] = userRequest.email
        statement[status] = userRequest.status
    }

    private fun ResultRow.toUser(): UserModel = UserModel(
        id = this[UserTable.id].value,
        keycloakId = this[UserTable.keycloakId],
        personId = this[UserTable.personId].value,
        email = this[UserTable.email],
        status = this[UserTable.status],
        createdAt = this[UserTable.createdAt],
        updatedAt = this[UserTable.updatedAt],
    )
}
