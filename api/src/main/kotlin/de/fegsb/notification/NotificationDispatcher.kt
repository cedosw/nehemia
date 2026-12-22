package de.fegsb.notification

import de.fegsb.availability.NotificationChannel
import de.fegsb.person.PersonModel
import de.fegsb.user.BoundDevicePushRepository
import de.fegsb.user.BoundDevicePushTarget
import de.fegsb.user.PersonalLinkRepository
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.launch
import kotlinx.datetime.LocalDateTime
import org.slf4j.LoggerFactory
import kotlin.uuid.Uuid

class NotificationDispatcher(
    private val personalLinkRepository: PersonalLinkRepository,
    private val notificationRepository: NotificationRepository,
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
        pushContent: PushContent?,
        composeMail: (MailRecipient) -> MailMessage,
    ) {
        backgroundScope.launch {
            persons.forEach { person ->
                try {
                    send(person, requestId, kind, pushContent, composeMail)
                } catch (exception: CancellationException) {
                    throw exception
                } catch (@Suppress("TooGenericExceptionCaught") exception: Exception) {
                    logger.error("Notification {} to person {} failed.", kind, person.id, exception)
                }
            }
        }
    }

    fun send(
        person: PersonModel,
        requestId: Uuid?,
        kind: NotificationKind,
        pushContent: PushContent?,
        composeMail: (MailRecipient) -> MailMessage,
    ): NotificationModel {
        val delivery = resolveDelivery(person, pushContent)
        val outcome = deliver(person, kind, delivery, pushContent, composeMail)
        return notificationRepository.record(
            NotificationRequest(person.id, requestId, kind, delivery.channel, outcome.result, outcome.error),
        )
    }

    fun sendReminderOnce(
        person: PersonModel,
        requestId: Uuid,
        reminderDueAt: LocalDateTime,
        pushContent: PushContent,
        composeMail: (MailRecipient) -> MailMessage,
    ): NotificationModel? {
        val delivery = resolveDelivery(person, pushContent)
        val claimedId = notificationRepository.claimReminder(
            NotificationRequest(
                person.id,
                requestId,
                NotificationKind.REMINDER,
                delivery.channel,
                NotificationResult.FAILED,
                INTERRUPTED_ERROR,
                reminderDueAt,
            ),
        ) ?: return null
        val outcome = try {
            deliver(person, NotificationKind.REMINDER, delivery, pushContent, composeMail)
        } catch (@Suppress("TooGenericExceptionCaught") exception: Exception) {
            notificationRepository.updateOutcome(claimedId, NotificationResult.FAILED, exception.message)
            throw exception
        }
        return notificationRepository.updateOutcome(claimedId, outcome.result, outcome.error)
    }

    private fun resolveDelivery(person: PersonModel, pushContent: PushContent?): Delivery {
        val emailAddress = person.emailAddresses.firstOrNull { it.isNotBlank() }
        val personalLinkUrl = personalLinkRepository.findValidForPerson(person.id)?.url
        val pushTargets = if (pushContent == null) emptyList() else boundDevicePushRepository.findPushTargets(person.id)
        return Delivery(
            mailRecipient = if (emailAddress != null && personalLinkUrl != null) {
                MailRecipient(emailAddress, person.firstName, personalLinkUrl)
            } else {
                null
            },
            pushTargets = pushTargets,
            channel = NotificationChannel.of(emailAddress, personalLinkUrl, pushTargets.isNotEmpty()),
        )
    }

    private fun deliver(
        person: PersonModel,
        kind: NotificationKind,
        delivery: Delivery,
        pushContent: PushContent?,
        composeMail: (MailRecipient) -> MailMessage,
    ): Outcome = when {
        delivery.channel == NotificationChannel.PUSH && pushContent != null ->
            deliverPush(person, kind, delivery.pushTargets, pushContent)

        delivery.channel == NotificationChannel.EMAIL && delivery.mailRecipient != null ->
            deliverMail(person, kind, delivery.mailRecipient, composeMail)

        else -> Outcome(NotificationResult.NOT_SENT)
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
        targets.zip(results)
            .filter { (_, result) -> result.status == PushDeliveryStatus.DEVICE_NOT_REGISTERED }
            .forEach { (target, _) -> boundDevicePushRepository.disablePush(target.deviceId) }
        if (results.any { it.status == PushDeliveryStatus.ACCEPTED }) {
            Outcome(NotificationResult.SENT)
        } else {
            Outcome(NotificationResult.FAILED, results.firstNotNullOfOrNull { it.error } ?: NO_DEVICE_ERROR)
        }
    } catch (exception: PushDeliveryException) {
        logger.warn("Push notification {} to person {} failed.", kind, person.id, exception)
        Outcome(NotificationResult.FAILED, exception.message)
    }

    private class Delivery(
        val mailRecipient: MailRecipient?,
        val pushTargets: List<BoundDevicePushTarget>,
        val channel: NotificationChannel,
    )

    private class Outcome(val result: NotificationResult, val error: String? = null)

    private companion object {
        const val INTERRUPTED_ERROR = "Versand nicht abgeschlossen"
        const val NO_DEVICE_ERROR = "Kein Gerät hat den Push angenommen"
    }
}
