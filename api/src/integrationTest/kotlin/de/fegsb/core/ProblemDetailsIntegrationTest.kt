@file:OptIn(ExperimentalUuidApi::class)

package de.fegsb.core

import de.fegsb.person.AddressRequest
import de.fegsb.person.Gender
import de.fegsb.person.PersonModel
import de.fegsb.person.PersonRequest
import de.fegsb.person.PersonStatus
import de.fegsb.person.Persons
import de.fegsb.testApp
import de.fegsb.testclasses.BaseTest
import de.fegsb.user.UserRequest
import de.fegsb.user.UserStatus
import de.fegsb.user.Users
import io.ktor.client.call.*
import io.ktor.client.plugins.resources.*
import io.ktor.client.request.*
import io.ktor.client.statement.*
import io.ktor.http.*
import io.ktor.server.routing.*
import io.ktor.server.testing.*
import kotlinx.datetime.toKotlinLocalDate
import org.junit.Test
import strikt.api.expectThat
import strikt.assertions.contains
import strikt.assertions.isEqualTo
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

class ProblemDetailsIntegrationTest : BaseTest() {

    @Test
    fun shouldRespondNotFoundProblemForUnknownPerson() = testApp {
        httpClient.get(Persons.Person(Uuid.random(), Persons()))
            .apply {
                expectThat(status).isEqualTo(HttpStatusCode.NotFound)
                expectThat(contentType()?.withoutParameters()).isEqualTo(ContentType.Application.ProblemJson)
                expectThat(body<ProblemDetailsModel>()) {
                    get { code }.isEqualTo(ProblemCode.NICHT_GEFUNDEN)
                    get { status }.isEqualTo(404)
                    get { type }.isEqualTo("about:blank")
                    get { title }.isEqualTo("Not Found")
                }
            }
    }

    @Test
    fun shouldRespondNotFoundProblemWhenUpdatingUnknownPerson() = testApp {
        httpClient.put(Persons.Person(Uuid.random(), Persons())) { setBody(randomPersonRequest()) }
            .apply {
                expectThat(status).isEqualTo(HttpStatusCode.NotFound)
                expectThat(body<ProblemDetailsModel>().code).isEqualTo(ProblemCode.NICHT_GEFUNDEN)
            }
    }

    @Test
    fun shouldRespondInvalidRequestProblemWhenCreatingPersonWithoutAddress() = testApp {
        httpClient.post(Persons()) { setBody(randomPersonRequest().copy(address = null, addressId = null)) }
            .apply {
                expectThat(status).isEqualTo(HttpStatusCode.BadRequest)
                expectThat(contentType()?.withoutParameters()).isEqualTo(ContentType.Application.ProblemJson)
                expectThat(body<ProblemDetailsModel>()) {
                    get { code }.isEqualTo(ProblemCode.UNGUELTIGE_ANFRAGE)
                    get { status }.isEqualTo(400)
                }
            }
    }

    @Test
    fun shouldRespondInvalidRequestProblemForMalformedBody() = testApp {
        httpClient.post(Persons()) { setBody("{\"firstName\": ") }
            .apply {
                expectThat(status).isEqualTo(HttpStatusCode.BadRequest)
                expectThat(body<ProblemDetailsModel>().code).isEqualTo(ProblemCode.UNGUELTIGE_ANFRAGE)
            }
    }

    @Test
    fun shouldRespondInvalidRequestProblemForMalformedId() = testApp {
        httpClient.get("persons/not-a-uuid")
            .apply {
                expectThat(status).isEqualTo(HttpStatusCode.BadRequest)
                expectThat(body<ProblemDetailsModel>().code).isEqualTo(ProblemCode.UNGUELTIGE_ANFRAGE)
            }
    }

    @Test
    fun shouldRespondNotFoundProblemForUnknownRoute() = testApp {
        httpClient.get("does-not-exist")
            .apply {
                expectThat(status).isEqualTo(HttpStatusCode.NotFound)
                expectThat(body<ProblemDetailsModel>().code).isEqualTo(ProblemCode.NICHT_GEFUNDEN)
            }
    }

    @Test
    fun shouldRespondConflictProblemWhenPersonAlreadyHasUser() = testApp {
        val person = httpClient.post(Persons()) { setBody(randomPersonRequest()) }.body<PersonModel>()
        val userRequest = UserRequest(
            personId = person.id,
            email = faker.internet().emailAddress(),
            status = UserStatus.ACTIVE,
        )
        httpClient.post(Users()) { setBody(userRequest) }
            .apply { expectThat(status).isEqualTo(HttpStatusCode.OK) }

        httpClient.post(Users()) { setBody(userRequest.copy(email = faker.internet().emailAddress())) }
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
    fun shouldRespondInternalErrorProblemWithoutExceptionText() = testApp {
        val secretExceptionText = "geheimer-exception-text"
        routing { get("/boom") { error(secretExceptionText) } }

        httpClient.get("/boom")
            .apply {
                expectThat(status).isEqualTo(HttpStatusCode.InternalServerError)
                expectThat(contentType()?.withoutParameters()).isEqualTo(ContentType.Application.ProblemJson)
                expectThat(bodyAsText()).not().contains(secretExceptionText)
                expectThat(body<ProblemDetailsModel>()) {
                    get { code }.isEqualTo(ProblemCode.INTERNER_FEHLER)
                    get { status }.isEqualTo(500)
                }
            }
    }

    private fun randomPersonRequest(): PersonRequest = PersonRequest(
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
}
