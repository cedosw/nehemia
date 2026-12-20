@file:OptIn(ExperimentalUuidApi::class)

package de.fegsb.user

import org.jetbrains.exposed.v1.core.eq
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
}
