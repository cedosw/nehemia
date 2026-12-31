package app.nehemia.event

import app.nehemia.core.Controller
import app.nehemia.core.EntityNotFoundException
import app.nehemia.core.InvalidRequestException
import app.nehemia.core.describeJson
import io.ktor.http.*
import io.ktor.server.request.*
import io.ktor.server.resources.*
import io.ktor.server.response.*
import io.ktor.server.routing.Route
import io.ktor.server.routing.openapi.hide
import io.ktor.utils.io.ExperimentalKtorApi
import org.koin.core.component.KoinComponent

@OptIn(ExperimentalKtorApi::class)
class EventController(private val eventRepository: EventRepository) :
    KoinComponent,
    Controller {
    override fun registerRoutes(route: Route) {
        route.apply {
            get<Events.Period> { period ->
                call.respond(eventRepository.findInPeriod(EventPeriod(period.from, period.to)))
            }.describeJson<List<EventModel>>("listEvents", HttpStatusCode.BadRequest)

            // Ktor does not match Events.Period without both parameters and would answer 405 instead of 400.
            get<Events> {
                throw InvalidRequestException("The query parameters from and to are required.")
            }.hide()

            get<Events.Event> { event ->
                val foundEvent = eventRepository.findById(event.id)

                call.respond(foundEvent ?: throw EntityNotFoundException("Event", event.id))
            }.describeJson<EventModel>("getEvent", HttpStatusCode.NotFound)

            post<Events> {
                val createEventRequest = call.receive<EventRequest>()
                val createdEvent = eventRepository.create(createEventRequest)
                call.respond(createdEvent)
            }.describeJson<EventRequest, EventModel>("createEvent", HttpStatusCode.Conflict)

            post<Events.Series> {
                val createEventSeriesRequest = call.receive<EventSeriesRequest>()
                val createdSeries = eventRepository.createSeries(createEventSeriesRequest)
                call.respond(createdSeries)
            }.describeJson<EventSeriesRequest, EventSeriesModel>("createEventSeries", HttpStatusCode.Conflict)

            put<Events.Event> { event ->
                val updateEventRequest = call.receive<EventRequest>()
                val updatedEvent = eventRepository.update(event.id, updateEventRequest)
                call.respond(updatedEvent)
            }.describeJson<EventRequest, EventModel>(
                "updateEvent",
                HttpStatusCode.NotFound,
                HttpStatusCode.Conflict,
            )

            delete<Events.Event> { event ->
                val isDeleted = eventRepository.deleteById(event.id)
                call.respond(mapOf("isDeleted" to isDeleted))
            }.describeJson<Map<String, Boolean>>("deleteEvent")
        }
    }
}
