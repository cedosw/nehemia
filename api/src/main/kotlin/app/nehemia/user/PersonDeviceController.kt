package app.nehemia.user

import app.nehemia.core.Controller
import app.nehemia.core.describeJson
import app.nehemia.core.requirePlanningPermissionInAnyOf
import app.nehemia.person.PersonRoleRepository
import io.ktor.http.*
import io.ktor.server.application.*
import io.ktor.server.resources.delete
import io.ktor.server.resources.get
import io.ktor.server.response.*
import io.ktor.server.routing.Route
import io.ktor.utils.io.ExperimentalKtorApi
import org.koin.core.component.KoinComponent
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

@OptIn(ExperimentalKtorApi::class, ExperimentalUuidApi::class)
class PersonDeviceController(
    private val boundDeviceRepository: BoundDeviceRepository,
    private val personRoleRepository: PersonRoleRepository,
) : KoinComponent,
    Controller {
    override fun registerRoutes(route: Route) {
        route.apply {
            get<PersonDevices> { devices ->
                requirePlanningPermissionForDevicesOf(call, devices.personId)
                call.respond(boundDeviceRepository.findValidByPersonId(devices.personId))
            }.describeJson<List<BoundDeviceModel>>("listPersonDevices", HttpStatusCode.NotFound)
            delete<PersonDevices.Device> { device ->
                requirePlanningPermissionForDevicesOf(call, device.devices.personId)
                val isRevoked = boundDeviceRepository.revokeOfPerson(device.devices.personId, device.deviceId)
                call.respond(BoundDeviceRevocationModel(isRevoked))
            }.describeJson<BoundDeviceRevocationModel>("revokePersonDevice", HttpStatusCode.NotFound)
        }
    }

    private fun requirePlanningPermissionForDevicesOf(call: ApplicationCall, personId: Uuid) {
        val ministryIds = personRoleRepository.findByPersonId(personId).map { it.ministry.id }
        call.requirePlanningPermissionInAnyOf(ministryIds)
    }
}
