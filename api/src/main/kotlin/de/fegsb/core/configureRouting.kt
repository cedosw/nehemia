package de.fegsb.core

import io.ktor.server.application.*
import io.ktor.server.resources.*
import io.ktor.server.routing.*
import org.koin.ktor.ext.getKoin

fun Application.configureRouting() {
    install(Resources)

    val controllers: List<Controller> = getKoin().getAll<Controller>()

    routing {
        route("/api") {
            route("/v1") {
                controllers.forEach {
                    it.registerRoutes(this)
                }
            }
        }
    }
}
