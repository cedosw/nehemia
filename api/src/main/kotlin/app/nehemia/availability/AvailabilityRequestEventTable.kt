package app.nehemia.availability

import app.nehemia.event.EventTable
import org.jetbrains.exposed.v1.core.ReferenceOption
import org.jetbrains.exposed.v1.core.Table

object AvailabilityRequestEventTable : Table("availability_request_events") {
    val requestId = reference(
        "request_id",
        AvailabilityRequestTable,
        onDelete = ReferenceOption.CASCADE,
        onUpdate = ReferenceOption.RESTRICT,
    )
    val eventId =
        reference("event_id", EventTable, onDelete = ReferenceOption.CASCADE, onUpdate = ReferenceOption.RESTRICT)

    override val primaryKey = PrimaryKey(requestId, eventId)
}
