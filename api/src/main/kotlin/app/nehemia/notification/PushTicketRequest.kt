package app.nehemia.notification

import kotlin.uuid.Uuid

data class PushTicketRequest(val deviceId: Uuid, val ticketId: String)
