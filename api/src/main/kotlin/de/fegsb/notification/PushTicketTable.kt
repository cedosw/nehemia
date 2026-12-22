package de.fegsb.notification

import de.fegsb.core.db.AbstractTable
import de.fegsb.user.BoundDeviceTable
import org.jetbrains.exposed.v1.core.ReferenceOption

object PushTicketTable : AbstractTable("push_tickets") {
    val deviceId =
        reference(
            "device_id",
            BoundDeviceTable,
            onDelete = ReferenceOption.CASCADE,
            onUpdate = ReferenceOption.RESTRICT,
        )
    val ticketId = varchar("ticket_id", 255).uniqueIndex()
}
