package de.fegsb.event

import de.fegsb.core.Controller
import de.fegsb.core.describeJson
import io.ktor.http.*
import io.ktor.server.request.*
import io.ktor.server.resources.*
import io.ktor.server.response.*
import io.ktor.server.routing.Route
import io.ktor.utils.io.ExperimentalKtorApi
import org.koin.core.component.KoinComponent
import kotlin.uuid.ExperimentalUuidApi

@OptIn(ExperimentalUuidApi::class, ExperimentalKtorApi::class)
class EventAssignmentController(private val eventAssignmentRepository: EventAssignmentRepository) :
    KoinComponent,
    Controller {
    override fun registerRoutes(route: Route) {
        route.apply {
            get<Events.Event.Assignments> { assignments ->
                val list = eventAssignmentRepository.findByEventId(assignments.event.id)
                call.respond(list)
            }.describeJson<List<EventAssignmentModel>>("listEventAssignments")

            post<Events.Event.Assignments> { assignments ->
                val request = call.receive<EventAssignmentCreateRequest>()
                val created = eventAssignmentRepository.create(assignments.event.id, request)
                call.respond(created)
            }.describeJson<EventAssignmentCreateRequest, EventAssignmentModel>("createEventAssignment")

            patch<Events.Event.Assignments.Assignment> { assignment ->
                val request = call.receive<EventAssignmentUpdateRequest>()
                val updated = eventAssignmentRepository.update(
                    eventId = assignment.assignments.event.id,
                    userId = assignment.userId,
                    roleId = assignment.roleId,
                    request = request,
                )
                call.respond(updated)
            }.describeJson<EventAssignmentUpdateRequest, EventAssignmentModel>(
                "updateEventAssignment",
                HttpStatusCode.NotFound,
            )

            delete<Events.Event.Assignments.Assignment> { assignment ->
                val isDeleted = eventAssignmentRepository.delete(
                    eventId = assignment.assignments.event.id,
                    userId = assignment.userId,
                    roleId = assignment.roleId,
                )
                call.respond(mapOf("isDeleted" to isDeleted))
            }.describeJson<Map<String, Boolean>>("deleteEventAssignment")
        }
    }
}
