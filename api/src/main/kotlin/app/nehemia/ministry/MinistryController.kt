@file:OptIn(kotlin.uuid.ExperimentalUuidApi::class)

package app.nehemia.ministry

import app.nehemia.core.Controller
import app.nehemia.core.EntityNotFoundException
import app.nehemia.core.describeJson
import app.nehemia.core.requireAllPermissions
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

@OptIn(ExperimentalKtorApi::class)
class MinistryController(private val ministryRepository: MinistryRepository) :
    KoinComponent,
    Controller {
    override fun registerRoutes(route: Route) {
        route.apply {
            get<Ministries> {
                call.respond(ministryRepository.findAll())
            }.describeJson<List<MinistryModel>>("listMinistries")
            get<Ministries.Ministry> { ministry ->
                call.respond(
                    ministryRepository.findById(ministry.id) ?: throw EntityNotFoundException("Ministry", ministry.id),
                )
            }.describeJson<MinistryModel>("getMinistry", HttpStatusCode.NotFound)
            post<Ministries> {
                call.requireAllPermissions()
                val createdMinistry = ministryRepository.create(call.receive<MinistryRequest>())
                call.respond(createdMinistry)
            }.describeJson<MinistryRequest, MinistryModel>(
                "createMinistry",
                HttpStatusCode.Forbidden,
                HttpStatusCode.Conflict,
            )
            put<Ministries.Ministry> { ministry ->
                call.requirePlanningPermission(ministry.id)
                val updatedMinistry = ministryRepository.update(ministry.id, call.receive<MinistryRequest>())
                call.respond(updatedMinistry)
            }.describeJson<MinistryRequest, MinistryModel>(
                "updateMinistry",
                HttpStatusCode.NotFound,
                HttpStatusCode.Conflict,
            )
            delete<Ministries.Ministry> { ministry ->
                call.requirePlanningPermission(ministry.id)
                call.respond(mapOf("isDeleted" to ministryRepository.deleteById(ministry.id)))
            }.describeJson<Map<String, Boolean>>("deleteMinistry", HttpStatusCode.Conflict)
        }
    }
}
