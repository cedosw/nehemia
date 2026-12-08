@file:OptIn(kotlin.uuid.ExperimentalUuidApi::class)

package de.fegsb.user

import de.fegsb.core.Controller
import de.fegsb.core.describeJson
import io.ktor.http.*
import io.ktor.server.request.*
import io.ktor.server.resources.*
import io.ktor.server.resources.post
import io.ktor.server.resources.put
import io.ktor.server.response.*
import io.ktor.server.routing.Route
import io.ktor.utils.io.ExperimentalKtorApi
import org.koin.core.component.KoinComponent

@OptIn(ExperimentalKtorApi::class)
class UserController(private val userRepository: UserRepository) :
    KoinComponent,
    Controller {
    override fun registerRoutes(route: Route) {
        route.apply {
            get<Users> {
                val listOfUsers = userRepository.findAll()
                call.respond(listOfUsers)
            }.describeJson<List<UserModel>>("listUsers")
            get<Users.User> { user ->
                val foundUser = userRepository.findById(user.id)

                foundUser?.let {
                    call.respond(it)
                } ?: call.respond(HttpStatusCode.NotFound)
            }.describeJson<UserModel>("getUser", HttpStatusCode.NotFound)
            post<Users> {
                val createUserRequest = call.receive<UserRequest>()

                val existingUser = userRepository.findByPersonId(createUserRequest.personId)
                if (existingUser != null) {
                    call.respond(HttpStatusCode.Conflict, "Person already has a user account.")
                    return@post
                }

                val createdUser = userRepository.create(createUserRequest)
                call.respond(createdUser)
            }.describeJson<UserRequest, UserModel>("createUser", HttpStatusCode.Conflict)
            put<Users.User> { user ->
                val updateUserRequest = call.receive<UserRequest>()
                val updatedUser = userRepository.update(user.id, updateUserRequest)
                call.respond(updatedUser)
            }.describeJson<UserRequest, UserModel>("updateUser", HttpStatusCode.NotFound)
            delete<Users.User> { user ->
                val isDeleted = userRepository.deleteById(user.id)

                call.respond(mapOf("isDeleted" to isDeleted))
            }.describeJson<Map<String, Boolean>>("deleteUser")
        }
    }
}
