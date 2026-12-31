package app.nehemia.event

import io.ktor.resources.Resource
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

@OptIn(ExperimentalUuidApi::class)
@Resource("/event-types")
class EventTypes {
    @Resource("/{id}")
    class EventType(val id: Uuid, val eventTypes: EventTypes)
}
