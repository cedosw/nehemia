package app.nehemia.user

import app.nehemia.core.AccountResolver
import app.nehemia.core.AuthenticatedUser
import app.nehemia.core.ForbiddenException
import app.nehemia.core.ProblemCode
import app.nehemia.core.TokenIdentity

class UserAccountResolver(
    private val userRepository: UserRepository,
    private val planningPermissionRepository: PlanningPermissionRepository,
    private val administrationPermissionRepository: AdministrationPermissionRepository,
    private val setupAdmin: SetupAdmin,
) : AccountResolver {
    override fun resolve(identity: TokenIdentity): AuthenticatedUser {
        val isAdminBySetup = identity.isEmailVerified && setupAdmin.hasEmail(identity.email)
        val user = userRepository.signInWithAccount(identity, isAdminBySetup = isAdminBySetup)
            ?: return AuthenticatedUser(userId = null, plannableMinistryIds = emptySet(), hasAllPermissions = false)

        if (user.status.isBlocked) {
            throw ForbiddenException(ProblemCode.NUTZER_GESPERRT, "The user is locked.")
        }

        return AuthenticatedUser(
            userId = user.id,
            plannableMinistryIds = planningPermissionRepository.findPlannableMinistryIds(user.id),
            hasAllPermissions = isAdminBySetup || administrationPermissionRepository.isGrantedTo(user.id),
        )
    }
}
