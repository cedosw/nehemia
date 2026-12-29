package app.nehemia.notification

import app.nehemia.availability.NotificationChannel
import kotlinx.datetime.LocalDateTime
import kotlinx.serialization.Serializable
import kotlin.uuid.Uuid

@Serializable
data class NotificationModel(
    val id: Uuid,
    val personId: Uuid,
    val requestId: Uuid?,
    val kind: NotificationKind,
    val channel: NotificationChannel,
    val result: NotificationResult,
    val error: String?,
    val createdAt: LocalDateTime,
)
