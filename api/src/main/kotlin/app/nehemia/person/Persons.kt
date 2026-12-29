package app.nehemia.person

import io.ktor.resources.*
import kotlin.uuid.Uuid

@Resource("/persons")
class Persons {
    @Resource("/{id}")
    class Person(val id: Uuid, val persons: Persons) {
        @Resource("/roles")
        class Roles(val person: Person)

        @Resource("/pause")
        class Pause(val person: Person)
    }
}
