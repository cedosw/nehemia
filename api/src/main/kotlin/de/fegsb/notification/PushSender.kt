package de.fegsb.notification

fun interface PushSender {
    fun send(expoPushTokens: List<String>, content: PushContent): List<PushDeliveryResult>
}
