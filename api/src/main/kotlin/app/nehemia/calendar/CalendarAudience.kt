package app.nehemia.calendar

import app.nehemia.user.AdministrationPermissionRepository
import app.nehemia.user.PlanningPermissionRepository
import app.nehemia.user.SetupAdmin
import app.nehemia.user.UserRepository
import app.nehemia.user.UserStatus
import kotlin.uuid.Uuid

class CalendarAudience(
    private val userRepository: UserRepository,
    private val planningPermissionRepository: PlanningPermissionRepository,
    private val administrationPermissionRepository: AdministrationPermissionRepository,
    private val setupAdmin: SetupAdmin,
) {
    fun maySeeEvents(userId: Uuid): Boolean {
        val user = userRepository.findById(userId) ?: return false
        return user.status == UserStatus.ACTIVE &&
            (
                administrationPermissionRepository.isGrantedTo(userId) ||
                    planningPermissionRepository.findPlannableMinistryIds(userId).isNotEmpty() ||
                    (user.keycloakId != null && setupAdmin.hasEmail(user.email))
                )
    }
}
