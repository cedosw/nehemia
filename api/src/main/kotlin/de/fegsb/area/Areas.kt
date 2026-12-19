package de.fegsb.area

import io.ktor.resources.*
import kotlin.uuid.Uuid

@Resource("/areas")
class Areas {
    @Resource("/{id}")
    class Area(val id: Uuid, val areas: Areas) {
        @Resource("/roles")
        class Roles(val area: Area) {
            @Resource("/{roleId}")
            class Role(val roleId: Uuid, val roles: Roles)
        }
    }
}
