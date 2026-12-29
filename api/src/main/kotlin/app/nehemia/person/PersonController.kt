package app.nehemia.person

import app.nehemia.core.Controller
import app.nehemia.core.EntityNotFoundException
import app.nehemia.core.describeJson
import io.ktor.http.*
import io.ktor.server.request.*
import io.ktor.server.resources.delete
import io.ktor.server.resources.get
import io.ktor.server.resources.post
import io.ktor.server.resources.put
import io.ktor.server.response.*
import io.ktor.server.routing.Route
import io.ktor.utils.io.ExperimentalKtorApi
import org.koin.core.component.KoinComponent

@OptIn(ExperimentalKtorApi::class)
class PersonController(private val personRepository: PersonRepository) :
    KoinComponent,
    Controller {
    override fun registerRoutes(route: Route) {
        route.apply {
            get<Persons> {
                val listOfPersons = personRepository.findAll()
                call.respond(listOfPersons)
            }.describeJson<List<PersonModel>>("listPersons")
            get<Persons.Person> { person ->
                val foundPerson = personRepository.findById(person.id)

                call.respond(foundPerson ?: throw EntityNotFoundException("Person", person.id))
            }.describeJson<PersonModel>("getPerson", HttpStatusCode.NotFound)
            post<Persons> {
                val createPersonRequest = call.receive<PersonRequest>().also { request -> request.validate() }
                val createdPerson = personRepository.create(createPersonRequest)
                call.respond(createdPerson)
            }.describeJson<PersonRequest, PersonModel>("createPerson", HttpStatusCode.BadRequest)
            put<Persons.Person> { person ->
                val updatePersonRequest = call.receive<PersonRequest>().also { request -> request.validate() }
                val updatedPerson = personRepository.update(person.id, updatePersonRequest)
                call.respond(updatedPerson)
            }.describeJson<PersonRequest, PersonModel>(
                "updatePerson",
                HttpStatusCode.BadRequest,
                HttpStatusCode.NotFound,
            )
            delete<Persons.Person> { person ->
                val isDeleted = personRepository.deleteById(person.id)

                call.respond(mapOf("isDeleted" to isDeleted))
            }.describeJson<Map<String, Boolean>>("deletePerson")
        }
    }
}
