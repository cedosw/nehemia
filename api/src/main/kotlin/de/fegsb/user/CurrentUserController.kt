package de.fegsb.user

import de.fegsb.core.Controller
import de.fegsb.core.describeJson
import de.fegsb.core.mayManageUsers
import io.ktor.server.resources.get
import io.ktor.server.response.*
import io.ktor.server.routing.Route
import io.ktor.server.routing.openapi.describe
import io.ktor.utils.io.ExperimentalKtorApi
import org.koin.core.component.KoinComponent

@OptIn(ExperimentalKtorApi::class)
class CurrentUserController :
    KoinComponent,
    Controller {
    override val requireAnyPermission = false

    override fun registerRoutes(route: Route) {
        route.get<CurrentUser> {
            call.respond(CurrentUserModel(mayManageUsers = call.mayManageUsers()))
        }.describeJson<CurrentUserModel>("getCurrentUser")
            .describe {
                description = "Whether the user may manage users, only for showing or hiding controls in the " +
                    "interface. The API checks the permission itself on every call."
            }
    }
}
