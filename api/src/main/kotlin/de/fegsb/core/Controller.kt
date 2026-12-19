package de.fegsb.core

import io.ktor.server.routing.*

interface Controller {
    val authentication: String get() = ACCOUNT_AUTHENTICATION

    fun registerRoutes(route: Route)
}
