@file:OptIn(ExperimentalUuidApi::class)

package app.nehemia.user

import app.nehemia.core.Controller
import app.nehemia.core.authenticatedUserId
import app.nehemia.core.describeJson
import app.nehemia.core.requireAllPermissions
import io.ktor.http.*
import io.ktor.server.application.ApplicationCall
import io.ktor.server.resources.post
import io.ktor.server.response.*
import io.ktor.server.routing.Route
import io.ktor.utils.io.ExperimentalKtorApi
import org.koin.core.component.KoinComponent
import kotlin.uuid.ExperimentalUuidApi

@OptIn(ExperimentalKtorApi::class)
class AccountAccessController(private val accountAccessService: AccountAccessService) :
    KoinComponent,
    Controller {
    override fun registerRoutes(route: Route) {
        route.apply {
            post<PersonAccountAccess> { access ->
                call.requireAllPermissions()
                val password = accountAccessService.setUp(access.personId)
                call.forbidCaching()
                call.respond(password)
            }.describeJson<AccountAccessPasswordModel>(
                "createAccountAccess",
                HttpStatusCode.NotFound,
                HttpStatusCode.Conflict,
                HttpStatusCode.ServiceUnavailable,
            )
            post<PersonAccountAccess.TemporaryPassword> { temporaryPassword ->
                call.requireAllPermissions()
                val requestingUserId = call.authenticatedUserId()
                val password =
                    accountAccessService.replacePassword(temporaryPassword.parent.personId, requestingUserId)
                call.forbidCaching()
                call.respond(password)
            }.describeJson<AccountAccessPasswordModel>(
                "replaceTemporaryPassword",
                HttpStatusCode.NotFound,
                HttpStatusCode.Conflict,
                HttpStatusCode.ServiceUnavailable,
            )
        }
    }
}

private fun ApplicationCall.forbidCaching() = response.headers.append(HttpHeaders.CacheControl, "no-store")
