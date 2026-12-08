package de.fegsb.event

import de.fegsb.core.Controller
import io.ktor.http.*
import io.ktor.server.request.*
import io.ktor.server.resources.*
import io.ktor.server.response.*
import io.ktor.server.routing.Route
import org.koin.core.component.KoinComponent

class EventController(private val eventRepository: EventRepository) :
    KoinComponent,
    Controller {
    override fun registerRoutes(route: Route) {
        route.apply {
            get<Events> {
                val eventList = eventRepository.findAll()
                call.respond(eventList)
            }

            get<Events.Event> { event ->
                val foundEvent = eventRepository.findById(event.id)

                foundEvent?.let {
                    call.respond(foundEvent)
                } ?: call.respond(HttpStatusCode.NotFound)
            }

            post<Events> {
                val createEventRequest = call.receive<EventRequest>()
                val createdEvent = eventRepository.create(createEventRequest)
                call.respond(createdEvent)
            }

            put<Events.Event> { event ->
                val updateEventRequest = call.receive<EventRequest>()
                val updatedEvent = eventRepository.update(event.id, updateEventRequest)
                call.respond(updatedEvent)
            }

            delete<Events.Event> { event ->
                val isDeleted = eventRepository.deleteById(event.id)
                call.respond(mapOf("isDeleted" to isDeleted))
            }
        }
    }
}
