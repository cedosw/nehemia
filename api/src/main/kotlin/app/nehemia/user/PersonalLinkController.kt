package app.nehemia.user

import app.nehemia.core.Controller
import app.nehemia.core.EntityNotFoundException
import app.nehemia.core.describeJson
import app.nehemia.core.requirePlanningPermissionInAnyOf
import app.nehemia.person.PersonRoleRepository
import io.ktor.http.*
import io.ktor.server.application.*
import io.ktor.server.resources.delete
import io.ktor.server.resources.get
import io.ktor.server.resources.post
import io.ktor.server.response.*
import io.ktor.server.routing.Route
import io.ktor.utils.io.ExperimentalKtorApi
import org.koin.core.component.KoinComponent
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

@OptIn(ExperimentalKtorApi::class, ExperimentalUuidApi::class)
class PersonalLinkController(
    private val personalLinkRepository: PersonalLinkRepository,
    private val personRoleRepository: PersonRoleRepository,
) : KoinComponent,
    Controller {
    override fun registerRoutes(route: Route) {
        route.apply {
            post<PersonalLinkReplacement> { replacement ->
                requirePlanningPermissionForLinkOf(call, replacement.personId)
                call.respond(
                    personalLinkRepository.replaceForPerson(replacement.personId, replacement.signOutDevices),
                )
            }.describeJson<PersonalLinkModel>("createPersonalLink", HttpStatusCode.NotFound)
            get<PersonalLinks> { personalLinks ->
                requirePlanningPermissionForLinkOf(call, personalLinks.personId)
                val link = personalLinkRepository.findValidForPerson(personalLinks.personId)
                call.respond(link ?: throw EntityNotFoundException("Personal link of person", personalLinks.personId))
            }.describeJson<PersonalLinkModel>("getPersonalLink", HttpStatusCode.NotFound)
            delete<PersonalLinks> { personalLinks ->
                requirePlanningPermissionForLinkOf(call, personalLinks.personId)
                val isRevoked = personalLinkRepository.revokeForPerson(personalLinks.personId)
                call.respond(PersonalLinkRevocationModel(isRevoked))
            }.describeJson<PersonalLinkRevocationModel>("revokePersonalLink", HttpStatusCode.NotFound)
        }
    }

    private fun requirePlanningPermissionForLinkOf(call: ApplicationCall, personId: Uuid) {
        val ministryIds = personRoleRepository.findByPersonId(personId).map { it.ministry.id }
        call.requirePlanningPermissionInAnyOf(ministryIds)
    }
}
