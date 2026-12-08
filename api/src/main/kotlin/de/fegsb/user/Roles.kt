package de.fegsb.user

import io.ktor.resources.*
import kotlin.uuid.Uuid

@Resource("/roles")
class Roles {
    @Resource("/{id}")
    class Role(val id: Uuid, val roles: Roles)
}
