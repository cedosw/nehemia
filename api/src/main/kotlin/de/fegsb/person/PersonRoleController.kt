package de.fegsb.person

import de.fegsb.core.Controller
import de.fegsb.core.describeJson
import de.fegsb.core.requirePlanningPermission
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
                val request = call.receive<PersonRolesRequest>()
                personRoleRepository.findAreaIdsOfChangedRoles(roles.person.id, request)
                    .forEach { call.requirePlanningPermission(it) }
                val replaced = personRoleRepository.replace(roles.person.id, request)
                call.respond(replaced)
            }.describeJson<PersonRolesRequest, List<PersonRoleModel>>(
                "replacePersonRoles",
                HttpStatusCode.NotFound,
            )
        }
    }
}
