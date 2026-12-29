@file:OptIn(kotlin.uuid.ExperimentalUuidApi::class)

package app.nehemia.ministry

import app.nehemia.core.Controller
import app.nehemia.core.describeJson
import app.nehemia.core.requirePlanningPermission
import io.ktor.http.*
import io.ktor.server.request.*
import io.ktor.server.resources.delete
import io.ktor.server.resources.get
import io.ktor.server.resources.post
import io.ktor.server.resources.put
import io.ktor.server.response.*
import io.ktor.server.routing.Route
import io.ktor.utils.io.ExperimentalKtorApi
import org.koin.core.component.KoinComponent

@OptIn(ExperimentalKtorApi::class)
class RoleController(private val roleRepository: RoleRepository) :
    KoinComponent,
    Controller {
    override fun registerRoutes(route: Route) {
        route.apply {
            get<Ministries.Ministry.Roles> { roles ->
                call.respond(roleRepository.findByMinistryId(roles.ministry.id))
            }.describeJson<List<RoleModel>>("listRoles", HttpStatusCode.NotFound)
            post<Ministries.Ministry.Roles> { roles ->
                call.requirePlanningPermission(roles.ministry.id)
                val createdRole = roleRepository.create(roles.ministry.id, call.receive<RoleRequest>())
                call.respond(createdRole)
            }.describeJson<RoleRequest, RoleModel>(
                "createRole",
                HttpStatusCode.NotFound,
                HttpStatusCode.Conflict,
            )
            put<Ministries.Ministry.Roles.Role> { role ->
                call.requirePlanningPermission(role.roles.ministry.id)
                val updatedRole = roleRepository.update(
                    role.roles.ministry.id,
                    role.roleId,
                    call.receive<RoleRequest>(),
                )
                call.respond(updatedRole)
            }.describeJson<RoleRequest, RoleModel>(
                "updateRole",
                HttpStatusCode.NotFound,
                HttpStatusCode.Conflict,
            )
            delete<Ministries.Ministry.Roles.Role> { role ->
                call.requirePlanningPermission(role.roles.ministry.id)
                val isDeleted = roleRepository.delete(role.roles.ministry.id, role.roleId)
                call.respond(mapOf("isDeleted" to isDeleted))
            }.describeJson<Map<String, Boolean>>("deleteRole", HttpStatusCode.Conflict)
        }
    }
}
