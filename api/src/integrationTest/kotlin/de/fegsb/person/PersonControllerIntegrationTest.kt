package de.fegsb.person

import de.fegsb.core.ProblemCode
import de.fegsb.core.ProblemDetailsModel
import de.fegsb.testApp
import de.fegsb.testclasses.BaseTest
import io.ktor.client.call.*
import io.ktor.client.plugins.resources.*
import io.ktor.client.request.*
import io.ktor.http.*
import kotlinx.datetime.toKotlinLocalDate
import org.jetbrains.exposed.v1.core.eq
import org.jetbrains.exposed.v1.jdbc.selectAll
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import org.junit.Test
import strikt.api.expectThat
import strikt.assertions.containsExactlyInAnyOrder
import strikt.assertions.hasSize
import strikt.assertions.isEmpty
import strikt.assertions.isEqualTo
import strikt.assertions.isNotEqualTo
import strikt.assertions.isNotNull
import strikt.assertions.isNull
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

@OptIn(ExperimentalUuidApi::class)
class PersonControllerIntegrationTest : BaseTest() {

    @Test
    fun shouldGetPersonList() = testApp {
        val initialPersons = httpClient.get(Persons())
            .apply {
                expectThat(status).isEqualTo(HttpStatusCode.OK)
            }.body<List<PersonModel>>()

        val initialSize = initialPersons.size

        val personCount = 3

        repeat(personCount) {
            httpClient.post(Persons()) { setBody(randomPersonRequest()) }
        }

        httpClient.get(Persons())
            .apply {
                expectThat(status).isEqualTo(HttpStatusCode.OK)
                expectThat(body<List<PersonModel>>()).hasSize(initialSize + personCount)
            }
    }

    @Test
    fun shouldCreatePerson() = testApp {
        val personRequest = randomPersonRequest()

        httpClient.post(Persons()) { setBody(personRequest) }
            .apply {
                expectThat(status).isEqualTo(HttpStatusCode.OK)
                expectThat(body<PersonModel>()) {
                    get { firstName }.isEqualTo(personRequest.firstName)
                    get { lastName }.isEqualTo(personRequest.lastName)
                    get { emailAddresses }.containsExactlyInAnyOrder(personRequest.emailAddresses)
                    get { phoneNumbers }.containsExactlyInAnyOrder(personRequest.phoneNumbers)
                    get { birthdate }.isEqualTo(personRequest.birthdate)
                }
            }
    }

    @Test
    fun shouldUpdatePerson() = testApp {
        val createPersonRequest = randomPersonRequest()
        val createdPerson = httpClient.post(Persons()) { setBody(createPersonRequest) }.body<PersonModel>()

        val updatePersonRequest = createPersonRequest.copy(
            firstName = faker.name().firstName(),
            lastName = faker.name().lastName(),
            addressId = createdPerson.address?.id,
        )

        httpClient.put(Persons.Person(createdPerson.id, Persons())) { setBody(updatePersonRequest) }
            .apply {
                expectThat(status).isEqualTo(HttpStatusCode.OK)
                expectThat(body<PersonModel>()) {
                    get { firstName }.isEqualTo(updatePersonRequest.firstName)
                    get { lastName }.isEqualTo(updatePersonRequest.lastName)
                    get { address?.id }.isEqualTo(updatePersonRequest.addressId)
                    get { address?.street }.isEqualTo(createdPerson.address?.street)
                    get { address?.streetNo }.isEqualTo(createdPerson.address?.streetNo)
                    get { address?.zipCode }.isEqualTo(createdPerson.address?.zipCode)
                    get { address?.city }.isEqualTo(createdPerson.address?.city)
                    get { address?.countryCode }.isEqualTo(createdPerson.address?.countryCode)
                }
            }
    }

    @Test
    fun shouldDeletePerson() = testApp {
        val createdPerson = httpClient.post(Persons()) { setBody(randomPersonRequest()) }.body<PersonModel>()

        httpClient.get(Persons.Person(createdPerson.id, Persons()))
            .apply {
                expectThat(status).isEqualTo(HttpStatusCode.OK)
            }

        httpClient.delete(Persons.Person(createdPerson.id, Persons()))
            .apply {
                expectThat(status).isEqualTo(HttpStatusCode.OK)
                expectThat(body<Map<String, Boolean>>()) {
                    get { get("isDeleted") }.isEqualTo(true)
                }
            }

        httpClient.get(Persons.Person(createdPerson.id, Persons()))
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
    fun shouldRespondNotFoundWhenUpdatingUnknownPerson() = testApp {
        httpClient.put(Persons.Person(Uuid.random(), Persons())) { setBody(randomPersonRequest()) }
            .apply {
                expectThat(status).isEqualTo(HttpStatusCode.NotFound)
                expectThat(body<ProblemDetailsModel>().code).isEqualTo(ProblemCode.NICHT_GEFUNDEN)
            }
    }

    @Test
    fun shouldCreatePersonWithOnlyFirstAndLastName() = testApp {
        httpClient.post(Persons()) {
            contentType(ContentType.Application.Json)
            setBody("""{"firstName": "Maria", "lastName": "Muster"}""")
        }.apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
            expectThat(body<PersonModel>()) {
                get { firstName }.isEqualTo("Maria")
                get { lastName }.isEqualTo("Muster")
                get { gender }.isNull()
                get { address }.isNull()
                get { isMember }.isEqualTo(false)
                get { birthdate }.isNull()
                get { emailAddresses }.isEmpty()
                get { phoneNumbers }.isEmpty()
            }
        }
    }

    @Test
    fun shouldRespondBadRequestWhenCreatingPersonWithoutFirstName() = testApp {
        httpClient.post(Persons()) {
            contentType(ContentType.Application.Json)
            setBody("""{"lastName": "Muster"}""")
        }.apply {
            expectThat(status).isEqualTo(HttpStatusCode.BadRequest)
            expectThat(body<ProblemDetailsModel>().code).isEqualTo(ProblemCode.UNGUELTIGE_ANFRAGE)
        }
    }

    @Test
    fun shouldRespondBadRequestWhenCreatingPersonWithoutLastName() = testApp {
        httpClient.post(Persons()) {
            contentType(ContentType.Application.Json)
            setBody("""{"firstName": "Maria"}""")
        }.apply {
            expectThat(status).isEqualTo(HttpStatusCode.BadRequest)
            expectThat(body<ProblemDetailsModel>().code).isEqualTo(ProblemCode.UNGUELTIGE_ANFRAGE)
        }
    }

    @Test
    fun shouldRemoveAddressWhenUpdatingPersonWithoutAddress() = testApp {
        val createdPerson = httpClient.post(Persons()) { setBody(randomPersonRequest()) }.body<PersonModel>()

        httpClient.put(Persons.Person(createdPerson.id, Persons())) {
            setBody(randomPersonRequest().copy(address = null, addressId = null))
        }.apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
            expectThat(body<PersonModel>().address).isNull()
        }
    }

    @Test
    fun shouldRespondBadRequestWhenCreatingPersonWithBlankNames() = testApp {
        httpClient.post(Persons()) {
            contentType(ContentType.Application.Json)
            setBody("""{"firstName": "", "lastName": "  "}""")
        }.apply {
            expectThat(status).isEqualTo(HttpStatusCode.BadRequest)
            expectThat(body<ProblemDetailsModel>().code).isEqualTo(ProblemCode.UNGUELTIGE_ANFRAGE)
        }
    }

    @Test
    fun shouldRespondBadRequestWhenUpdatingPersonWithBlankNames() = testApp {
        val createdPerson = httpClient.post(Persons()) { setBody(randomPersonRequest()) }.body<PersonModel>()

        httpClient.put(Persons.Person(createdPerson.id, Persons())) {
            setBody(randomPersonRequest().copy(firstName = " ", lastName = ""))
        }.apply {
            expectThat(status).isEqualTo(HttpStatusCode.BadRequest)
            expectThat(body<ProblemDetailsModel>().code).isEqualTo(ProblemCode.UNGUELTIGE_ANFRAGE)
        }
    }

    @Test
    fun shouldDeleteAddressRowWhenRemovingAddressFromPerson() = testApp {
        val createdPerson = httpClient.post(Persons()) { setBody(randomPersonRequest()) }.body<PersonModel>()
        val addressId = createdPerson.address!!.id

        httpClient.put(Persons.Person(createdPerson.id, Persons())) {
            setBody(randomPersonRequest().copy(address = null, addressId = null))
        }.apply { expectThat(status).isEqualTo(HttpStatusCode.OK) }

        expectThat(addressRowExists(addressId)).isEqualTo(false)
    }

    @Test
    fun shouldDeleteOldAddressRowWhenReplacingAddress() = testApp {
        val createdPerson = httpClient.post(Persons()) { setBody(randomPersonRequest()) }.body<PersonModel>()
        val oldAddressId = createdPerson.address!!.id

        val updateResponse = httpClient.put(Persons.Person(createdPerson.id, Persons())) {
            setBody(randomPersonRequest())
        }
        expectThat(updateResponse.status).isEqualTo(HttpStatusCode.OK)
        val updatedPerson = updateResponse.body<PersonModel>()

        expectThat(updatedPerson.address?.id).isNotNull().isNotEqualTo(oldAddressId)
        expectThat(addressRowExists(oldAddressId)).isEqualTo(false)
    }

    @Test
    fun shouldDeleteAddressRowWhenDeletingPerson() = testApp {
        val createdPerson = httpClient.post(Persons()) { setBody(randomPersonRequest()) }.body<PersonModel>()

        httpClient.delete(Persons.Person(createdPerson.id, Persons()))
            .apply { expectThat(status).isEqualTo(HttpStatusCode.OK) }

        expectThat(addressRowExists(createdPerson.address!!.id)).isEqualTo(false)
    }

    @Test
    fun shouldKeepSharedAddressRowForOtherPerson() = testApp {
        val firstPerson = httpClient.post(Persons()) { setBody(randomPersonRequest()) }.body<PersonModel>()
        val sharedAddressId = firstPerson.address!!.id
        val secondPerson = httpClient.post(Persons()) {
            setBody(randomPersonRequest().copy(address = null, addressId = sharedAddressId))
        }.body<PersonModel>()

        httpClient.delete(Persons.Person(firstPerson.id, Persons()))
            .apply { expectThat(status).isEqualTo(HttpStatusCode.OK) }
        expectThat(addressRowExists(sharedAddressId)).isEqualTo(true)

        httpClient.put(Persons.Person(secondPerson.id, Persons())) {
            setBody(randomPersonRequest().copy(address = null, addressId = null))
        }.apply { expectThat(status).isEqualTo(HttpStatusCode.OK) }
        expectThat(addressRowExists(sharedAddressId)).isEqualTo(false)
    }

    private fun addressRowExists(addressId: Uuid): Boolean = transaction {
        AddressTable.selectAll().where { AddressTable.id eq addressId }.any()
    }

    private fun randomPersonRequest(): PersonRequest = PersonRequest(
        status = PersonStatus.ACTIVE,
        isMember = true,
        gender = Gender.MALE,
        firstName = faker.name().firstName(),
        lastName = faker.name().lastName(),
        birthdate = faker.timeAndDate().birthday().toKotlinLocalDate(),
        emailAddresses = List((2..5).random()) {
            faker.internet().emailAddress()
        },
        phoneNumbers = List((2..4).random()) { index ->
            faker.phoneNumber().let {
                if (index % 2 == 0) it.phoneNumber() else it.cellPhone()
            }
        },
        address = AddressRequest(
            street = faker.address().streetName(),
            streetNo = faker.address().streetAddressNumber(),
            zipCode = faker.address().zipCode(),
            city = faker.address().city(),
            countryCode = faker.address().countryCode(),
        ),
    )
}
