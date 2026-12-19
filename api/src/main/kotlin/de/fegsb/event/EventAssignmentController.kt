package de.fegsb.event

import de.fegsb.area.RoleRepository
import de.fegsb.core.Controller
import de.fegsb.core.describeJson
import de.fegsb.core.requirePlanningPermission
import io.ktor.http.*
import io.ktor.server.request.*
import io.ktor.server.resources.*
import io.ktor.server.response.*
import io.ktor.server.routing.Route
import io.ktor.utils.io.ExperimentalKtorApi
import org.koin.core.component.KoinComponent
import kotlin.uuid.ExperimentalUuidApi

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
                roleRepository.findAreaId(request.roleId)?.let { call.requirePlanningPermission(it) }
                val created = eventAssignmentRepository.create(assignments.event.id, request)
                call.respond(created)
            }.describeJson<EventAssignmentCreateRequest, EventAssignmentModel>(
                "createEventAssignment",
                HttpStatusCode.NotFound,
                HttpStatusCode.Conflict,
            )

            delete<Events.Event.Assignments.Assignment> { assignment ->
                roleRepository.findAreaId(assignment.roleId)?.let { call.requirePlanningPermission(it) }
                val isDeleted = eventAssignmentRepository.delete(
                    eventId = assignment.assignments.event.id,
                    personId = assignment.personId,
                    roleId = assignment.roleId,
                )
                call.respond(mapOf("isDeleted" to isDeleted))
            }.describeJson<Map<String, Boolean>>("deleteEventAssignment")
        }
    }
}
