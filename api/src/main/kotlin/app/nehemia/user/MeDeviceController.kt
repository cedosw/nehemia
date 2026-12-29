package app.nehemia.user

import app.nehemia.core.Controller
import app.nehemia.core.LINK_AUTHENTICATION
import app.nehemia.core.describeJson
import app.nehemia.core.requireDevice
import app.nehemia.core.requireLinkSignIn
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
                val identity = call.requireLinkSignIn()
                val request = call.receive<BoundDeviceBindRequest>()
                call.respond(boundDeviceRepository.bind(identity.userId, request.name))
            }.describeJson<BoundDeviceBindRequest, BoundDeviceBindingModel>(
                "bindDevice",
                description = "Accepts only the personal link as bearer token, not a device token.",
            )
            put<MeDevices.Current> {
                val deviceId = call.requireDevice()
                val request = call.receive<BoundDevicePushRequest>()
                call.respond(
                    boundDeviceRepository.reportPush(deviceId, request.expoPushToken, request.isPushAllowed),
                )
            }.describeJson<BoundDevicePushRequest, BoundDeviceModel>(
                "reportDevicePush",
                description = ONLY_DEVICE_TOKEN_DESCRIPTION,
            )
            delete<MeDevices.Current> {
                val deviceId = call.requireDevice()
                call.respond(BoundDeviceRevocationModel(boundDeviceRepository.revoke(deviceId)))
            }.describeJson<BoundDeviceRevocationModel>(
                "signOutDevice",
                description = ONLY_DEVICE_TOKEN_DESCRIPTION,
            )
        }
    }
}

private const val ONLY_DEVICE_TOKEN_DESCRIPTION =
    "Accepts only the device token of a bound device as bearer token, not the personal link."
