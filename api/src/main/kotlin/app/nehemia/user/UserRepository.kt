@file:OptIn(kotlin.uuid.ExperimentalUuidApi::class)

package app.nehemia.user

import app.nehemia.core.EntityNotFoundException
import app.nehemia.core.InvalidRequestException
import app.nehemia.core.TokenIdentity
import app.nehemia.core.db.UNIQUE_VIOLATION_STATE
import app.nehemia.person.PersonRepository
import app.nehemia.person.PersonRequest
import app.nehemia.person.PersonTable
import org.jetbrains.exposed.v1.core.ResultRow
import org.jetbrains.exposed.v1.core.and
import org.jetbrains.exposed.v1.core.dao.id.EntityID
import org.jetbrains.exposed.v1.core.eq
import org.jetbrains.exposed.v1.core.isNull
import org.jetbrains.exposed.v1.core.lowerCase
import org.jetbrains.exposed.v1.core.statements.UpdateBuilder
import org.jetbrains.exposed.v1.datetime.CurrentDateTime
import org.jetbrains.exposed.v1.exceptions.ExposedSQLException
import org.jetbrains.exposed.v1.jdbc.deleteWhere
import org.jetbrains.exposed.v1.jdbc.insertAndGetId
import org.jetbrains.exposed.v1.jdbc.selectAll
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import org.jetbrains.exposed.v1.jdbc.update
import kotlin.uuid.Uuid

class UserRepository(
    private val personRepository: PersonRepository,
    private val userArchivedListener: UserArchivedListener,
) {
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
        requirePersonExists(userRequest.personId)
        val insertedId = UserTable.insertAndGetId {
            mapRequestToStatement(it, userRequest)
        }
        findById(insertedId.value) ?: error("User not found after insert.")
    }

    fun signInWithAccount(identity: TokenIdentity, isAdminBySetup: Boolean): UserModel? {
        fun signInInTransaction(): UserModel? = transaction {
            val signedInUser = findByKeycloakId(identity.accountId)
                ?: bindOrRegisterAccount(identity, isAdminBySetup)

            signedInUser?.let { user ->
                if (user.status == UserStatus.INVITED) {
                    UserTable.update(where = { UserTable.id eq user.id }) { it[status] = UserStatus.ACTIVE }
                    findById(user.id) ?: error("User not found after sign-in.")
                } else {
                    user
                }
            }
        }

        return try {
            signInInTransaction()
        } catch (exception: ExposedSQLException) {
            if (exception.sqlState != UNIQUE_VIOLATION_STATE) throw exception
            signInInTransaction()
        }
    }

    fun update(id: Uuid, userRequest: UserRequest): UserModel = transaction {
        val existingUser = findById(id) ?: throw EntityNotFoundException("User", id)
        requirePersonExists(userRequest.personId)
        val isBeingArchived = userRequest.status == UserStatus.ARCHIVED && existingUser.status != UserStatus.ARCHIVED
        if (isBeingArchived) {
            revokeAccessesAndPermissions(id)
            userArchivedListener.onArchived(id)
        }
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

    private fun findByKeycloakId(keycloakId: Uuid): UserModel? = UserTable.selectAll()
        .where { UserTable.keycloakId eq keycloakId }
        .map { it.toUser() }
        .firstOrNull()

    private fun bindOrRegisterAccount(identity: TokenIdentity, isAdminBySetup: Boolean): UserModel? {
        val unboundUsers = if (identity.isEmailVerified) {
            UserTable.selectAll()
                .where { (UserTable.email.lowerCase() eq identity.email.lowercase()) and UserTable.keycloakId.isNull() }
                .map { it.toUser() }
        } else {
            emptyList()
        }
        // Familien teilen sich Adressen: Ein Nutzer ohne Berechtigung darf die Bindung nicht verhindern.
        val existingUser = unboundUsers.singleOrNull { hasStoredPermission(it.id) }
            ?: unboundUsers.singleOrNull()
        return when {
            // Eine gleichzeitige Anfrage kann den Nutzer seit der Abfrage in findByKeycloakId gebunden haben.
            existingUser == null && !isAdminBySetup -> findByKeycloakId(identity.accountId)

            existingUser == null -> {
                val person = personRepository.create(identity.toPersonRequest())
                val insertedId = UserTable.insertAndGetId {
                    it[keycloakId] = identity.accountId
                    it[personId] = EntityID(person.id, PersonTable)
                    it[email] = identity.email
                    it[status] = UserStatus.INVITED
                }
                findById(insertedId.value) ?: error("User not found after insert.")
            }

            existingUser.status.isBlocked -> existingUser

            isAdminBySetup || hasStoredPermission(existingUser.id) -> {
                val boundRows = UserTable.update(
                    where = { (UserTable.id eq existingUser.id) and UserTable.keycloakId.isNull() },
                ) { it[keycloakId] = identity.accountId }
                if (boundRows == 1) findById(existingUser.id) else findByKeycloakId(identity.accountId)
            }

            else -> null
        }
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

private fun revokeAccessesAndPermissions(userId: Uuid) {
    PersonalLinkTable.update(
        where = { (PersonalLinkTable.userId eq userId) and PersonalLinkTable.revokedAt.isNull() },
    ) { it[revokedAt] = CurrentDateTime }
    BoundDeviceTable.update(
        where = { (BoundDeviceTable.userId eq userId) and BoundDeviceTable.revokedAt.isNull() },
    ) { it[revokedAt] = CurrentDateTime }
    UserTable.update(where = { UserTable.id eq userId }) { it[keycloakId] = null }
    PlanningPermissionTable.deleteWhere { PlanningPermissionTable.userId eq userId }
    AdministrationPermissionTable.deleteWhere { AdministrationPermissionTable.userId eq userId }
}

private fun requirePersonExists(personId: Uuid) {
    val personExists = !PersonTable.selectAll().where { PersonTable.id eq personId }.empty()
    if (!personExists) throw InvalidRequestException("Person $personId does not exist.")
}

private fun TokenIdentity.toPersonRequest() = PersonRequest(
    firstName = givenName.orEmpty(),
    lastName = familyName.orEmpty(),
    emailAddresses = listOf(email),
)

internal fun hasStoredPermission(userId: Uuid): Boolean =
    !PlanningPermissionTable.selectAll().where { PlanningPermissionTable.userId eq userId }.empty() ||
        !AdministrationPermissionTable.selectAll().where { AdministrationPermissionTable.userId eq userId }.empty()
