@file:OptIn(ExperimentalUuidApi::class)

package de.fegsb.user

import de.fegsb.core.ProblemCode
import de.fegsb.core.ProblemDetailsModel
import de.fegsb.person.AddressRequest
import de.fegsb.person.Gender
import de.fegsb.person.PersonModel
import de.fegsb.person.PersonRequest
import de.fegsb.person.PersonStatus
import de.fegsb.person.Persons
import de.fegsb.testApp
import de.fegsb.testclasses.BaseTest
import io.ktor.client.call.*
import io.ktor.client.plugins.resources.*
import io.ktor.client.request.*
import io.ktor.http.*
import kotlinx.datetime.toKotlinLocalDate
import org.junit.Test
import strikt.api.expectThat
import strikt.assertions.hasSize
import strikt.assertions.isEmpty
import strikt.assertions.isEqualTo
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

class UserControllerIntegrationTest : BaseTest() {

    @Test
    fun shouldGetUserList() = testApp {
        val initialUsers = httpClient.get(Users())
            .apply {
                expectThat(status).isEqualTo(HttpStatusCode.OK)
            }.body<List<UserModel>>()

        val initialSize = initialUsers.size

        val userCount = 3

        repeat(userCount) {
            httpClient.post(Users()) { setBody(randomUserRequest(createPerson())) }
        }

        httpClient.get(Users())
            .apply {
                expectThat(status).isEqualTo(HttpStatusCode.OK)
                expectThat(body<List<UserModel>>()).hasSize(initialSize + userCount)
            }
    }

    @Test
    fun shouldCreateUser() = testApp {
        val userRequest = randomUserRequest(createPerson())

        httpClient.post(Users()) { setBody(userRequest) }
            .apply {
                expectThat(status).isEqualTo(HttpStatusCode.OK)
                expectThat(body<UserModel>()) {
                    get { email }.isEqualTo(userRequest.email)
                    get { status }.isEqualTo(userRequest.status)
                    get { personId }.isEqualTo(userRequest.personId)
                }
            }
    }

    @Test
    fun shouldNotCreateMultipleUsersForSamePerson() = testApp {
        val person = createPerson()
        val userRequest = randomUserRequest(person)

        httpClient.post(Users()) { setBody(userRequest) }
            .apply {
                expectThat(status).isEqualTo(HttpStatusCode.OK)
            }

        val secondUserRequest = randomUserRequest(person)
        httpClient.post(Users()) { setBody(secondUserRequest) }
            .apply {
                expectThat(status).isEqualTo(HttpStatusCode.Conflict)
                expectThat(contentType()?.withoutParameters()).isEqualTo(ContentType.Application.ProblemJson)
                expectThat(body<ProblemDetailsModel>()) {
                    get { code }.isEqualTo(ProblemCode.KONFLIKT)
                    get { status }.isEqualTo(409)
                }
            }
    }

    @Test
    fun shouldUpdateUser() = testApp {
        val createUserRequest = randomUserRequest(createPerson())
        val createdUser = httpClient.post(Users()) { setBody(createUserRequest) }.body<UserModel>()

        val updateUserRequest = createUserRequest.copy(
            email = faker.internet().emailAddress(),
            status = UserStatus.LOCKED,
        )

        httpClient.put(Users.User(createdUser.id, Users())) { setBody(updateUserRequest) }
            .apply {
                expectThat(status).isEqualTo(HttpStatusCode.OK)
                expectThat(body<UserModel>()) {
                    get { email }.isEqualTo(updateUserRequest.email)
                    get { status }.isEqualTo(updateUserRequest.status)
                    get { personId }.isEqualTo(updateUserRequest.personId)
                }
            }
    }

    @Test
    fun shouldDeleteUser() = testApp {
        val createdUser = httpClient.post(Users()) { setBody(randomUserRequest(createPerson())) }.body<UserModel>()

        httpClient.get(Users.User(createdUser.id, Users()))
            .apply {
                expectThat(status).isEqualTo(HttpStatusCode.OK)
            }

        httpClient.delete(Users.User(createdUser.id, Users()))
            .apply {
                expectThat(status).isEqualTo(HttpStatusCode.OK)
                expectThat(body<Map<String, Boolean>>()) {
                    get { get("isDeleted") }.isEqualTo(true)
                }
            }

        httpClient.get(Users.User(createdUser.id, Users()))
            .apply {
                expectThat(status).isEqualTo(HttpStatusCode.NotFound)
            }
    }

    @Test
    fun shouldRespondNotFoundWhenUpdatingUnknownUser() = testApp {
        httpClient.put(Users.User(Uuid.random(), Users())) { setBody(randomUserRequest(createPerson())) }
            .apply {
                expectThat(status).isEqualTo(HttpStatusCode.NotFound)
            }
    }

    @Test
    fun shouldRespondBadRequestWhenCreatingUserForUnknownPerson() = testApp {
        val unknownPersonRequest = randomUserRequest(createPerson()).copy(personId = Uuid.random())
        val userCountBefore = httpClient.get(Users()).body<List<UserModel>>().size

        httpClient.post(Users()) { setBody(unknownPersonRequest) }
            .apply {
                expectThat(status).isEqualTo(HttpStatusCode.BadRequest)
                expectThat(contentType()?.withoutParameters()).isEqualTo(ContentType.Application.ProblemJson)
                expectThat(body<ProblemDetailsModel>()) {
                    get { code }.isEqualTo(ProblemCode.UNGUELTIGE_ANFRAGE)
                }
            }

        expectThat(httpClient.get(Users()).body<List<UserModel>>()).hasSize(userCountBefore)
    }

    @Test
    fun shouldRespondBadRequestAndKeepUserWhenUpdatingUserToUnknownPerson() = testApp {
        val createUserRequest = randomUserRequest(createPerson())
        val createdUser = httpClient.post(Users()) { setBody(createUserRequest) }.body<UserModel>()

        httpClient.put(Users.User(createdUser.id, Users())) {
            setBody(createUserRequest.copy(personId = Uuid.random(), status = UserStatus.LOCKED))
        }.apply {
            expectThat(status).isEqualTo(HttpStatusCode.BadRequest)
            expectThat(contentType()?.withoutParameters()).isEqualTo(ContentType.Application.ProblemJson)
            expectThat(body<ProblemDetailsModel>()) {
                get { code }.isEqualTo(ProblemCode.UNGUELTIGE_ANFRAGE)
            }
        }

        expectThat(httpClient.get(Users.User(createdUser.id, Users())).body<UserModel>()) {
            get { personId }.isEqualTo(createUserRequest.personId)
            get { status }.isEqualTo(createUserRequest.status)
        }
    }

    @Test
    fun shouldRespondNotFoundWhenUpdatingUnknownUserToUnknownPerson() = testApp {
        val unknownPersonRequest = randomUserRequest(createPerson()).copy(personId = Uuid.random())

        httpClient.put(Users.User(Uuid.random(), Users())) { setBody(unknownPersonRequest) }
            .apply {
                expectThat(status).isEqualTo(HttpStatusCode.NotFound)
                expectThat(body<ProblemDetailsModel>().code).isEqualTo(ProblemCode.NICHT_GEFUNDEN)
            }
    }

    private suspend fun io.ktor.server.testing.ApplicationTestBuilder.createPerson(): PersonModel {
        val personRequest = PersonRequest(
            status = PersonStatus.ACTIVE,
            isMember = true,
            gender = Gender.MALE,
            firstName = faker.name().firstName(),
            lastName = faker.name().lastName(),
            birthdate = faker.timeAndDate().birthday().toKotlinLocalDate(),
            emailAddresses = emptyList(),
            phoneNumbers = emptyList(),
            address = AddressRequest(
                street = faker.address().streetName(),
                streetNo = faker.address().streetAddressNumber(),
                zipCode = faker.address().zipCode(),
                city = faker.address().city(),
                countryCode = faker.address().countryCode(),
            ),
        )
        return httpClient.post(Persons()) { setBody(personRequest) }.body<PersonModel>()
    }

    private fun randomUserRequest(personModel: PersonModel): UserRequest = UserRequest(
        personId = personModel.id,
        email = faker.internet().emailAddress(),
        status = UserStatus.ACTIVE,
    )
}
