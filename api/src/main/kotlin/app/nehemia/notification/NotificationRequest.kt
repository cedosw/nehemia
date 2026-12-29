package app.nehemia.notification

import app.nehemia.availability.NotificationChannel
import kotlinx.datetime.LocalDateTime
import kotlin.uuid.Uuid

data class NotificationRequest(
    val personId: Uuid,
    val requestId: Uuid?,
    val kind: NotificationKind,
    val channel: NotificationChannel,
    val result: NotificationResult,
    val error: String? = null,
    val reminderDueAt: LocalDateTime? = null,
)
