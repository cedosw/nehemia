package app.nehemia.user

import app.nehemia.core.ForbiddenException
import app.nehemia.core.LinkIdentity
import app.nehemia.core.LinkResolver
import app.nehemia.core.LinkToken
import app.nehemia.core.ProblemCode
import app.nehemia.core.ProblemException

class UserLinkResolver(
    private val personalLinkRepository: PersonalLinkRepository,
    private val boundDeviceRepository: BoundDeviceRepository,
) : LinkResolver {
    override fun resolve(token: LinkToken): LinkIdentity? =
        if (DeviceToken.isDeviceToken(token.value)) resolveDevice(token) else resolveLink(token)

    override fun isValidToken(token: LinkToken): Boolean =
        personalLinkRepository.isValidToken(token.value) || boundDeviceRepository.resolve(token.value) != null

    private fun resolveLink(token: LinkToken): LinkIdentity? {
        val user = personalLinkRepository.resolveAndActivate(token.value) ?: return null
        requireNotBlocked(user)
        return LinkIdentity(userId = user.id, personId = user.personId)
    }

    private fun resolveDevice(token: LinkToken): LinkIdentity {
        val owner = boundDeviceRepository.resolve(token.value)
            ?: throw ProblemException(ProblemCode.GERAET_UNGUELTIG, "The device is unknown or revoked.")
        requireNotBlocked(owner.user)
        return LinkIdentity(userId = owner.user.id, personId = owner.user.personId, deviceId = owner.deviceId)
    }

    private fun requireNotBlocked(user: UserModel) {
        if (user.status.isBlocked) {
            throw ForbiddenException(ProblemCode.NUTZER_GESPERRT, "The user is locked.")
        }
    }
}
