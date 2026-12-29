@file:OptIn(ExperimentalUuidApi::class)

package app.nehemia.core

import io.ktor.server.application.*
import io.ktor.server.auth.*
import io.ktor.util.*
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

private val LinkIdentityKey = AttributeKey<LinkIdentity>("LinkIdentity")

val RequireLink = createRouteScopedPlugin("RequireLink", ::RequireLinkConfig) {
    val linkResolver = pluginConfig.linkResolver
    on(AuthenticationChecked) { call ->
        val token = call.principal<LinkToken>() ?: return@on
        val identity = linkResolver.resolve(token)
            ?: throw ProblemException(ProblemCode.LINK_UNGUELTIG, "The personal link is unknown or revoked.")
        call.attributes.put(LinkIdentityKey, identity)
    }
}

fun ApplicationCall.linkIdentity(): LinkIdentity = attributes[LinkIdentityKey]

fun ApplicationCall.requireLinkSignIn(): LinkIdentity = linkIdentity().also {
    if (it.deviceId != null) {
        throw ProblemException(ProblemCode.LINK_UNGUELTIG, "This endpoint needs the personal link, not a device token.")
    }
}

fun ApplicationCall.requireDevice(): Uuid = linkIdentity().deviceId
    ?: throw ProblemException(ProblemCode.GERAET_UNGUELTIG, "This endpoint needs a device token.")
