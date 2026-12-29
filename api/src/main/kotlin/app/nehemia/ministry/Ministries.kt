package app.nehemia.ministry

import io.ktor.resources.*
import kotlin.uuid.Uuid

@Resource("/ministries")
class Ministries {
    @Resource("/{id}")
    class Ministry(val id: Uuid, val ministries: Ministries) {
        @Resource("/roles")
        class Roles(val ministry: Ministry) {
            @Resource("/{roleId}")
            class Role(val roleId: Uuid, val roles: Roles)
        }
    }
}
