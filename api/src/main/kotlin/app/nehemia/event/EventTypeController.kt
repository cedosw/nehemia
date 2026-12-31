@file:OptIn(kotlin.uuid.ExperimentalUuidApi::class)

package app.nehemia.event

import app.nehemia.core.Controller
import app.nehemia.core.describeJson
import app.nehemia.core.requireAllPermissions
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
class EventTypeController(private val eventTypeRepository: EventTypeRepository) :
    KoinComponent,
    Controller {
    override fun registerRoutes(route: Route) {
        route.apply {
            get<EventTypes> {
                call.respond(eventTypeRepository.findAll())
            }.describeJson<List<EventTypeModel>>("listEventTypes")
            post<EventTypes> {
                call.requireAllPermissions()
                call.respond(eventTypeRepository.create(call.receive<EventTypeRequest>()))
            }.describeJson<EventTypeRequest, EventTypeModel>(
                "createEventType",
                HttpStatusCode.Forbidden,
                HttpStatusCode.Conflict,
            )
            put<EventTypes.EventType> { eventType ->
                call.requireAllPermissions()
                call.respond(eventTypeRepository.update(eventType.id, call.receive<EventTypeRequest>()))
            }.describeJson<EventTypeRequest, EventTypeModel>(
                "updateEventType",
                HttpStatusCode.NotFound,
                HttpStatusCode.Conflict,
            )
            delete<EventTypes.EventType> { eventType ->
                call.requireAllPermissions()
                call.respond(mapOf("isDeleted" to eventTypeRepository.deleteById(eventType.id)))
            }.describeJson<Map<String, Boolean>>("deleteEventType", HttpStatusCode.Conflict)
        }
    }
}
