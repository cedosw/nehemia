package app.nehemia.calendar

import app.nehemia.core.Controller
import app.nehemia.core.NO_AUTHENTICATION
import app.nehemia.core.ProblemCode
import app.nehemia.core.ProblemException
import io.ktor.http.ContentType
import io.ktor.http.HttpHeaders
import io.ktor.http.withCharset
import io.ktor.server.resources.get
import io.ktor.server.response.*
import io.ktor.server.routing.Route
import io.ktor.server.routing.openapi.hide
import io.ktor.utils.io.ExperimentalKtorApi
import org.koin.core.component.KoinComponent

@OptIn(ExperimentalKtorApi::class)
class CalendarFeedController(private val calendarFeedService: CalendarFeedService) :
    KoinComponent,
    Controller {
    override val authentication = NO_AUTHENTICATION

    override fun registerRoutes(route: Route) {
        route.get<CalendarFeed> { feed ->
            val calendar = calendarFeedService.feedFor(feed.token)
                ?: throw ProblemException(ProblemCode.NICHT_GEFUNDEN, "Calendar not found.")
            call.response.header(HttpHeaders.CacheControl, "private, max-age=300")
            call.respondText(calendar, ContentType("text", "calendar").withCharset(Charsets.UTF_8))
        }.hide()
    }
}
