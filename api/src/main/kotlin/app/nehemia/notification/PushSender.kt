package app.nehemia.notification

interface PushSender {
    /** Returns exactly one result per token, in the order of the tokens. Never throws for a failed request. */
    fun send(expoPushTokens: List<String>, content: PushContent): List<PushDeliveryResult>

    fun fetchReceipts(ticketIds: List<String>): Map<String, PushDeliveryResult>
}
