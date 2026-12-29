package app.nehemia.availability

import io.ktor.resources.Resource
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

@OptIn(ExperimentalUuidApi::class)
@Resource("/availability-requests")
class AvailabilityRequests {
    @Resource("/{id}")
    class Request(val id: Uuid, val availabilityRequests: AvailabilityRequests) {
        @Resource("/close")
        class Close(val request: Request)

        @Resource("/planning")
        class Planning(val request: Request)
    }
}
