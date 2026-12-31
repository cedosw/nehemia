package app.nehemia.calendar

import app.nehemia.user.EffectivePermissions
import app.nehemia.user.SetupAdmin
import app.nehemia.user.UserRepository
import app.nehemia.user.UserStatus
import kotlin.uuid.Uuid

class CalendarAudience(
    private val userRepository: UserRepository,
    private val effectivePermissions: EffectivePermissions,
    private val setupAdmin: SetupAdmin,
) {
    fun maySeeEvents(userId: Uuid): Boolean {
        val user = userRepository.findById(userId) ?: return false
        // Ohne Token gibt es keine bestätigte E-Mail, deshalb steht die verknüpfte Anmeldung dafür.
        val isAdminBySetup = setupAdmin.isLinkedTo(user)
        return user.status == UserStatus.ACTIVE &&
            effectivePermissions.of(userId, isAdminBySetup).hasAnyPermission()
    }
}
