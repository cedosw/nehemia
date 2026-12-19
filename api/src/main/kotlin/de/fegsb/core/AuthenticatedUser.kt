@file:OptIn(ExperimentalUuidApi::class)

package de.fegsb.core

import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

class AuthenticatedUser(
    val userId: Uuid?,
    private val plannableAreaIds: Set<Uuid>,
    private val hasAllPermissions: Boolean,
) {
    fun hasAnyPermission(): Boolean = hasAllPermissions || plannableAreaIds.isNotEmpty()

    fun mayManageUsers(): Boolean = hasAllPermissions

    fun mayPlan(areaId: Uuid): Boolean = hasAllPermissions || areaId in plannableAreaIds

    fun mayPlanAnyOf(areaIds: Collection<Uuid>): Boolean = hasAllPermissions || areaIds.any { it in plannableAreaIds }
}
