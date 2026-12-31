package app.nehemia.calendar

import app.nehemia.core.Controller
import app.nehemia.core.EntityNotFoundException
import app.nehemia.core.authenticatedUserId
import app.nehemia.core.describeJson
import io.ktor.http.HttpStatusCode
import io.ktor.server.resources.get
import io.ktor.server.resources.post
import io.ktor.server.response.*
import io.ktor.server.routing.Route
import io.ktor.utils.io.ExperimentalKtorApi
import org.koin.core.component.KoinComponent

@OptIn(ExperimentalKtorApi::class)
class CalendarSubscriptionController(private val repository: CalendarSubscriptionRepository) :
    KoinComponent,
    Controller {
    override fun registerRoutes(route: Route) {
        route.get<CalendarSubscriptions> {
            val userId = call.authenticatedUserId()
            val subscription = repository.findByUserId(userId)
            call.respond(subscription ?: throw EntityNotFoundException("Calendar subscription of user", userId))
        }.describeJson<CalendarSubscriptionModel>("getCalendarSubscription", HttpStatusCode.NotFound)

        route.post<CalendarSubscriptions> {
            call.respond(repository.replaceForUser(call.authenticatedUserId()))
        }.describeJson<CalendarSubscriptionModel>("createCalendarSubscription")
    }
}
