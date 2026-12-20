package de.fegsb.user

import de.fegsb.core.AccountResolver
import de.fegsb.core.AuthenticatedUser
import de.fegsb.core.ForbiddenException
import de.fegsb.core.ProblemCode
import de.fegsb.core.TokenIdentity

class UserAccountResolver(
    private val userRepository: UserRepository,
    private val planningPermissionRepository: PlanningPermissionRepository,
    private val adminEmail: String?,
) : AccountResolver {
    override fun resolve(identity: TokenIdentity): AuthenticatedUser {
        val isAdmin =
            !adminEmail.isNullOrBlank() && identity.isEmailVerified &&
                identity.email.equals(adminEmail, ignoreCase = true)
        val user = userRepository.signInWithAccount(identity, isAdmin = isAdmin)
            ?: return AuthenticatedUser(userId = null, plannableMinistryIds = emptySet(), hasAllPermissions = false)

        if (user.status.isBlocked) {
            throw ForbiddenException(ProblemCode.NUTZER_GESPERRT, "The user is locked.")
        }

        return AuthenticatedUser(
            userId = user.id,
            plannableMinistryIds = planningPermissionRepository.findPlannableMinistryIds(user.id),
            hasAllPermissions = isAdmin,
        )
    }
}
