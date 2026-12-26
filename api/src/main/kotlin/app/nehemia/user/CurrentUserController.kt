package app.nehemia.user

import app.nehemia.core.Controller
import app.nehemia.core.TokenIdentity
import app.nehemia.core.describeJson
import app.nehemia.core.mayManageUsers
import io.ktor.http.HttpStatusCode
import io.ktor.server.auth.principal
import io.ktor.server.resources.get
import io.ktor.server.response.*
import io.ktor.server.routing.Route
import io.ktor.server.routing.openapi.describe
import io.ktor.utils.io.ExperimentalKtorApi
import kotlinx.coroutines.CoroutineDispatcher
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.koin.core.component.KoinComponent
import kotlin.uuid.ExperimentalUuidApi

@OptIn(ExperimentalKtorApi::class, ExperimentalUuidApi::class)
class CurrentUserController(
    private val keycloakClient: KeycloakClient,
    private val keycloakDispatcher: CoroutineDispatcher = Dispatchers.IO,
) : KoinComponent,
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

        route.get<CurrentUserSecondFactors> {
            val accountId = checkNotNull(call.principal<TokenIdentity>()).accountId
            val secondFactors = withContext(keycloakDispatcher) { keycloakClient.signIn().findSecondFactors(accountId) }
            call.respond(secondFactors)
        }.describeJson<List<SecondFactorModel>>("listCurrentUserSecondFactors", HttpStatusCode.ServiceUnavailable)
            .describe {
                description = "Authenticator apps of the signed-in account. Needs an account access, but no permission."
            }
    }
}
