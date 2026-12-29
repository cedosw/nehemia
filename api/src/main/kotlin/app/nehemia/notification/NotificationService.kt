package app.nehemia.notification

import app.nehemia.availability.AvailabilityPlanningRepository
import app.nehemia.availability.AvailabilityRequestModel
import app.nehemia.availability.AvailabilityRequestRepository
import app.nehemia.availability.AvailabilityRequestStartedListener
import app.nehemia.availability.AvailabilityResponseStatus
import app.nehemia.availability.NotificationChannel
import app.nehemia.availability.PlanningPersonModel
import app.nehemia.availability.PlanningWithReachability
import app.nehemia.availability.ReachabilityRepository
import app.nehemia.core.EntityNotFoundException
import app.nehemia.core.ProblemCode
import app.nehemia.core.ProblemException
import app.nehemia.person.PersonRepository
import app.nehemia.user.UserRepository
import kotlinx.datetime.LocalDateTime
import kotlin.time.Instant
import kotlin.uuid.Uuid

class NotificationService(
    private val availabilityPlanningRepository: AvailabilityPlanningRepository,
    private val availabilityRequestRepository: AvailabilityRequestRepository,
    private val reachabilityRepository: ReachabilityRepository,
    private val personRepository: PersonRepository,
    private val userRepository: UserRepository,
    private val notificationDispatcher: NotificationDispatcher,
) : AvailabilityRequestStartedListener {
    private val mailComposer = NotificationMailComposer()
    private val pushComposer = NotificationPushComposer()

    override fun onStarted(request: AvailabilityRequestModel) {
        val plannerName = findPlannerName(request)
        val planningWithReachability = availabilityPlanningRepository.getPlanningWithReachability(request.id) {}
        notificationDispatcher.sendInBackground(
            findNotPausedRecipients(planningWithReachability, planningWithReachability.planning.persons),
            request.id,
            NotificationKind.REQUEST_STARTED,
            NotificationContent(pushComposer.availabilityRequest(request)) { recipient ->
                mailComposer.requestStarted(recipient, request, plannerName)
            },
        )
    }

    fun remind(requestId: Uuid, requireAllowedToPlan: (ministryId: Uuid) -> Unit): ReminderModel {
        val planningWithReachability =
            availabilityPlanningRepository.getPlanningWithReachability(requestId, requireAllowedToPlan)
        val planning = planningWithReachability.planning
        if (planning.request.closedAt != null) {
            throw ProblemException(ProblemCode.ABFRAGE_ABGESCHLOSSEN, "Availability request $requestId is closed.")
        }
        val channels = notificationDispatcher.sendInBackground(
            findNotPausedRecipients(planningWithReachability, planning.persons.filterNot { it.isComplete() }),
            requestId,
            NotificationKind.REMINDER,
            NotificationContent(pushComposer.availabilityRequest(planning.request)) { recipient ->
                mailComposer.reminder(recipient, planning.request)
            },
        )
        return ReminderModel(
            pushCount = channels.values.count { it == NotificationChannel.PUSH },
            emailCount = channels.values.count { it == NotificationChannel.EMAIL },
            manualCount = channels.values.count { it == NotificationChannel.MANUAL },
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
        val planningWithReachability = availabilityPlanningRepository.getPlanningWithReachability(request.id) {}
        notificationDispatcher.sendRemindersOnce(
            findNotPausedRecipients(
                planningWithReachability,
                planningWithReachability.planning.persons.filterNot { it.isComplete() },
            ),
            request.id,
            dueTime,
            NotificationContent(pushComposer.availabilityRequest(request)) { recipient ->
                mailComposer.reminder(recipient, request)
            },
        )
    }

    fun sendPersonalLink(personId: Uuid): NotificationModel {
        val person = personRepository.findById(personId) ?: throw EntityNotFoundException("Person", personId)
        return notificationDispatcher.send(
            NotificationRecipient(person, reachabilityRepository.findByPersonIds(listOf(personId)).getValue(personId)),
            requestId = null,
            NotificationKind.PERSONAL_LINK,
            NotificationContent.mailOnly(mailComposer::personalLink),
        )
    }

    private fun PlanningPersonModel.isComplete() = responseStatus == AvailabilityResponseStatus.COMPLETE

    private fun findNotPausedRecipients(
        planningWithReachability: PlanningWithReachability,
        planningPersons: List<PlanningPersonModel>,
    ): List<NotificationRecipient> =
        personRepository.findByIds(planningPersons.map { it.id }).filter { it.pause == null }.map { person ->
            NotificationRecipient(person, planningWithReachability.reachabilities.getValue(person.id))
        }

    private fun findPlannerName(request: AvailabilityRequestModel): String? = request.createdByUserId
        ?.let { userRepository.findById(it) }
        ?.let { personRepository.findById(it.personId) }
        ?.let { "${it.firstName} ${it.lastName}" }
}
