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
class AccountController :
    KoinComponent,
    Controller {
    override val requiresAnyPermission = false

    override fun registerRoutes(route: Route) {
        route.get<Account> {
            call.respond(AccountModel(mayManageUsers = call.mayManageUsers()))
        }.describeJson<AccountModel>("getAccount")
            .describe {
                description = "Whether the account may manage users, only for showing or hiding controls in the " +
                    "interface. The API checks the permission itself on every call."
            }
    }
}
