package de.fegsb.user

import de.fegsb.core.Controller
import de.fegsb.core.LINK_AUTHENTICATION
import de.fegsb.core.describeJson
import de.fegsb.core.linkIdentity
import de.fegsb.person.PersonRepository
import io.ktor.server.resources.get
import io.ktor.server.response.*
import io.ktor.server.routing.Route
import io.ktor.utils.io.ExperimentalKtorApi
import org.koin.core.component.KoinComponent

@OptIn(ExperimentalKtorApi::class)
class MeController(private val personRepository: PersonRepository) :
    KoinComponent,
    Controller {
    override val authentication = LINK_AUTHENTICATION

    override fun registerRoutes(route: Route) {
        route.get<Me> {
            val person = personRepository.findById(call.linkIdentity().personId)
                ?: error("Person of an authenticated link not found.")
            call.respond(MeModel(firstName = person.firstName, lastName = person.lastName))
        }.describeJson<MeModel>("getMe")
    }
}
