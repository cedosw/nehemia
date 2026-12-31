package app.nehemia.user

import app.nehemia.core.AccountResolver
import app.nehemia.core.AuthenticatedUser
import app.nehemia.core.ForbiddenException
import app.nehemia.core.ProblemCode
import app.nehemia.core.TokenIdentity

class UserAccountResolver(
    private val userRepository: UserRepository,
    private val effectivePermissions: EffectivePermissions,
    private val setupAdmin: SetupAdmin,
) : AccountResolver {
    override fun resolve(identity: TokenIdentity): AuthenticatedUser {
        val isAdminBySetup = identity.isEmailVerified && setupAdmin.hasEmail(identity.email)
        val user = userRepository.signInWithAccount(identity, isAdminBySetup = isAdminBySetup)
            ?: return AuthenticatedUser(userId = null, plannableMinistryIds = emptySet(), hasAllPermissions = false)

        if (user.status.isBlocked) {
            throw ForbiddenException(ProblemCode.NUTZER_GESPERRT, "The user is locked.")
        }

        return effectivePermissions.of(user.id, isAdminBySetup)
    }
}
