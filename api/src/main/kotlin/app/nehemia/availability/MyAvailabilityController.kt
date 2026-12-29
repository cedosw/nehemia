@file:OptIn(ExperimentalUuidApi::class)

package app.nehemia.availability

import app.nehemia.core.Controller
import app.nehemia.core.LINK_AUTHENTICATION
import app.nehemia.core.describeJson
import app.nehemia.core.linkIdentity
import io.ktor.http.*
import io.ktor.server.request.*
import io.ktor.server.resources.get
import io.ktor.server.resources.put
import io.ktor.server.response.*
import io.ktor.server.routing.Route
import io.ktor.utils.io.ExperimentalKtorApi
import org.koin.core.component.KoinComponent
import kotlin.uuid.ExperimentalUuidApi

@OptIn(ExperimentalKtorApi::class)
class MyAvailabilityController(private val myAvailabilityRepository: MyAvailabilityRepository) :
    KoinComponent,
    Controller {
    override val authentication = LINK_AUTHENTICATION

    override fun registerRoutes(route: Route) {
        route.apply {
            get<MyAvailabilityRequests> {
                call.respond(myAvailabilityRepository.findOpenRequests(call.linkIdentity().personId))
            }.describeJson<List<MyAvailabilityRequestSummaryModel>>("listMyAvailabilityRequests")

            get<MyAvailabilityRequests.Request> { request ->
                call.respond(myAvailabilityRepository.getOpenRequest(call.linkIdentity().personId, request.id))
            }.describeJson<MyAvailabilityRequestModel>("getMyAvailabilityRequest", HttpStatusCode.NotFound)

            put<MyAvailabilities> { availability ->
                call.respond(
                    myAvailabilityRepository.answer(
                        personId = call.linkIdentity().personId,
                        eventId = availability.eventId,
                        request = call.receive<MyAvailabilityRequest>(),
                    ),
                )
            }.describeJson<MyAvailabilityRequest, MyAvailabilityEventModel>(
                "setMyAvailability",
                HttpStatusCode.NotFound,
                HttpStatusCode.Conflict,
            )

            put<MyAvailabilityRequests.Request.Comment> { comment ->
                call.respond(
                    myAvailabilityRepository.comment(
                        personId = call.linkIdentity().personId,
                        requestId = comment.request.id,
                        request = call.receive<MyGeneralCommentRequest>(),
                    ),
                )
            }.describeJson<MyGeneralCommentRequest, MyAvailabilityRequestModel>(
                "setMyAvailabilityRequestComment",
                HttpStatusCode.NotFound,
                HttpStatusCode.Conflict,
            )
        }
    }
}
