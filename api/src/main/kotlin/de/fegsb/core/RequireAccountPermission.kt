@file:OptIn(ExperimentalUuidApi::class)

package de.fegsb.core

import io.ktor.server.application.*
import io.ktor.server.auth.*
import io.ktor.util.*
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

private val AuthenticatedUserKey = AttributeKey<AuthenticatedUser>("AuthenticatedUser")

val RequireAccountPermission = createRouteScopedPlugin("RequireAccountPermission", ::RequireAccountPermissionConfig) {
    val accountResolver = pluginConfig.accountResolver
    on(AuthenticationChecked) { call ->
        val identity = call.principal<TokenIdentity>() ?: return@on
        val user = accountResolver.resolve(identity)
        if (!user.hasAnyPermission()) {
            throw ForbiddenException(ProblemCode.KEINE_BERECHTIGUNG, "The account has no permission.")
        }
        call.attributes.put(AuthenticatedUserKey, user)
    }
}

fun ApplicationCall.requirePlanningPermission(areaId: Uuid) {
    val user = attributes[AuthenticatedUserKey]
    if (!user.mayPlan(areaId)) {
        throw ForbiddenException(ProblemCode.KEINE_BERECHTIGUNG, "The account may not plan area $areaId.")
    }
}

fun ApplicationCall.requirePlanningPermissionInAnyOf(areaIds: Collection<Uuid>) {
    if (!attributes[AuthenticatedUserKey].mayPlanAnyOf(areaIds)) {
        throw ForbiddenException(ProblemCode.KEINE_BERECHTIGUNG, "The account may plan none of the areas $areaIds.")
    }
}

fun ApplicationCall.requireAllPermissions() {
    if (!attributes[AuthenticatedUserKey].mayManageUsers()) {
        throw ForbiddenException(ProblemCode.KEINE_BERECHTIGUNG, "The account does not have all permissions.")
    }
}

fun ApplicationCall.mayPlan(areaId: Uuid): Boolean = attributes[AuthenticatedUserKey].mayPlan(areaId)

fun ApplicationCall.authenticatedUserId(): Uuid =
    attributes[AuthenticatedUserKey].userId ?: error("An authenticated account with permissions has a user.")
