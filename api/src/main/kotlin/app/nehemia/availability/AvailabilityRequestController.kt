@file:OptIn(ExperimentalUuidApi::class)

package app.nehemia.availability

import app.nehemia.core.Controller
import app.nehemia.core.authenticatedUserId
import app.nehemia.core.describeJson
import app.nehemia.core.mayPlan
import app.nehemia.core.requirePlanningPermission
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
import kotlin.uuid.ExperimentalUuidApi

@OptIn(ExperimentalKtorApi::class)
class AvailabilityRequestController(
    private val availabilityRequestRepository: AvailabilityRequestRepository,
    private val availabilityPlanningRepository: AvailabilityPlanningRepository,
    private val startedListener: AvailabilityRequestStartedListener,
) : KoinComponent,
    Controller {
    override fun registerRoutes(route: Route) {
        route.apply {
            get<AvailabilityRequests> {
                call.respond(
                    availabilityRequestRepository.findAll().filter { request ->
                        call.mayPlan(request.ministryId)
                    },
                )
            }.describeJson<List<AvailabilityRequestModel>>("listAvailabilityRequests")

            post<AvailabilityRequests> {
                val created = availabilityRequestRepository.create(
                    request = call.receive<AvailabilityRequestCreateRequest>(),
                    createdByUserId = call.authenticatedUserId(),
                    requireAllowedToPlan = call::requirePlanningPermission,
                )
                startedListener.onStarted(created)
                call.respond(created)
            }.describeJson<AvailabilityRequestCreateRequest, AvailabilityRequestModel>(
                "createAvailabilityRequest",
            )

            get<AvailabilityRequests.Request> { request ->
                call.respond(availabilityRequestRepository.getById(request.id, call::requirePlanningPermission))
            }.describeJson<AvailabilityRequestModel>("getAvailabilityRequest", HttpStatusCode.NotFound)

            put<AvailabilityRequests.Request> { request ->
                val updated = availabilityRequestRepository.update(
                    id = request.id,
                    request = call.receive<AvailabilityRequestUpdateRequest>(),
                    requireAllowedToPlan = call::requirePlanningPermission,
                )
                call.respond(updated)
            }.describeJson<AvailabilityRequestUpdateRequest, AvailabilityRequestModel>(
                "updateAvailabilityRequest",
                HttpStatusCode.NotFound,
                HttpStatusCode.Conflict,
            )

            delete<AvailabilityRequests.Request> { request ->
                val isDeleted = availabilityRequestRepository.delete(request.id, call::requirePlanningPermission)
                call.respond(mapOf("isDeleted" to isDeleted))
            }.describeJson<Map<String, Boolean>>("deleteAvailabilityRequest", HttpStatusCode.Conflict)

            post<AvailabilityRequests.Request.Close> { close ->
                call.respond(availabilityRequestRepository.close(close.request.id, call::requirePlanningPermission))
            }.describeJson<AvailabilityRequestModel>(
                "closeAvailabilityRequest",
                HttpStatusCode.NotFound,
                HttpStatusCode.Conflict,
            )

            get<AvailabilityRequests.Request.Planning> { planning ->
                call.respond(
                    availabilityPlanningRepository.getPlanning(planning.request.id, call::requirePlanningPermission),
                )
            }.describeJson<AvailabilityPlanningModel>("getAvailabilityPlanning", HttpStatusCode.NotFound)
        }
    }
}
