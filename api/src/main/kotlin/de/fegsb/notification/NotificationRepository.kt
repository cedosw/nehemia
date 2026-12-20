package de.fegsb.notification

import de.fegsb.availability.AvailabilityRequestTable
import de.fegsb.person.PersonTable
import org.jetbrains.exposed.v1.core.ResultRow
import org.jetbrains.exposed.v1.core.dao.id.EntityID
import org.jetbrains.exposed.v1.core.eq
import org.jetbrains.exposed.v1.core.statements.UpdateBuilder
import org.jetbrains.exposed.v1.jdbc.insertAndGetId
import org.jetbrains.exposed.v1.jdbc.selectAll
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import kotlin.uuid.Uuid

class NotificationRepository {
    fun record(notification: NotificationRequest): NotificationModel = transaction {
        val insertedId = NotificationTable.insertAndGetId { NotificationTable.mapRequestToStatement(it, notification) }
        NotificationTable.selectAll().where { NotificationTable.id eq insertedId.value }.first().toNotification()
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
