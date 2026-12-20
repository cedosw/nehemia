package de.fegsb.notification

import de.fegsb.core.Controller
import de.fegsb.core.describeJson
import de.fegsb.core.requirePlanningPermission
import de.fegsb.core.requirePlanningPermissionInAnyOf
import de.fegsb.person.PersonRoleRepository
import io.ktor.http.*
import io.ktor.server.resources.post
import io.ktor.server.response.*
import io.ktor.server.routing.Route
import io.ktor.utils.io.ExperimentalKtorApi
import org.koin.core.component.KoinComponent

@OptIn(ExperimentalKtorApi::class)
class NotificationController(
    private val notificationService: NotificationService,
    private val personRoleRepository: PersonRoleRepository,
) : KoinComponent,
    Controller {
    override fun registerRoutes(route: Route) {
        route.apply {
            post<AvailabilityRequestReminders> { reminders ->
                call.respond(notificationService.remind(reminders.id, call::requirePlanningPermission))
            }.describeJson<ReminderModel>(
                "remindAvailabilityRequest",
                HttpStatusCode.NotFound,
                HttpStatusCode.Conflict,
            )

            post<PersonalLinkMails> { mails ->
                val ministryIds = personRoleRepository.findByPersonId(mails.personId).map { it.ministry.id }
                call.requirePlanningPermissionInAnyOf(ministryIds)
                call.respond(notificationService.sendPersonalLink(mails.personId))
            }.describeJson<NotificationModel>("sendPersonalLink", HttpStatusCode.NotFound)
        }
    }
}
