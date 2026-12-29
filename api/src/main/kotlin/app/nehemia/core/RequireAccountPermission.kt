@file:OptIn(ExperimentalUuidApi::class)

package app.nehemia.core

import io.ktor.server.application.*
import io.ktor.server.auth.*
import io.ktor.util.*
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

private val AuthenticatedUserKey = AttributeKey<AuthenticatedUser>("AuthenticatedUser")

val RequireAccountPermission = createRouteScopedPlugin("RequireAccountPermission", ::RequireAccountPermissionConfig) {
    val accountResolver = pluginConfig.accountResolver
    val requireAnyPermission = pluginConfig.requireAnyPermission
    on(AuthenticationChecked) { call ->
        val identity = call.principal<TokenIdentity>() ?: return@on
        val user = accountResolver.resolve(identity)
        if (requireAnyPermission && !user.hasAnyPermission()) {
            throw ForbiddenException(ProblemCode.KEINE_BERECHTIGUNG, "The account has no permission.")
        }
        call.attributes.put(AuthenticatedUserKey, user)
    }
}

fun ApplicationCall.requirePlanningPermission(ministryId: Uuid) {
    val user = attributes[AuthenticatedUserKey]
    if (!user.mayPlan(ministryId)) {
        throw ForbiddenException(ProblemCode.KEINE_BERECHTIGUNG, "The account may not plan ministry $ministryId.")
    }
}

fun ApplicationCall.requirePlanningPermissionInAnyOf(ministryIds: Collection<Uuid>) {
    if (!attributes[AuthenticatedUserKey].mayPlanAnyOf(ministryIds)) {
        throw ForbiddenException(
            ProblemCode.KEINE_BERECHTIGUNG,
            "The account may plan none of the ministries $ministryIds.",
        )
    }
}

fun ApplicationCall.requireAllPermissions() {
    if (!attributes[AuthenticatedUserKey].mayManageUsers()) {
        throw ForbiddenException(ProblemCode.KEINE_BERECHTIGUNG, "The account does not have all permissions.")
    }
}

fun ApplicationCall.mayManageUsers(): Boolean = attributes[AuthenticatedUserKey].mayManageUsers()

fun ApplicationCall.mayPlan(ministryId: Uuid): Boolean = attributes[AuthenticatedUserKey].mayPlan(ministryId)

fun ApplicationCall.authenticatedUserId(): Uuid =
    attributes[AuthenticatedUserKey].userId ?: error("An authenticated account with permissions has a user.")
