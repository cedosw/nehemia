package de.fegsb.user

import de.fegsb.core.Controller
import de.fegsb.core.LINK_AUTHENTICATION
import de.fegsb.core.describeJson
import de.fegsb.core.requireDevice
import de.fegsb.core.requireLinkSignIn
import io.ktor.server.request.*
import io.ktor.server.resources.delete
import io.ktor.server.resources.post
import io.ktor.server.resources.put
import io.ktor.server.response.*
import io.ktor.server.routing.Route
import io.ktor.utils.io.ExperimentalKtorApi
import org.koin.core.component.KoinComponent

@OptIn(ExperimentalKtorApi::class)
class MeDeviceController(private val boundDeviceRepository: BoundDeviceRepository) :
    KoinComponent,
    Controller {
    override val authentication = LINK_AUTHENTICATION

    override fun registerRoutes(route: Route) {
        route.apply {
            post<MeDevices> {
                val request = call.receive<BoundDeviceBindRequest>()
                val identity = call.requireLinkSignIn()
                call.respond(boundDeviceRepository.bind(identity.userId, request.name))
            }.describeJson<BoundDeviceBindRequest, BoundDeviceBindingModel>("bindDevice")
            put<MeDevices.Current> {
                val request = call.receive<BoundDevicePushRequest>()
                val deviceId = call.requireDevice()
                call.respond(
                    boundDeviceRepository.reportPush(deviceId, request.expoPushToken, request.isPushAllowed),
                )
            }.describeJson<BoundDevicePushRequest, BoundDeviceModel>("reportDevicePush")
            delete<MeDevices.Current> {
                val deviceId = call.requireDevice()
                call.respond(BoundDeviceRevocationModel(boundDeviceRepository.revoke(deviceId)))
            }.describeJson<BoundDeviceRevocationModel>("signOutDevice")
        }
    }
}
