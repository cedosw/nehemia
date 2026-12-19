package de.fegsb.user

import de.fegsb.core.ForbiddenException
import de.fegsb.core.LinkIdentity
import de.fegsb.core.LinkResolver
import de.fegsb.core.LinkToken
import de.fegsb.core.ProblemCode

class UserLinkResolver(private val personalLinkRepository: PersonalLinkRepository) : LinkResolver {
    override fun resolve(token: LinkToken): LinkIdentity? {
        val user = personalLinkRepository.resolveAndActivate(token.value) ?: return null
        if (user.status.isBlocked) {
            throw ForbiddenException(ProblemCode.NUTZER_GESPERRT, "The user is locked.")
        }
        return LinkIdentity(userId = user.id, personId = user.personId)
    }

    override fun isValidToken(token: LinkToken): Boolean = personalLinkRepository.isValidToken(token.value)
}
