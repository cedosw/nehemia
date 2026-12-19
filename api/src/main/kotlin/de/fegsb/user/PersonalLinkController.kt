package de.fegsb.user

import de.fegsb.core.Controller
import de.fegsb.core.EntityNotFoundException
import de.fegsb.core.describeJson
import io.ktor.http.*
import io.ktor.server.resources.delete
import io.ktor.server.resources.get
import io.ktor.server.resources.post
import io.ktor.server.response.*
import io.ktor.server.routing.Route
import io.ktor.utils.io.ExperimentalKtorApi
import org.koin.core.component.KoinComponent

@OptIn(ExperimentalKtorApi::class)
class PersonalLinkController(private val personalLinkRepository: PersonalLinkRepository) :
    KoinComponent,
    Controller {
    override fun registerRoutes(route: Route) {
        route.apply {
            post<PersonalLinks> { personalLinks ->
                call.respond(personalLinkRepository.replaceForPerson(personalLinks.personId))
            }.describeJson<PersonalLinkModel>("createPersonalLink", HttpStatusCode.NotFound)
            get<PersonalLinks> { personalLinks ->
                val link = personalLinkRepository.findValidForPerson(personalLinks.personId)
                call.respond(link ?: throw EntityNotFoundException("Personal link of person", personalLinks.personId))
            }.describeJson<PersonalLinkModel>("getPersonalLink", HttpStatusCode.NotFound)
            delete<PersonalLinks> { personalLinks ->
                val isRevoked = personalLinkRepository.revokeForPerson(personalLinks.personId)
                call.respond(PersonalLinkRevocationModel(isRevoked))
            }.describeJson<PersonalLinkRevocationModel>("revokePersonalLink", HttpStatusCode.NotFound)
        }
    }
}
