package app.nehemia.notification

data class PushDeliveryResult(val status: PushDeliveryStatus, val error: String? = null, val ticketId: String? = null)
