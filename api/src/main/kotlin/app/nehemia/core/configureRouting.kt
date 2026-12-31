package app.nehemia.core

import io.ktor.server.application.*
import io.ktor.server.auth.*
import io.ktor.server.resources.*
import io.ktor.server.routing.*
import org.koin.ktor.ext.getKoin

fun Application.configureRouting() {
    install(Resources)

    val controllers: List<Controller> = getKoin().getAll<Controller>()

    val accountResolver: AccountResolver = getKoin().get()
    val linkResolver: LinkResolver = getKoin().get()

    routing {
        route("/api") {
            route("/v1") {
                registerAccountControllers(controllers, accountResolver, requireAnyPermission = true)
                registerAccountControllers(controllers, accountResolver, requireAnyPermission = false)
                controllers.filter { it.authentication == NO_AUTHENTICATION }.forEach { it.registerRoutes(this) }
                authenticate(LINK_AUTHENTICATION) {
                    install(RequireLink) { this.linkResolver = linkResolver }
                    controllers.filter { it.authentication == LINK_AUTHENTICATION }.forEach {
                        it.registerRoutes(this)
                    }
                }
            }
        }
    }
}

private fun Route.registerAccountControllers(
    controllers: List<Controller>,
    accountResolver: AccountResolver,
    requireAnyPermission: Boolean,
) {
    authenticate(ACCOUNT_AUTHENTICATION) {
        install(RequireAccountPermission) {
            this.accountResolver = accountResolver
            this.requireAnyPermission = requireAnyPermission
        }
        controllers
            .filter { it.authentication == ACCOUNT_AUTHENTICATION }
            .filter { it.requireAnyPermission == requireAnyPermission }
            .forEach { it.registerRoutes(this) }
    }
}
