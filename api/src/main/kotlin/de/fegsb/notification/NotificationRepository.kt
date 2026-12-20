package de.fegsb.notification

import de.fegsb.availability.AvailabilityRequestTable
import de.fegsb.person.PersonTable
import org.jetbrains.exposed.v1.core.dao.id.EntityID
import org.jetbrains.exposed.v1.core.eq
import org.jetbrains.exposed.v1.jdbc.insertAndGetId
import org.jetbrains.exposed.v1.jdbc.selectAll
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import kotlin.uuid.Uuid

class NotificationRepository {
    fun record(notification: NotificationRequest): NotificationModel = transaction {
        val insertedId = NotificationTable.insertAndGetId {
            it[personId] = EntityID(notification.personId, PersonTable)
            it[requestId] = notification.requestId?.let { id -> EntityID(id, AvailabilityRequestTable) }
            it[kind] = notification.kind
            it[channel] = notification.channel
            it[result] = notification.result
            it[error] = notification.error
        }
        val row = NotificationTable.selectAll().where { NotificationTable.id eq insertedId.value }.first()
        NotificationModel(
            id = insertedId.value,
            personId = notification.personId,
            requestId = notification.requestId,
            kind = notification.kind,
            channel = notification.channel,
            result = notification.result,
            error = notification.error,
            createdAt = row[NotificationTable.createdAt],
        )
    }
}
