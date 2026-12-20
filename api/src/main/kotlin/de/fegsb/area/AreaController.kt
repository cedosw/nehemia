@file:OptIn(kotlin.uuid.ExperimentalUuidApi::class)

package de.fegsb.area

import de.fegsb.core.Controller
import de.fegsb.core.EntityNotFoundException
import de.fegsb.core.describeJson
import de.fegsb.core.requireAllPermissions
import de.fegsb.core.requirePlanningPermission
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
class AreaController(private val areaRepository: AreaRepository) :
    KoinComponent,
    Controller {
    override fun registerRoutes(route: Route) {
        route.apply {
            get<Areas> {
                call.respond(areaRepository.findAll())
            }.describeJson<List<AreaModel>>("listAreas")
            get<Areas.Area> { area ->
                call.respond(areaRepository.findById(area.id) ?: throw EntityNotFoundException("Area", area.id))
            }.describeJson<AreaModel>("getArea", HttpStatusCode.NotFound)
            post<Areas> {
                call.requireAllPermissions()
                val createdArea = areaRepository.create(call.receive<AreaRequest>())
                call.respond(createdArea)
            }.describeJson<AreaRequest, AreaModel>("createArea", HttpStatusCode.Forbidden, HttpStatusCode.Conflict)
            put<Areas.Area> { area ->
                call.requirePlanningPermission(area.id)
                val updatedArea = areaRepository.update(area.id, call.receive<AreaRequest>())
                call.respond(updatedArea)
            }.describeJson<AreaRequest, AreaModel>(
                "updateArea",
                HttpStatusCode.NotFound,
                HttpStatusCode.Conflict,
            )
            delete<Areas.Area> { area ->
                call.requirePlanningPermission(area.id)
                call.respond(mapOf("isDeleted" to areaRepository.deleteById(area.id)))
            }.describeJson<Map<String, Boolean>>("deleteArea", HttpStatusCode.Conflict)
        }
    }
}
