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
        content: NotificationContent,
    ) {
        backgroundScope.launch {
            persons.forEach { person ->
                try {
                    send(person, requestId, kind, content)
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
        content: NotificationContent,
    ): NotificationModel {
        val delivery = resolveDelivery(person, content)
        val outcome = deliver(person, kind, delivery, content)
        return notificationRepository.record(
            NotificationRequest(person.id, requestId, kind, delivery.channel, outcome.result, outcome.error),
        )
    }

    fun sendReminderOnce(
        person: PersonModel,
        requestId: Uuid,
        reminderDueAt: LocalDateTime,
        content: NotificationContent,
    ): NotificationModel? {
        val delivery = resolveDelivery(person, content)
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
            deliver(person, NotificationKind.REMINDER, delivery, content)
        } catch (@Suppress("TooGenericExceptionCaught") exception: Exception) {
            notificationRepository.updateOutcome(claimedId, NotificationResult.FAILED, exception.message)
            throw exception
        }
        return notificationRepository.updateOutcome(claimedId, outcome.result, outcome.error)
    }

    private fun resolveDelivery(person: PersonModel, content: NotificationContent): Delivery {
        val emailAddress = person.emailAddresses.firstOrNull { it.isNotBlank() }
        val personalLinkUrl = personalLinkRepository.findValidForPerson(person.id)?.url
        val pushTargets = if (content.push ==
            null
        ) {
            emptyList()
        } else {
            boundDevicePushRepository.findPushTargets(person.id)
        }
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
        content: NotificationContent,
    ): Outcome = when {
        delivery.channel == NotificationChannel.PUSH && content.push != null ->
            deliverPush(person, kind, delivery.pushTargets, content.push)

        delivery.channel == NotificationChannel.EMAIL && delivery.mailRecipient != null ->
            deliverMail(person, kind, delivery.mailRecipient, content.composeMail)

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
