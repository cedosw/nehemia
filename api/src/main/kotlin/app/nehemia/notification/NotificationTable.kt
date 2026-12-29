package app.nehemia.notification

import app.nehemia.availability.AvailabilityRequestTable
import app.nehemia.availability.NotificationChannel
import app.nehemia.core.db.AbstractTable
import app.nehemia.person.PersonTable
import org.jetbrains.exposed.v1.core.ReferenceOption
import org.jetbrains.exposed.v1.datetime.datetime

object NotificationTable : AbstractTable("notifications") {
    val personId =
        reference("person_id", PersonTable, onDelete = ReferenceOption.CASCADE, onUpdate = ReferenceOption.RESTRICT)
    val requestId = reference(
        "request_id",
        AvailabilityRequestTable,
        onDelete = ReferenceOption.SET_NULL,
        onUpdate = ReferenceOption.RESTRICT,
    ).nullable()
    val kind = enumerationByName<NotificationKind>("kind", 30)
    val channel = enumerationByName<NotificationChannel>("channel", 20)
    val result = enumerationByName<NotificationResult>("result", 20)
    val error = text("error").nullable()
    val reminderDueAt = datetime("reminder_due_at").nullable()

    init {
        uniqueIndex(personId, requestId, reminderDueAt)
    }
}
