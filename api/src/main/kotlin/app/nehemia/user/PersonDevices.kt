@file:OptIn(ExperimentalUuidApi::class)

package app.nehemia.user

import io.ktor.resources.*
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

@Resource("/persons/{personId}/devices")
class PersonDevices(val personId: Uuid) {
    @Resource("/{deviceId}")
    class Device(val devices: PersonDevices, val deviceId: Uuid)
}
