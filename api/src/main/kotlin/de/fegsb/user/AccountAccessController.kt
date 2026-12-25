@file:OptIn(ExperimentalUuidApi::class)

package de.fegsb.user

import de.fegsb.core.Controller
import de.fegsb.core.authenticatedUserId
import de.fegsb.core.describeJson
import de.fegsb.core.requireAllPermissions
import io.ktor.http.*
import io.ktor.server.application.ApplicationCall
import io.ktor.server.resources.post
import io.ktor.server.response.*
import io.ktor.server.routing.Route
import io.ktor.utils.io.ExperimentalKtorApi
import kotlinx.coroutines.CoroutineDispatcher
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.koin.core.component.KoinComponent
import kotlin.uuid.ExperimentalUuidApi

@OptIn(ExperimentalKtorApi::class)
class AccountAccessController(
    private val accountAccessService: AccountAccessService,
    private val keycloakDispatcher: CoroutineDispatcher = Dispatchers.IO,
) : KoinComponent,
    Controller {
    override fun registerRoutes(route: Route) {
        route.apply {
            post<PersonAccountAccess> { access ->
                call.requireAllPermissions()
                val password = withContext(keycloakDispatcher) { accountAccessService.setUp(access.personId) }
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
                val password = withContext(keycloakDispatcher) {
                    accountAccessService.replacePassword(temporaryPassword.parent.personId, requestingUserId)
                }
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
