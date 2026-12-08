package de.fegsb.core

import io.ktor.server.routing.*

interface Controller {
    fun registerRoutes(route: Route)
}
