package de.fegsb.core

import io.ktor.server.application.*
import io.ktor.server.auth.*
import io.ktor.server.resources.*
import io.ktor.server.routing.*
import org.koin.ktor.ext.getKoin

fun Application.configureRouting() {
    install(Resources)

    val controllers: List<Controller> = getKoin().getAll<Controller>()

    val accountResolver: AccountResolver = getKoin().get()

    routing {
        route("/api") {
            route("/v1") {
                authenticate(ACCOUNT_AUTHENTICATION) {
                    install(RequireAccountPermission) { this.accountResolver = accountResolver }
                    controllers.forEach {
                        it.registerRoutes(this)
                    }
                }
            }
        }
    }
}
