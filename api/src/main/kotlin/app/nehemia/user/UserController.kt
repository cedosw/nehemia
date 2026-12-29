@file:OptIn(kotlin.uuid.ExperimentalUuidApi::class)

package app.nehemia.user

import app.nehemia.core.ConflictException
import app.nehemia.core.Controller
import app.nehemia.core.EntityNotFoundException
import app.nehemia.core.authenticatedUserId
import app.nehemia.core.describeJson
import app.nehemia.core.requireAllPermissions
import io.ktor.http.*
import io.ktor.server.application.ApplicationCall
import io.ktor.server.request.*
import io.ktor.server.resources.*
import io.ktor.server.resources.post
import io.ktor.server.resources.put
import io.ktor.server.response.*
import io.ktor.server.routing.Route
import io.ktor.utils.io.ExperimentalKtorApi
import org.koin.core.component.KoinComponent
import kotlin.uuid.Uuid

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

                call.respond(foundUser ?: throw EntityNotFoundException("User", user.id))
            }.describeJson<UserModel>("getUser", HttpStatusCode.NotFound)
            post<Users> {
                call.requireAllPermissions()
                val createUserRequest = call.receive<UserRequest>()

                if (userRepository.findByPersonId(createUserRequest.personId) != null) {
                    throw ConflictException("Person already has a user account.")
                }

                val createdUser = userRepository.create(createUserRequest)
                call.respond(createdUser)
            }.describeJson<UserRequest, UserModel>("createUser", HttpStatusCode.Conflict)
            put<Users.User> { user ->
                call.requireAllPermissions()
                val updateUserRequest = call.receive<UserRequest>()
                call.requireNotLockingOrArchivingSelf(user.id, updateUserRequest.status)
                val updatedUser = userRepository.update(user.id, updateUserRequest)
                call.respond(updatedUser)
            }.describeJson<UserRequest, UserModel>("updateUser", HttpStatusCode.NotFound, HttpStatusCode.Conflict)
            delete<Users.User> { user ->
                call.requireAllPermissions()
                val isDeleted = userRepository.deleteById(user.id)

                call.respond(mapOf("isDeleted" to isDeleted))
            }.describeJson<Map<String, Boolean>>("deleteUser")
        }
    }
}

private fun ApplicationCall.requireNotLockingOrArchivingSelf(userId: Uuid, newStatus: UserStatus) {
    if (userId == authenticatedUserId() && newStatus.isBlocked) {
        throw ConflictException("Users may not lock or archive themselves.")
    }
}
