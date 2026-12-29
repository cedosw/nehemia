@file:OptIn(ExperimentalUuidApi::class)

package app.nehemia.user

import app.nehemia.core.Controller
import app.nehemia.core.authenticatedUserId
import app.nehemia.core.describeJson
import app.nehemia.core.requireAllPermissions
import io.ktor.http.*
import io.ktor.server.request.*
import io.ktor.server.resources.get
import io.ktor.server.resources.put
import io.ktor.server.response.*
import io.ktor.server.routing.Route
import io.ktor.utils.io.ExperimentalKtorApi
import org.koin.core.component.KoinComponent
import kotlin.uuid.ExperimentalUuidApi

@OptIn(ExperimentalKtorApi::class)
class PersonPermissionController(private val personPermissionRepository: PersonPermissionRepository) :
    KoinComponent,
    Controller {
    override fun registerRoutes(route: Route) {
        route.apply {
            get<PersonPermissions> { permissions ->
                call.requireAllPermissions()
                call.respond(
                    personPermissionRepository.findByPersonId(permissions.personId, call.authenticatedUserId()),
                )
            }.describeJson<PersonPermissionsModel>("getPersonPermissions", HttpStatusCode.NotFound)
            put<PersonPermissions> { permissions ->
                call.requireAllPermissions()
                val replaced = personPermissionRepository.replace(
                    permissions.personId,
                    call.receive<PersonPermissionsRequest>(),
                    call.authenticatedUserId(),
                )
                call.respond(replaced)
            }.describeJson<PersonPermissionsRequest, PersonPermissionsModel>(
                "replacePersonPermissions",
                HttpStatusCode.NotFound,
                HttpStatusCode.Conflict,
            )
        }
    }
}
