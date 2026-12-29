package app.nehemia.notification

import app.nehemia.availability.ChannelChoice
import app.nehemia.availability.NotificationChannel
import app.nehemia.availability.chooseChannel
import app.nehemia.person.PersonModel
import app.nehemia.user.BoundDevicePushTarget
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.launch
import kotlinx.datetime.LocalDateTime
import org.slf4j.LoggerFactory
import kotlin.uuid.Uuid

class NotificationDispatcher(
    private val notificationRepository: NotificationRepository,
    private val pushDeliveryRecorder: PushDeliveryRecorder,
    private val mailSender: MailSender,
    private val pushSender: PushSender,
    private val backgroundScope: CoroutineScope,
) {
    private val logger = LoggerFactory.getLogger(NotificationDispatcher::class.java)

    fun sendInBackground(
        recipients: List<NotificationRecipient>,
        requestId: Uuid,
        kind: NotificationKind,
        content: NotificationContent,
    ): Map<Uuid, NotificationChannel> {
        val deliveries = chooseChannels(recipients, content)
        backgroundScope.launch {
            try {
                val outcomes = deliver(deliveries, kind, content)
                notificationRepository.recordAll(
                    deliveries.map { it.toRequest(requestId, kind, outcomes.getValue(it.person.id)) },
                )
            } catch (exception: CancellationException) {
                throw exception
            } catch (@Suppress("TooGenericExceptionCaught") exception: Exception) {
                logger.error("Notification {} for request {} failed.", kind, requestId, exception)
            }
        }
        return deliveries.associate { it.person.id to it.choice.channel }
    }

    fun send(
        recipient: NotificationRecipient,
        requestId: Uuid?,
        kind: NotificationKind,
        content: NotificationContent,
    ): NotificationModel {
        val delivery = chooseChannels(listOf(recipient), content).single()
        val outcome = deliver(listOf(delivery), kind, content).getValue(delivery.person.id)
        return notificationRepository.record(delivery.toRequest(requestId, kind, outcome))
    }

    fun sendRemindersOnce(
        recipients: List<NotificationRecipient>,
        requestId: Uuid,
        reminderDueAt: LocalDateTime,
        content: NotificationContent,
    ) {
        try {
            val claimed = chooseChannels(recipients, content).mapNotNull { delivery ->
                claimReminder(delivery, requestId, reminderDueAt)?.let { claimedId -> claimedId to delivery }
            }
            val outcomes = try {
                deliver(claimed.map { it.second }, NotificationKind.REMINDER, content)
            } catch (@Suppress("TooGenericExceptionCaught") exception: Exception) {
                claimed.forEach { (claimedId, _) ->
                    notificationRepository.updateOutcome(claimedId, NotificationResult.FAILED, exception.message)
                }
                throw exception
            }
            claimed.forEach { (claimedId, delivery) ->
                val outcome = outcomes.getValue(delivery.person.id)
                notificationRepository.updateOutcome(claimedId, outcome.result, outcome.error)
            }
        } catch (@Suppress("TooGenericExceptionCaught") exception: Exception) {
            logger.error("Reminders for request {} failed.", requestId, exception)
        }
    }

    private fun claimReminder(delivery: Delivery, requestId: Uuid, reminderDueAt: LocalDateTime): Uuid? = try {
        notificationRepository.claimReminder(
            delivery.toRequest(requestId, NotificationKind.REMINDER, INTERRUPTED_OUTCOME, reminderDueAt),
        )
    } catch (@Suppress("TooGenericExceptionCaught") exception: Exception) {
        logger.error("Reminder for request {} to person {} failed.", requestId, delivery.person.id, exception)
        null
    }

    private fun chooseChannels(recipients: List<NotificationRecipient>, content: NotificationContent) =
        recipients.map { Delivery(it.person, chooseChannel(it.reachability, pushAllowed = content.push != null)) }

    private fun deliver(
        deliveries: List<Delivery>,
        kind: NotificationKind,
        content: NotificationContent,
    ): Map<Uuid, Outcome> {
        val pushOutcomes = deliverPushes(deliveries, kind, content)
        return deliveries.associate { delivery ->
            delivery.person.id to when (val choice = delivery.choice) {
                is ChannelChoice.Push -> pushOutcomes.getValue(delivery.person.id)
                is ChannelChoice.Email -> deliverMail(delivery.person, kind, choice, content)
                ChannelChoice.Manual -> Outcome(NotificationResult.NOT_SENT)
            }
        }
    }

    private fun deliverMail(
        person: PersonModel,
        kind: NotificationKind,
        choice: ChannelChoice.Email,
        content: NotificationContent,
    ): Outcome = try {
        val recipient = MailRecipient(choice.contact.emailAddress, person.firstName, choice.contact.personalLinkUrl)
        mailSender.send(content.composeMail(recipient))
        Outcome(NotificationResult.SENT)
    } catch (@Suppress("TooGenericExceptionCaught") exception: Exception) {
        logger.error("Notification {} to person {} failed.", kind, person.id, exception)
        Outcome(NotificationResult.FAILED, exception.message)
    }

    private fun deliverPushes(
        deliveries: List<Delivery>,
        kind: NotificationKind,
        content: NotificationContent,
    ): Map<Uuid, Outcome> {
        val targetsByPerson = deliveries.mapNotNull { delivery ->
            (delivery.choice as? ChannelChoice.Push)?.let { delivery.person.id to it.targets }
        }
        if (targetsByPerson.isEmpty()) return emptyMap()
        val pushContent = checkNotNull(content.push) { "Push was chosen for content without push." }
        val allTargets = targetsByPerson.flatMap { it.second }
        return try {
            val results = pushSender.send(allTargets.map { it.expoPushToken }, pushContent)
            recordPushDeliveries(allTargets, results)
            val remainingResults = results.iterator()
            targetsByPerson.associate { (personId, targets) ->
                personId to targets.map { remainingResults.next() }.toOutcome()
            }
        } catch (@Suppress("TooGenericExceptionCaught") exception: Exception) {
            logger.error("Push notification {} failed.", kind, exception)
            targetsByPerson.associate { (personId, _) ->
                personId to Outcome(NotificationResult.FAILED, exception.message)
            }
        }
    }

    private fun recordPushDeliveries(targets: List<BoundDevicePushTarget>, results: List<PushDeliveryResult>) {
        try {
            pushDeliveryRecorder.record(targets, results)
        } catch (@Suppress("TooGenericExceptionCaught") exception: Exception) {
            logger.error("Recording {} push deliveries failed.", results.size, exception)
        }
    }

    private fun List<PushDeliveryResult>.toOutcome(): Outcome = if (any { it.status == PushDeliveryStatus.ACCEPTED }) {
        Outcome(NotificationResult.SENT)
    } else {
        Outcome(NotificationResult.FAILED, firstNotNullOfOrNull { it.error } ?: NO_DEVICE_ERROR)
    }

    private class Delivery(val person: PersonModel, val choice: ChannelChoice) {
        fun toRequest(
            requestId: Uuid?,
            kind: NotificationKind,
            outcome: Outcome,
            reminderDueAt: LocalDateTime? = null,
        ) = NotificationRequest(
            person.id,
            requestId,
            kind,
            choice.channel,
            outcome.result,
            outcome.error,
            reminderDueAt,
        )
    }

    private class Outcome(val result: NotificationResult, val error: String? = null)

    private companion object {
        const val INTERRUPTED_ERROR = "Versand nicht abgeschlossen"
        const val NO_DEVICE_ERROR = "Kein Gerät hat den Push angenommen"
        val INTERRUPTED_OUTCOME = Outcome(NotificationResult.FAILED, INTERRUPTED_ERROR)
    }
}
