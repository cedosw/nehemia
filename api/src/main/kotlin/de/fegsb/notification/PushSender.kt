package de.fegsb.notification

interface PushSender {
    fun send(expoPushTokens: List<String>, content: PushContent): List<PushDeliveryResult>

    fun fetchReceipts(ticketIds: List<String>): Map<String, PushDeliveryResult>
}
