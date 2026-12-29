package app.nehemia.notification

import app.nehemia.availability.AvailabilityRequestModel

class NotificationPushComposer {
    fun availabilityRequest(request: AvailabilityRequestModel): PushContent = PushContent(
        title = request.title,
        body = "Bitte bis ${request.deadline.formattedForNotification()}",
        data = mapOf("type" to "availabilityRequest", "requestId" to request.id.toString()),
    )
}
