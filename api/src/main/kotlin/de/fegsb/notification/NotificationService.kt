package de.fegsb.notification

import de.fegsb.availability.AvailabilityPlanningRepository
import de.fegsb.availability.AvailabilityRequestModel
import de.fegsb.availability.AvailabilityRequestRepository
import de.fegsb.availability.AvailabilityRequestStartedListener
import de.fegsb.availability.AvailabilityResponseStatus
import de.fegsb.availability.NotificationChannel
import de.fegsb.core.EntityNotFoundException
import de.fegsb.core.ProblemCode
import de.fegsb.core.ProblemException
import de.fegsb.person.PersonModel
import de.fegsb.person.PersonRepository
import de.fegsb.user.UserRepository
import kotlinx.datetime.LocalDateTime
import org.slf4j.LoggerFactory
import kotlin.time.Instant
import kotlin.uuid.Uuid

class NotificationService(
    private val availabilityPlanningRepository: AvailabilityPlanningRepository,
    private val availabilityRequestRepository: AvailabilityRequestRepository,
    private val personRepository: PersonRepository,
    private val userRepository: UserRepository,
    private val notificationDispatcher: NotificationDispatcher,
) : AvailabilityRequestStartedListener {
    private val logger = LoggerFactory.getLogger(NotificationService::class.java)
    private val mailComposer = NotificationMailComposer()
    private val pushComposer = NotificationPushComposer()

    override fun onStarted(request: AvailabilityRequestModel) {
        val plannerName = findPlannerName(request)
        val personIds = availabilityPlanningRepository.getPlanning(request.id) {}.persons.map { it.id }
        notificationDispatcher.sendInBackground(
            findNotPausedPersons(personIds),
            request.id,
            NotificationKind.REQUEST_STARTED,
            NotificationContent(pushComposer.availabilityRequest(request)) { recipient ->
                mailComposer.requestStarted(recipient, request, plannerName)
            },
        )
    }

    fun remind(requestId: Uuid, requireAllowedToPlan: (ministryId: Uuid) -> Unit): ReminderModel {
        val planning = availabilityPlanningRepository.getPlanning(requestId, requireAllowedToPlan)
        if (planning.request.closedAt != null) {
            throw ProblemException(ProblemCode.ABFRAGE_ABGESCHLOSSEN, "Availability request $requestId is closed.")
        }
        val openPersons = planning.persons.filter { it.responseStatus != AvailabilityResponseStatus.COMPLETE }
        val channelByPersonId = openPersons.associate { it.id to it.channel }
        val recipients = findNotPausedPersons(openPersons.map { it.id })
        notificationDispatcher.sendInBackground(
            recipients,
            requestId,
            NotificationKind.REMINDER,
            NotificationContent(pushComposer.availabilityRequest(planning.request)) { recipient ->
                mailComposer.reminder(recipient, planning.request)
            },
        )
        val channels = recipients.map { channelByPersonId.getValue(it.id) }
        return ReminderModel(
            pushCount = channels.count { it == NotificationChannel.PUSH },
            emailCount = channels.count { it == NotificationChannel.EMAIL },
            manualCount = channels.count { it == NotificationChannel.MANUAL },
        )
    }

    fun sendDueReminders(now: Instant) {
        availabilityRequestRepository.findAll()
            .filter { it.closedAt == null }
            .forEach { request ->
                val dueTime = ReminderSchedule.latestDueTime(request.deadline, request.createdAt, now)
                if (dueTime != null) sendReminderDueAt(request, dueTime)
            }
    }

    private fun sendReminderDueAt(request: AvailabilityRequestModel, dueTime: LocalDateTime) {
        val planning = availabilityPlanningRepository.getPlanning(request.id) {}
        val openPersonIds = planning.persons
            .filter { it.responseStatus != AvailabilityResponseStatus.COMPLETE }
            .map { it.id }
        findNotPausedPersons(openPersonIds)
            .forEach { person ->
                try {
                    notificationDispatcher.sendReminderOnce(
                        person,
                        request.id,
                        dueTime,
                        NotificationContent(pushComposer.availabilityRequest(request)) { recipient ->
                            mailComposer.reminder(recipient, request)
                        },
                    )
                } catch (@Suppress("TooGenericExceptionCaught") exception: Exception) {
                    logger.error("Reminder for request {} to person {} failed.", request.id, person.id, exception)
                }
            }
    }

    fun sendPersonalLink(personId: Uuid): NotificationModel {
        val person = personRepository.findById(personId) ?: throw EntityNotFoundException("Person", personId)
        return notificationDispatcher.send(
            person,
            requestId = null,
            NotificationKind.PERSONAL_LINK,
            NotificationContent.mailOnly(mailComposer::personalLink),
        )
    }

    private fun findNotPausedPersons(personIds: List<Uuid>): List<PersonModel> = personIds
        .mapNotNull { personRepository.findById(it) }
        .filter { it.pause == null }

    private fun findPlannerName(request: AvailabilityRequestModel): String? = request.createdByUserId
        ?.let { userRepository.findById(it) }
        ?.let { personRepository.findById(it.personId) }
        ?.let { "${it.firstName} ${it.lastName}" }
}
