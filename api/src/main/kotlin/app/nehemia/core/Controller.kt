package app.nehemia.core

import io.ktor.server.routing.*

interface Controller {
    val authentication: String get() = ACCOUNT_AUTHENTICATION

    val requireAnyPermission: Boolean get() = true

    fun registerRoutes(route: Route)
}
