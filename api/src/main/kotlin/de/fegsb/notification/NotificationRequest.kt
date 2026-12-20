package de.fegsb.notification

import kotlin.uuid.Uuid

data class NotificationRequest(
    val personId: Uuid,
    val requestId: Uuid?,
    val kind: NotificationKind,
    val channel: NotificationChannel,
    val result: NotificationResult,
    val error: String? = null,
)
