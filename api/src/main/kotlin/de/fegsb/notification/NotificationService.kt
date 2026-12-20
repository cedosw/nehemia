package de.fegsb.notification

import de.fegsb.availability.AvailabilityPlanningRepository
import de.fegsb.availability.AvailabilityRequestModel
import de.fegsb.availability.AvailabilityRequestStartedListener
import de.fegsb.availability.AvailabilityResponseStatus
import de.fegsb.core.EntityNotFoundException
import de.fegsb.core.ProblemCode
import de.fegsb.core.ProblemException
import de.fegsb.person.PersonModel
import de.fegsb.person.PersonRepository
import de.fegsb.person.PersonStatus
import de.fegsb.user.PersonalLinkRepository
import de.fegsb.user.UserRepository
import org.slf4j.LoggerFactory
import kotlin.uuid.Uuid

class NotificationService(
    private val availabilityPlanningRepository: AvailabilityPlanningRepository,
    private val personRepository: PersonRepository,
    private val personalLinkRepository: PersonalLinkRepository,
    private val userRepository: UserRepository,
    private val notificationRepository: NotificationRepository,
    private val mailSender: MailSender,
) : AvailabilityRequestStartedListener {
    private val logger = LoggerFactory.getLogger(NotificationService::class.java)
    private val mailComposer = NotificationMailComposer()

    override fun onStarted(request: AvailabilityRequestModel) {
        val plannerName = findPlannerName(request)
        val personIds = availabilityPlanningRepository.getPlanning(request.id) {}.persons.map { it.id }
        notifyPersons(personIds, request.id, NotificationKind.REQUEST_STARTED) { recipient ->
            mailComposer.requestStarted(recipient, request, plannerName)
        }
    }

    fun remind(requestId: Uuid, requireAllowedToPlan: (areaId: Uuid) -> Unit): ReminderModel {
        val planning = availabilityPlanningRepository.getPlanning(requestId, requireAllowedToPlan)
        if (planning.request.closedAt != null) {
            throw ProblemException(ProblemCode.ABFRAGE_ABGESCHLOSSEN, "Availability request $requestId is closed.")
        }
        val openPersonIds = planning.persons
            .filter { it.responseStatus != AvailabilityResponseStatus.COMPLETE }
            .map { it.id }
        val notifications = notifyPersons(openPersonIds, requestId, NotificationKind.REMINDER) { recipient ->
            mailComposer.reminder(recipient, planning.request)
        }
        return ReminderModel(
            emailCount = notifications.count { it.channel == NotificationChannel.EMAIL },
            manualCount = notifications.count { it.channel == NotificationChannel.MANUAL },
        )
    }

    fun sendPersonalLink(personId: Uuid): NotificationModel {
        val person = personRepository.findById(personId) ?: throw EntityNotFoundException("Person", personId)
        return notify(person, requestId = null, NotificationKind.PERSONAL_LINK, mailComposer::personalLink)
    }

    private fun notifyPersons(
        personIds: List<Uuid>,
        requestId: Uuid,
        kind: NotificationKind,
        composeMail: (MailRecipient) -> MailMessage,
    ): List<NotificationModel> = personIds
        .mapNotNull { personRepository.findById(it) }
        .filter { it.status == PersonStatus.ACTIVE }
        .map { notify(it, requestId, kind, composeMail) }

    private fun notify(
        person: PersonModel,
        requestId: Uuid?,
        kind: NotificationKind,
        composeMail: (MailRecipient) -> MailMessage,
    ): NotificationModel {
        val emailAddress = person.emailAddresses.firstOrNull { it.isNotBlank() }
        val personalLinkUrl = personalLinkRepository.findValidForPerson(person.id)?.url
        val channel = NotificationChannel.of(emailAddress, personalLinkUrl)
        fun record(result: NotificationResult, error: String? = null) = notificationRepository.record(
            NotificationRequest(person.id, requestId, kind, channel, result, error),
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

    private fun findPlannerName(request: AvailabilityRequestModel): String? = request.createdByUserId
        ?.let { userRepository.findById(it) }
        ?.let { personRepository.findById(it.personId) }
        ?.let { "${it.firstName} ${it.lastName}" }
}
