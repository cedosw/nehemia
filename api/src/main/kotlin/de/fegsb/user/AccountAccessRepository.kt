@file:OptIn(ExperimentalUuidApi::class)

package de.fegsb.user

import de.fegsb.core.ConflictException
import de.fegsb.core.ProblemCode
import de.fegsb.core.ProblemException
import de.fegsb.core.db.UNIQUE_VIOLATION_STATE
import org.jetbrains.exposed.v1.core.and
import org.jetbrains.exposed.v1.core.eq
import org.jetbrains.exposed.v1.core.inList
import org.jetbrains.exposed.v1.core.isNull
import org.jetbrains.exposed.v1.exceptions.ExposedSQLException
import org.jetbrains.exposed.v1.jdbc.selectAll
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import org.jetbrains.exposed.v1.jdbc.update
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

class AccountAccessRepository {
    fun isBound(accountId: Uuid): Boolean = transaction {
        !UserTable.selectAll().where { UserTable.keycloakId eq accountId }.empty()
    }

    fun hasStoredPermission(userId: Uuid): Boolean = transaction {
        !PlanningPermissionTable.selectAll().where { PlanningPermissionTable.userId eq userId }.empty() ||
            !AdministrationPermissionTable.selectAll().where { AdministrationPermissionTable.userId eq userId }.empty()
    }

    fun bind(userId: Uuid, accountId: Uuid) {
        try {
            transaction {
                val boundRows = UserTable.update(
                    where = {
                        (UserTable.id eq userId) and UserTable.keycloakId.isNull() and
                            (UserTable.status inList UserStatus.entries.filterNot { it.isBlocked })
                    },
                ) { it[keycloakId] = accountId }
                if (boundRows == 0) requireBoundBySignIn(userId, accountId)
            }
        } catch (exception: ExposedSQLException) {
            if (exception.sqlState != UNIQUE_VIOLATION_STATE) throw exception
            throw ProblemException(
                ProblemCode.KONTOZUGANG_ANDERWEITIG_VERGEBEN,
                "The account belongs to another user.",
            )
        }
    }

    // Die erste Anmeldung kann das Konto seit dem Anlegen schon selbst gebunden haben.
    private fun requireBoundBySignIn(userId: Uuid, accountId: Uuid) {
        val isAlreadyBound = !UserTable.selectAll()
            .where { (UserTable.id eq userId) and (UserTable.keycloakId eq accountId) }
            .empty()
        if (!isAlreadyBound) throw ConflictException("The user has changed in the meantime.")
    }
}
