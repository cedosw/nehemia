@file:OptIn(ExperimentalUuidApi::class)

package app.nehemia.user

import app.nehemia.ministry.MinistryTable
import org.jetbrains.exposed.v1.core.and
import org.jetbrains.exposed.v1.core.dao.id.EntityID
import org.jetbrains.exposed.v1.core.eq
import org.jetbrains.exposed.v1.core.inList
import org.jetbrains.exposed.v1.jdbc.batchInsert
import org.jetbrains.exposed.v1.jdbc.deleteWhere
import org.jetbrains.exposed.v1.jdbc.selectAll
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

class PlanningPermissionRepository {
    fun findPlannableMinistryIds(userId: Uuid): Set<Uuid> = transaction {
        PlanningPermissionTable.selectAll()
            .where { PlanningPermissionTable.userId eq userId }
            .map { it[PlanningPermissionTable.ministryId].value }
            .toSet()
    }

    fun replace(userId: Uuid, ministryIds: Set<Uuid>): Unit = transaction {
        val grantedMinistryIds = findPlannableMinistryIds(userId)
        PlanningPermissionTable.deleteWhere {
            (PlanningPermissionTable.userId eq userId) and
                (PlanningPermissionTable.ministryId inList (grantedMinistryIds - ministryIds))
        }
        PlanningPermissionTable.batchInsert(ministryIds - grantedMinistryIds) { ministryId ->
            this[PlanningPermissionTable.userId] = EntityID(userId, UserTable)
            this[PlanningPermissionTable.ministryId] = EntityID(ministryId, MinistryTable)
        }
    }
}
