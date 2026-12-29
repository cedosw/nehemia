@file:OptIn(ExperimentalUuidApi::class)

package app.nehemia.core

import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

class AuthenticatedUser(
    val userId: Uuid?,
    private val plannableMinistryIds: Set<Uuid>,
    private val hasAllPermissions: Boolean,
) {
    fun hasAnyPermission(): Boolean = hasAllPermissions || plannableMinistryIds.isNotEmpty()

    fun mayManageUsers(): Boolean = hasAllPermissions

    fun mayPlan(ministryId: Uuid): Boolean = hasAllPermissions || ministryId in plannableMinistryIds

    fun mayPlanAnyOf(ministryIds: Collection<Uuid>): Boolean =
        hasAllPermissions || ministryIds.any { it in plannableMinistryIds }
}
