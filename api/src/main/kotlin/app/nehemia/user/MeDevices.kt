package app.nehemia.user

import io.ktor.resources.*

@Resource("/me/devices")
class MeDevices {
    @Resource("/current")
    class Current(val devices: MeDevices)
}
