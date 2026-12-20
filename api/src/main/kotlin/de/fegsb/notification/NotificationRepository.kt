package de.fegsb.notification

import de.fegsb.availability.AvailabilityRequestTable
import de.fegsb.person.PersonTable
import kotlinx.datetime.LocalDateTime
import org.jetbrains.exposed.v1.core.ResultRow
import org.jetbrains.exposed.v1.core.and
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

    fun hasReminderDueAt(personId: Uuid, requestId: Uuid, reminderDueAt: LocalDateTime): Boolean = transaction {
        !NotificationTable.selectAll().where {
            (NotificationTable.personId eq personId) and
                (NotificationTable.requestId eq requestId) and
                (NotificationTable.reminderDueAt eq reminderDueAt)
        }.empty()
    }

    fun runExclusivelyAcrossInstances(block: () -> Unit) {
        transaction {
            exec("SELECT pg_advisory_xact_lock($REMINDER_RUN_LOCK_KEY)") { }
            block()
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

private const val REMINDER_RUN_LOCK_KEY = 39_000_001L
