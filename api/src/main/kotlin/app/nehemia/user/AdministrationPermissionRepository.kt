@file:OptIn(ExperimentalUuidApi::class)

package app.nehemia.user

import org.jetbrains.exposed.v1.core.dao.id.EntityID
import org.jetbrains.exposed.v1.core.eq
import org.jetbrains.exposed.v1.jdbc.deleteWhere
import org.jetbrains.exposed.v1.jdbc.insert
import org.jetbrains.exposed.v1.jdbc.selectAll
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

class AdministrationPermissionRepository {
    fun isGrantedTo(userId: Uuid): Boolean = transaction {
        !AdministrationPermissionTable.selectAll().where { AdministrationPermissionTable.userId eq userId }.empty()
    }

    fun replace(userId: Uuid, isGranted: Boolean): Unit = transaction {
        if (!isGranted) {
            AdministrationPermissionTable.deleteWhere { AdministrationPermissionTable.userId eq userId }
        } else if (!isGrantedTo(userId)) {
            AdministrationPermissionTable.insert {
                it[AdministrationPermissionTable.userId] = EntityID(userId, UserTable)
            }
        }
    }
}
