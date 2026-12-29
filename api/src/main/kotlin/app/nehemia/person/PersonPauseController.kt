package app.nehemia.person

import app.nehemia.core.Controller
import app.nehemia.core.describeJson
import app.nehemia.core.requirePlanningPermissionInAnyOf
import io.ktor.http.*
import io.ktor.openapi.*
import io.ktor.server.application.*
import io.ktor.server.request.*
import io.ktor.server.resources.delete
import io.ktor.server.resources.put
import io.ktor.server.response.*
import io.ktor.server.routing.Route
import io.ktor.server.routing.openapi.describe
import io.ktor.utils.io.ExperimentalKtorApi
import org.koin.core.component.KoinComponent
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

@OptIn(ExperimentalKtorApi::class, ExperimentalUuidApi::class)
class PersonPauseController(
    private val personPauseRepository: PersonPauseRepository,
    private val personRoleRepository: PersonRoleRepository,
) : KoinComponent,
    Controller {
    override fun registerRoutes(route: Route) {
        route.apply {
            put<Persons.Person.Pause> { pause ->
                requirePlanningPermissionForPauseOf(call, pause.person.id)
                val request = call.receive<PersonPauseRequest>().also { it.validate() }
                call.respond(personPauseRepository.pause(pause.person.id, request.until))
            }.describeJson<PersonPauseRequest, PersonModel>("pausePerson", HttpStatusCode.NotFound)
                .describe { description = "Responds with 400 if until is before today (Europe/Berlin)." }
            delete<Persons.Person.Pause> { pause ->
                requirePlanningPermissionForPauseOf(call, pause.person.id)
                call.respond(personPauseRepository.resume(pause.person.id))
            }.describeJson<PersonModel>("resumePerson", HttpStatusCode.NotFound)
        }
    }

    private fun requirePlanningPermissionForPauseOf(call: ApplicationCall, personId: Uuid) {
        val ministryIds = personRoleRepository.findByPersonId(personId).map { it.ministry.id }
        call.requirePlanningPermissionInAnyOf(ministryIds)
    }
}
