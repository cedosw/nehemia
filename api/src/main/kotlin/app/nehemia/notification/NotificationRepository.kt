package app.nehemia.notification

import app.nehemia.availability.AvailabilityRequestTable
import app.nehemia.person.PersonTable
import org.jetbrains.exposed.v1.core.ResultRow
import org.jetbrains.exposed.v1.core.dao.id.EntityID
import org.jetbrains.exposed.v1.core.eq
import org.jetbrains.exposed.v1.core.statements.UpdateBuilder
import org.jetbrains.exposed.v1.jdbc.batchInsert
import org.jetbrains.exposed.v1.jdbc.insertAndGetId
import org.jetbrains.exposed.v1.jdbc.insertIgnoreAndGetId
import org.jetbrains.exposed.v1.jdbc.selectAll
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import org.jetbrains.exposed.v1.jdbc.update
import kotlin.uuid.Uuid

class NotificationRepository {
    fun record(notification: NotificationRequest): NotificationModel = transaction {
        val insertedId = NotificationTable.insertAndGetId { NotificationTable.mapRequestToStatement(it, notification) }
        NotificationTable.selectAll().where { NotificationTable.id eq insertedId.value }.first().toNotification()
    }

    fun recordAll(notifications: List<NotificationRequest>) {
        if (notifications.isEmpty()) return
        transaction {
            NotificationTable.batchInsert(notifications) { NotificationTable.mapRequestToStatement(this, it) }
        }
    }

    fun claimReminder(notification: NotificationRequest): Uuid? = transaction {
        NotificationTable.insertIgnoreAndGetId { NotificationTable.mapRequestToStatement(it, notification) }?.value
    }

    fun updateOutcome(id: Uuid, result: NotificationResult, error: String?) {
        transaction {
            NotificationTable.update({ NotificationTable.id eq id }) {
                it[NotificationTable.result] = result
                it[NotificationTable.error] = error
            }
        }
    }

    private fun NotificationTable.mapRequestToStatement(
        statement: UpdateBuilder<*>,
        notification: NotificationRequest,
    ) {
        statement[personId] = EntityID(notification.personId, PersonTable)
        statement[requestId] = notification.requestId?.let { EntityID(it, AvailabilityRequestTable) }
        statement[kind] = notification.kind
        statement[channel] = notification.channel
        statement[result] = notification.result
        statement[error] = notification.error
        statement[reminderDueAt] = notification.reminderDueAt
    }

    private fun ResultRow.toNotification(): NotificationModel = NotificationModel(
        id = this[NotificationTable.id].value,
        personId = this[NotificationTable.personId].value,
        requestId = this[NotificationTable.requestId]?.value,
        kind = this[NotificationTable.kind],
        channel = this[NotificationTable.channel],
        result = this[NotificationTable.result],
        error = this[NotificationTable.error],
        createdAt = this[NotificationTable.createdAt],
    )
}
