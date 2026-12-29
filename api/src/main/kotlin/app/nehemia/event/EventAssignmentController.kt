package app.nehemia.event

import app.nehemia.core.Controller
import app.nehemia.core.describeJson
import app.nehemia.core.requirePlanningPermission
import app.nehemia.ministry.RoleRepository
import io.ktor.http.*
import io.ktor.server.application.ApplicationCall
import io.ktor.server.request.*
import io.ktor.server.resources.*
import io.ktor.server.response.*
import io.ktor.server.routing.Route
import io.ktor.utils.io.ExperimentalKtorApi
import org.koin.core.component.KoinComponent
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

@OptIn(ExperimentalUuidApi::class, ExperimentalKtorApi::class)
class EventAssignmentController(
    private val eventAssignmentRepository: EventAssignmentRepository,
    private val roleRepository: RoleRepository,
) : KoinComponent,
    Controller {
    override fun registerRoutes(route: Route) {
        route.apply {
            get<Events.Event.Assignments> { assignments ->
                val list = eventAssignmentRepository.findByEventId(assignments.event.id)
                call.respond(list)
            }.describeJson<List<EventAssignmentModel>>("listEventAssignments", HttpStatusCode.NotFound)

            post<Events.Event.Assignments> { assignments ->
                val request = call.receive<EventAssignmentCreateRequest>()
                requirePlanningPermissionForRole(call, request.roleId)
                val created = eventAssignmentRepository.create(assignments.event.id, request)
                call.respond(created)
            }.describeJson<EventAssignmentCreateRequest, EventAssignmentModel>(
                "createEventAssignment",
                HttpStatusCode.NotFound,
                HttpStatusCode.Conflict,
            )

            delete<Events.Event.Assignments.Assignment> { assignment ->
                requirePlanningPermissionForRole(call, assignment.roleId)
                val isDeleted = eventAssignmentRepository.delete(
                    eventId = assignment.assignments.event.id,
                    personId = assignment.personId,
                    roleId = assignment.roleId,
                )
                call.respond(mapOf("isDeleted" to isDeleted))
            }.describeJson<Map<String, Boolean>>("deleteEventAssignment")
        }
    }

    private fun requirePlanningPermissionForRole(call: ApplicationCall, roleId: Uuid) {
        roleRepository.findMinistryId(roleId)?.let { call.requirePlanningPermission(it) }
    }
}
