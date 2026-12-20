package de.fegsb.notification

import de.fegsb.availability.NotificationChannel
import de.fegsb.person.PersonModel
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
    private val mailSender: MailSender,
    private val backgroundScope: CoroutineScope,
) {
    private val logger = LoggerFactory.getLogger(NotificationDispatcher::class.java)

    fun sendInBackground(
        persons: List<PersonModel>,
        requestId: Uuid,
        kind: NotificationKind,
        composeMail: (MailRecipient) -> MailMessage,
    ) {
        backgroundScope.launch {
            persons.forEach { person ->
                try {
                    send(person, requestId, kind, composeMail = composeMail)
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
        composeMail: (MailRecipient) -> MailMessage,
    ): NotificationModel {
        val delivery = resolveDelivery(person)
        val outcome = deliver(person, kind, delivery, composeMail)
        return notificationRepository.record(
            NotificationRequest(person.id, requestId, kind, delivery.channel, outcome.result, outcome.error),
        )
    }

    fun sendReminderOnce(
        person: PersonModel,
        requestId: Uuid,
        reminderDueAt: LocalDateTime,
        composeMail: (MailRecipient) -> MailMessage,
    ): NotificationModel? {
        val delivery = resolveDelivery(person)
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
            deliver(person, NotificationKind.REMINDER, delivery, composeMail)
        } catch (@Suppress("TooGenericExceptionCaught") exception: Exception) {
            notificationRepository.updateOutcome(claimedId, NotificationResult.FAILED, exception.message)
            throw exception
        }
        return notificationRepository.updateOutcome(claimedId, outcome.result, outcome.error)
    }

    private fun resolveDelivery(person: PersonModel): Delivery {
        val emailAddress = person.emailAddresses.firstOrNull { it.isNotBlank() }
        val personalLinkUrl = personalLinkRepository.findValidForPerson(person.id)?.url
        return Delivery(emailAddress, personalLinkUrl, NotificationChannel.of(emailAddress, personalLinkUrl))
    }

    private fun deliver(
        person: PersonModel,
        kind: NotificationKind,
        delivery: Delivery,
        composeMail: (MailRecipient) -> MailMessage,
    ): Outcome {
        if (delivery.emailAddress == null || delivery.personalLinkUrl == null ||
            delivery.channel == NotificationChannel.MANUAL
        ) {
            return Outcome(NotificationResult.NOT_SENT)
        }
        return try {
            mailSender.send(
                composeMail(MailRecipient(delivery.emailAddress, person.firstName, delivery.personalLinkUrl)),
            )
            Outcome(NotificationResult.SENT)
        } catch (exception: MailDeliveryException) {
            logger.warn("Notification {} to person {} failed.", kind, person.id, exception)
            Outcome(NotificationResult.FAILED, exception.message)
        }
    }

    private class Delivery(val emailAddress: String?, val personalLinkUrl: String?, val channel: NotificationChannel)

    private class Outcome(val result: NotificationResult, val error: String? = null)

    private companion object {
        const val INTERRUPTED_ERROR = "Versand nicht abgeschlossen"
    }
}
