package app.nehemia.user

import io.ktor.resources.*
import kotlin.uuid.Uuid

@Resource("/users")
class Users {
    @Resource("/{id}")
    class User(val id: Uuid, val users: Users)
}
