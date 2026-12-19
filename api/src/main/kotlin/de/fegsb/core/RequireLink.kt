package de.fegsb.core

import io.ktor.server.application.*
import io.ktor.server.auth.*
import io.ktor.util.*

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
