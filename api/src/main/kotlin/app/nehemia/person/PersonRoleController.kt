package app.nehemia.person

import app.nehemia.core.Controller
import app.nehemia.core.describeJson
import app.nehemia.core.requirePlanningPermission
import io.ktor.http.*
import io.ktor.server.request.*
import io.ktor.server.resources.get
import io.ktor.server.resources.put
import io.ktor.server.response.*
import io.ktor.server.routing.Route
import io.ktor.utils.io.ExperimentalKtorApi
import org.koin.core.component.KoinComponent

@OptIn(ExperimentalKtorApi::class)
class PersonRoleController(private val personRoleRepository: PersonRoleRepository) :
    KoinComponent,
    Controller {
    override fun registerRoutes(route: Route) {
        route.apply {
            get<Persons.Person.Roles> { roles ->
                call.respond(personRoleRepository.findByPersonId(roles.person.id))
            }.describeJson<List<PersonRoleModel>>("listPersonRoles", HttpStatusCode.NotFound)
            put<Persons.Person.Roles> { roles ->
                val replaced = personRoleRepository.replace(
                    roles.person.id,
                    call.receive<PersonRolesRequest>(),
                ) { ministryIds ->
                    ministryIds.forEach { call.requirePlanningPermission(it) }
                }
                call.respond(replaced)
            }.describeJson<PersonRolesRequest, List<PersonRoleModel>>(
                "replacePersonRoles",
                HttpStatusCode.NotFound,
            )
        }
    }
}
