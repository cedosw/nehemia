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

@OptIn(ExperimentalKtorApi::class)
class EventController(private val eventRepository: EventRepository) :
    KoinComponent,
    Controller {
    override fun registerRoutes(route: Route) {
        route.apply {
            get<Events> {
                val eventList = eventRepository.findAll()
                call.respond(eventList)
            }.describeJson<List<EventModel>>("listEvents")

            get<Events.Event> { event ->
                val foundEvent = eventRepository.findById(event.id)

                foundEvent?.let {
                    call.respond(foundEvent)
                } ?: call.respond(HttpStatusCode.NotFound)
            }.describeJson<EventModel>("getEvent", HttpStatusCode.NotFound)

            post<Events> {
                val createEventRequest = call.receive<EventRequest>()
                val createdEvent = eventRepository.create(createEventRequest)
                call.respond(createdEvent)
            }.describeJson<EventRequest, EventModel>("createEvent")

            put<Events.Event> { event ->
                val updateEventRequest = call.receive<EventRequest>()
                val updatedEvent = eventRepository.update(event.id, updateEventRequest)
                call.respond(updatedEvent)
            }.describeJson<EventRequest, EventModel>("updateEvent", HttpStatusCode.NotFound)

            delete<Events.Event> { event ->
                val isDeleted = eventRepository.deleteById(event.id)
                call.respond(mapOf("isDeleted" to isDeleted))
            }.describeJson<Map<String, Boolean>>("deleteEvent")
        }
    }
}
