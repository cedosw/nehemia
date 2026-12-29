package app.nehemia.notification

import io.ktor.resources.Resource
import kotlin.uuid.Uuid

@Resource("/availability-requests/{id}/remind")
class AvailabilityRequestReminders(val id: Uuid)
