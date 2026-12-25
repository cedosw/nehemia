package de.fegsb.user

import de.fegsb.core.AccountResolver
import de.fegsb.core.AuthenticatedUser
import de.fegsb.core.ForbiddenException
import de.fegsb.core.ProblemCode
import de.fegsb.core.TokenIdentity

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
