package de.fegsb.person

import de.fegsb.core.Controller
import io.ktor.http.*
import io.ktor.server.request.*
import io.ktor.server.resources.delete
import io.ktor.server.resources.get
import io.ktor.server.resources.post
import io.ktor.server.resources.put
import io.ktor.server.response.*
import io.ktor.server.routing.Route
import org.koin.core.component.KoinComponent

class PersonController(private val personRepository: PersonRepository) :
    KoinComponent,
    Controller {
    override fun registerRoutes(route: Route) {
        route.apply {
            get<Persons> {
                val listOfPersons = personRepository.findAll()
                call.respond(listOfPersons)
            }
            get<Persons.Person> { person ->
                val foundPerson = personRepository.findById(person.id)

                foundPerson?.let {
                    call.respond(it)
                } ?: call.respond(HttpStatusCode.NotFound)
            }
            post<Persons> {
                val createPersonRequest = call.receive<PersonRequest>()
                val createdPerson = personRepository.create(createPersonRequest)
                call.respond(createdPerson)
            }
            put<Persons.Person> { person ->
                val updatePersonRequest = call.receive<PersonRequest>()
                val updatedPerson = personRepository.update(person.id, updatePersonRequest)
                call.respond(updatedPerson)
            }
            delete<Persons.Person> { person ->
                val isDeleted = personRepository.deleteById(person.id)

                call.respond(mapOf("isDeleted" to isDeleted))
            }
        }
    }
}
