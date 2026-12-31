package app.nehemia.event

import io.ktor.resources.Resource
import kotlinx.datetime.LocalDate
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

@OptIn(ExperimentalUuidApi::class)
@Resource("/events")
class Events {
    @Resource("")
    class Period(val from: LocalDate, val to: LocalDate, val events: Events = Events())

    @Resource("/series")
    class Series(val events: Events)

    @Resource("/{id}")
    class Event(val id: Uuid, val events: Events) {
        @Resource("/assignments")
        class Assignments(val event: Event) {
            @Resource("/{personId}/{roleId}")
            class Assignment(val personId: Uuid, val roleId: Uuid, val assignments: Assignments)
        }
    }
}
