package de.fegsb.core

import io.ktor.server.routing.*

interface Controller {
    val authentication: String get() = ACCOUNT_AUTHENTICATION

    val requiresAnyPermission: Boolean get() = true

    fun registerRoutes(route: Route)
}
