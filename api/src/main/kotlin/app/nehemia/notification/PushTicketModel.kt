package app.nehemia.notification

import kotlin.uuid.Uuid

data class PushTicketModel(val deviceId: Uuid, val ticketId: String)
