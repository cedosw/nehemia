package app.nehemia.notification

import app.nehemia.core.db.AbstractTable
import app.nehemia.user.BoundDeviceTable
import org.jetbrains.exposed.v1.core.ReferenceOption
import org.jetbrains.exposed.v1.datetime.datetime

object PushTicketTable : AbstractTable("push_tickets") {
    val deviceId =
        reference(
            "device_id",
            BoundDeviceTable,
            onDelete = ReferenceOption.CASCADE,
            onUpdate = ReferenceOption.RESTRICT,
        )
    val ticketId = varchar("ticket_id", 255).uniqueIndex()
    val sentAt = datetime("sent_at")
}
