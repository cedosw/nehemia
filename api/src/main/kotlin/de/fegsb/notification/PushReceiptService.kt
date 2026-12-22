package de.fegsb.notification

import de.fegsb.user.BoundDevicePushRepository
import org.slf4j.LoggerFactory
import kotlin.time.Duration.Companion.hours
import kotlin.time.Duration.Companion.minutes
import kotlin.time.Instant

class PushReceiptService(
    private val pushTicketRepository: PushTicketRepository,
    private val boundDevicePushRepository: BoundDevicePushRepository,
    private val pushSender: PushSender,
) {
    private val logger = LoggerFactory.getLogger(PushReceiptService::class.java)

    fun fetchDueReceipts(now: Instant) {
        pushTicketRepository.deleteSentBefore((now - TICKET_LIFETIME))
        pushTicketRepository.findSentUntil((now - RECEIPT_DELAY))
            .chunked(MAX_TICKETS_PER_REQUEST)
            .forEach { tickets ->
                try {
                    handleReceipts(tickets)
                } catch (exception: PushDeliveryException) {
                    logger.warn("Fetching push receipts failed, tickets are kept for the next run.", exception)
                }
            }
    }

    private fun handleReceipts(tickets: List<PushTicketModel>) {
        val receipts = pushSender.fetchReceipts(tickets.map { it.ticketId })
        val answered = tickets.filter { it.ticketId in receipts }
        answered.forEach { ticket ->
            val receipt = receipts.getValue(ticket.ticketId)
            if (receipt.status == PushDeliveryStatus.REJECTED) {
                logger.warn("Push receipt {} reports an error: {}", ticket.ticketId, receipt.error)
            }
        }
        boundDevicePushRepository.disablePush(
            answered.filter { receipts.getValue(it.ticketId).status == PushDeliveryStatus.DEVICE_NOT_REGISTERED }
                .map { it.deviceId }
                .distinct(),
        )
        pushTicketRepository.deleteByTicketIds(answered.map { it.ticketId })
    }

    private companion object {
        val RECEIPT_DELAY = 15.minutes
        val TICKET_LIFETIME = 24.hours
        const val MAX_TICKETS_PER_REQUEST = 1000
    }
}
