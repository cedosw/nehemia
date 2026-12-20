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
        reminderDueAt: LocalDateTime? = null,
        composeMail: (MailRecipient) -> MailMessage,
    ): NotificationModel {
        val emailAddress = person.emailAddresses.firstOrNull { it.isNotBlank() }
        val personalLinkUrl = personalLinkRepository.findValidForPerson(person.id)?.url
        val channel = NotificationChannel.of(emailAddress, personalLinkUrl)
        fun record(result: NotificationResult, error: String? = null) = notificationRepository.record(
            NotificationRequest(person.id, requestId, kind, channel, result, error, reminderDueAt),
        )
        if (emailAddress == null || personalLinkUrl == null || channel == NotificationChannel.MANUAL) {
            return record(NotificationResult.NOT_SENT)
        }
        return try {
            mailSender.send(composeMail(MailRecipient(emailAddress, person.firstName, personalLinkUrl)))
            record(NotificationResult.SENT)
        } catch (exception: MailDeliveryException) {
            logger.warn("Notification {} to person {} failed.", kind, person.id, exception)
            record(NotificationResult.FAILED, exception.message)
        }
    }
}
