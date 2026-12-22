package de.fegsb.notification

import de.fegsb.availability.NotificationChannel
import de.fegsb.availability.Reachability
import de.fegsb.availability.ReachabilityRepository
import de.fegsb.person.PersonModel
import de.fegsb.user.BoundDevicePushRepository
import de.fegsb.user.BoundDevicePushTarget
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.launch
import kotlinx.datetime.LocalDateTime
import org.slf4j.LoggerFactory
import kotlin.uuid.Uuid

class NotificationDispatcher(
    private val notificationRepository: NotificationRepository,
    private val reachabilityRepository: ReachabilityRepository,
    private val boundDevicePushRepository: BoundDevicePushRepository,
    private val mailSender: MailSender,
    private val pushSender: PushSender,
    private val backgroundScope: CoroutineScope,
) {
    private val logger = LoggerFactory.getLogger(NotificationDispatcher::class.java)

    fun sendInBackground(
        persons: List<PersonModel>,
        requestId: Uuid,
        kind: NotificationKind,
        content: NotificationContent,
    ): Map<Uuid, NotificationChannel> {
        val reachabilities = findReachabilities(persons, content)
        backgroundScope.launch {
            persons.forEach { person ->
                try {
                    send(person, reachabilities.getValue(person.id), requestId, kind, content)
                } catch (exception: CancellationException) {
                    throw exception
                } catch (@Suppress("TooGenericExceptionCaught") exception: Exception) {
                    logger.error("Notification {} to person {} failed.", kind, person.id, exception)
                }
            }
        }
        return reachabilities.mapValues { it.value.channel }
    }

    fun send(
        person: PersonModel,
        requestId: Uuid?,
        kind: NotificationKind,
        content: NotificationContent,
    ): NotificationModel =
        send(person, findReachabilities(listOf(person), content).getValue(person.id), requestId, kind, content)

    fun sendRemindersOnce(
        persons: List<PersonModel>,
        requestId: Uuid,
        reminderDueAt: LocalDateTime,
        content: NotificationContent,
    ) {
        val reachabilities = findReachabilities(persons, content)
        persons.forEach { person ->
            try {
                sendReminderOnce(person, reachabilities.getValue(person.id), requestId, reminderDueAt, content)
            } catch (@Suppress("TooGenericExceptionCaught") exception: Exception) {
                logger.error("Reminder for request {} to person {} failed.", requestId, person.id, exception)
            }
        }
    }

    private fun send(
        person: PersonModel,
        reachability: Reachability,
        requestId: Uuid?,
        kind: NotificationKind,
        content: NotificationContent,
    ): NotificationModel {
        val outcome = deliver(person, kind, reachability, content)
        return notificationRepository.record(
            NotificationRequest(person.id, requestId, kind, reachability.channel, outcome.result, outcome.error),
        )
    }

    private fun sendReminderOnce(
        person: PersonModel,
        reachability: Reachability,
        requestId: Uuid,
        reminderDueAt: LocalDateTime,
        content: NotificationContent,
    ): NotificationModel? {
        val claimedId = notificationRepository.claimReminder(
            NotificationRequest(
                person.id,
                requestId,
                NotificationKind.REMINDER,
                reachability.channel,
                NotificationResult.FAILED,
                INTERRUPTED_ERROR,
                reminderDueAt,
            ),
        ) ?: return null
        val outcome = try {
            deliver(person, NotificationKind.REMINDER, reachability, content)
        } catch (@Suppress("TooGenericExceptionCaught") exception: Exception) {
            notificationRepository.updateOutcome(claimedId, NotificationResult.FAILED, exception.message)
            throw exception
        }
        return notificationRepository.updateOutcome(claimedId, outcome.result, outcome.error)
    }

    private fun findReachabilities(persons: List<PersonModel>, content: NotificationContent): Map<Uuid, Reachability> =
        reachabilityRepository.findByPersonIds(persons.map { it.id }).mapValues { (_, reachability) ->
            if (content.push == null) reachability.withoutPush() else reachability
        }

    private fun deliver(
        person: PersonModel,
        kind: NotificationKind,
        reachability: Reachability,
        content: NotificationContent,
    ): Outcome = when (reachability) {
        is Reachability.Push -> deliverPush(
            person,
            kind,
            reachability.targets,
            checkNotNull(content.push) { "Push reachability requires push content." },
        )

        is Reachability.Email -> deliverMail(
            person,
            kind,
            MailRecipient(reachability.emailAddress, person.firstName, reachability.personalLinkUrl),
            content.composeMail,
        )

        Reachability.Manual -> Outcome(NotificationResult.NOT_SENT)
    }

    private fun deliverMail(
        person: PersonModel,
        kind: NotificationKind,
        recipient: MailRecipient,
        composeMail: (MailRecipient) -> MailMessage,
    ): Outcome = try {
        mailSender.send(composeMail(recipient))
        Outcome(NotificationResult.SENT)
    } catch (exception: MailDeliveryException) {
        logger.warn("Notification {} to person {} failed.", kind, person.id, exception)
        Outcome(NotificationResult.FAILED, exception.message)
    }

    private fun deliverPush(
        person: PersonModel,
        kind: NotificationKind,
        targets: List<BoundDevicePushTarget>,
        content: PushContent,
    ): Outcome = try {
        val results = pushSender.send(targets.map { it.expoPushToken }, content)
        boundDevicePushRepository.disablePush(
            targets.zip(results)
                .filter { (_, result) -> result.status == PushDeliveryStatus.DEVICE_NOT_REGISTERED }
                .map { (target, _) -> target.deviceId },
        )
        if (results.any { it.status == PushDeliveryStatus.ACCEPTED }) {
            Outcome(NotificationResult.SENT)
        } else {
            Outcome(NotificationResult.FAILED, results.firstNotNullOfOrNull { it.error } ?: NO_DEVICE_ERROR)
        }
    } catch (exception: PushDeliveryException) {
        logger.warn("Push notification {} to person {} failed.", kind, person.id, exception)
        Outcome(NotificationResult.FAILED, exception.message)
    }

    private class Outcome(val result: NotificationResult, val error: String? = null)

    private companion object {
        const val INTERRUPTED_ERROR = "Versand nicht abgeschlossen"
        const val NO_DEVICE_ERROR = "Kein Gerät hat den Push angenommen"
    }
}
