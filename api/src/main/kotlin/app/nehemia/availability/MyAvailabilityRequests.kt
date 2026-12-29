package app.nehemia.availability

import io.ktor.resources.Resource
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

@OptIn(ExperimentalUuidApi::class)
@Resource("/me/availability-requests")
class MyAvailabilityRequests {
    @Resource("/{id}")
    class Request(val id: Uuid, val availabilityRequests: MyAvailabilityRequests = MyAvailabilityRequests()) {
        @Resource("/comment")
        class Comment(val request: Request)
    }
}
