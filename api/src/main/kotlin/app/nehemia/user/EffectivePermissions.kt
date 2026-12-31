package app.nehemia.user

import app.nehemia.core.AuthenticatedUser
import kotlin.uuid.Uuid

class EffectivePermissions(
    private val planningPermissionRepository: PlanningPermissionRepository,
    private val administrationPermissionRepository: AdministrationPermissionRepository,
) {
    fun of(userId: Uuid, isAdminBySetup: Boolean): AuthenticatedUser = AuthenticatedUser(
        userId = userId,
        plannableMinistryIds = planningPermissionRepository.findPlannableMinistryIds(userId),
        hasAllPermissions = isAdminBySetup || administrationPermissionRepository.isGrantedTo(userId),
    )
}
