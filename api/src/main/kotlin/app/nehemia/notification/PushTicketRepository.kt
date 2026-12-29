package app.nehemia.notification

import app.nehemia.user.BoundDeviceTable
import kotlinx.datetime.TimeZone
import kotlinx.datetime.toLocalDateTime
import org.jetbrains.exposed.v1.core.dao.id.EntityID
import org.jetbrains.exposed.v1.core.inList
import org.jetbrains.exposed.v1.core.less
import org.jetbrains.exposed.v1.core.lessEq
import org.jetbrains.exposed.v1.jdbc.batchInsert
import org.jetbrains.exposed.v1.jdbc.deleteWhere
import org.jetbrains.exposed.v1.jdbc.selectAll
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import kotlin.time.Instant

class PushTicketRepository {
    fun save(tickets: List<PushTicketRequest>, sentAt: Instant) {
        if (tickets.isEmpty()) return
        transaction {
            PushTicketTable.batchInsert(tickets) { ticket ->
                this[PushTicketTable.deviceId] = EntityID(ticket.deviceId, BoundDeviceTable)
                this[PushTicketTable.ticketId] = ticket.ticketId
                this[PushTicketTable.sentAt] = sentAt.toStoredTime()
            }
        }
    }

    fun findSentUntil(cutoff: Instant): List<PushTicketModel> = transaction {
        PushTicketTable.selectAll().where { PushTicketTable.sentAt lessEq cutoff.toStoredTime() }
            .orderBy(PushTicketTable.sentAt)
            .map { PushTicketModel(it[PushTicketTable.deviceId].value, it[PushTicketTable.ticketId]) }
    }

    fun deleteByTicketIds(ticketIds: Collection<String>) {
        transaction { PushTicketTable.deleteWhere { ticketId inList ticketIds } }
    }

    fun deleteSentBefore(cutoff: Instant) {
        transaction { PushTicketTable.deleteWhere { sentAt less cutoff.toStoredTime() } }
    }

    private fun Instant.toStoredTime() = toLocalDateTime(TimeZone.UTC)
}
