@file:OptIn(ExperimentalUuidApi::class)

package de.fegsb.person

import de.fegsb.core.ProblemCode
import de.fegsb.core.ProblemDetailsModel
import de.fegsb.ministry.Ministries
import de.fegsb.ministry.MinistryModel
import de.fegsb.ministry.MinistryRequest
import de.fegsb.ministry.RoleModel
import de.fegsb.ministry.RoleRequest
import de.fegsb.testApp
import de.fegsb.testclasses.BaseTest
import io.ktor.client.call.*
import io.ktor.client.plugins.resources.*
import io.ktor.client.request.*
import io.ktor.http.*
import io.ktor.server.testing.ApplicationTestBuilder
import kotlinx.datetime.toKotlinLocalDate
import org.junit.Test
import strikt.api.expectThat
import strikt.assertions.containsExactlyInAnyOrder
import strikt.assertions.isEmpty
import strikt.assertions.isEqualTo
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

class PersonRoleControllerIntegrationTest : BaseTest() {

    @Test
    fun shouldSetAndReplaceRolesOfPersonWithoutUser() = testApp {
        val person = createPerson()
        val ministry = createMinistry()
        val leadership = createRole(ministry)
        val vocals = createRole(ministry)
        val piano = createRole(ministry)
        val rolesResource = Persons.Person.Roles(Persons.Person(person.id, Persons()))

        httpClient.get(rolesResource).apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
            expectThat(body<List<PersonRoleModel>>()).isEmpty()
        }

        httpClient.put(rolesResource) { setBody(PersonRolesRequest(listOf(leadership.id, vocals.id))) }.apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
            expectThat(body<List<PersonRoleModel>>().map { it.id }).containsExactlyInAnyOrder(leadership.id, vocals.id)
        }

        httpClient.put(rolesResource) { setBody(PersonRolesRequest(listOf(vocals.id, piano.id))) }.apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
        }

        httpClient.get(rolesResource).apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
            val roles = body<List<PersonRoleModel>>()
            expectThat(roles.map { it.id }).containsExactlyInAnyOrder(vocals.id, piano.id)
            expectThat(roles.map { it.ministry }).containsExactlyInAnyOrder(
                PersonRoleMinistryModel(ministry.id, ministry.name),
                PersonRoleMinistryModel(ministry.id, ministry.name),
            )
        }
    }

    @Test
    fun shouldEmptyRolesWhenPuttingEmptyList() = testApp {
        val person = createPerson()
        val role = createRole(createMinistry())
        val rolesResource = Persons.Person.Roles(Persons.Person(person.id, Persons()))
        httpClient.put(rolesResource) { setBody(PersonRolesRequest(listOf(role.id))) }

        httpClient.put(rolesResource) { setBody(PersonRolesRequest(emptyList())) }.apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
            expectThat(body<List<PersonRoleModel>>()).isEmpty()
        }
    }

    @Test
    fun shouldListRolesWithMinistryInPersonList() = testApp {
        val person = createPerson()
        val ministry = createMinistry()
        val role = createRole(ministry)
        httpClient.put(Persons.Person.Roles(Persons.Person(person.id, Persons()))) {
            setBody(PersonRolesRequest(listOf(role.id)))
        }

        httpClient.get(Persons()).apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
            val listed = body<List<PersonModel>>().single { it.id == person.id }
            expectThat(listed.roles).containsExactlyInAnyOrder(
                PersonRoleModel(role.id, role.name, PersonRoleMinistryModel(ministry.id, ministry.name)),
            )
        }
        httpClient.get(Persons.Person(person.id, Persons())).apply {
            expectThat(body<PersonModel>().roles.map { it.id }).containsExactlyInAnyOrder(role.id)
        }
    }

    @Test
    fun shouldRespondNotFoundForUnknownPerson() = testApp {
        val rolesResource = Persons.Person.Roles(Persons.Person(Uuid.random(), Persons()))

        httpClient.get(rolesResource).apply {
            expectThat(status).isEqualTo(HttpStatusCode.NotFound)
            expectThat(body<ProblemDetailsModel>().code).isEqualTo(ProblemCode.NICHT_GEFUNDEN)
        }
        httpClient.put(rolesResource) { setBody(PersonRolesRequest(emptyList())) }.apply {
            expectThat(status).isEqualTo(HttpStatusCode.NotFound)
        }
    }

    @Test
    fun shouldRespondBadRequestForUnknownRole() = testApp {
        val person = createPerson()

        httpClient.put(Persons.Person.Roles(Persons.Person(person.id, Persons()))) {
            setBody(PersonRolesRequest(listOf(Uuid.random())))
        }.apply {
            expectThat(status).isEqualTo(HttpStatusCode.BadRequest)
            expectThat(body<ProblemDetailsModel>().code).isEqualTo(ProblemCode.UNGUELTIGE_ANFRAGE)
        }
    }

    @Test
    fun shouldNotDeleteRoleThatAPersonHas() = testApp {
        val person = createPerson()
        val ministry = createMinistry()
        val role = createRole(ministry)
        httpClient.put(Persons.Person.Roles(Persons.Person(person.id, Persons()))) {
            setBody(PersonRolesRequest(listOf(role.id)))
        }

        httpClient.delete(
            Ministries.Ministry.Roles.Role(
                role.id,
                Ministries.Ministry.Roles(Ministries.Ministry(ministry.id, Ministries())),
            ),
        ).apply {
            expectThat(status).isEqualTo(HttpStatusCode.Conflict)
            expectThat(body<ProblemDetailsModel>().code).isEqualTo(ProblemCode.ROLLE_IN_VERWENDUNG)
        }
    }

    private suspend fun ApplicationTestBuilder.createMinistry(): MinistryModel =
        httpClient.post(Ministries()) { setBody(MinistryRequest(faker.job().field() + Uuid.random())) }.body()

    private suspend fun ApplicationTestBuilder.createRole(ministry: MinistryModel): RoleModel =
        httpClient.post(Ministries.Ministry.Roles(Ministries.Ministry(ministry.id, Ministries()))) {
            setBody(RoleRequest(faker.job().position() + Uuid.random()))
        }.body()

    private suspend fun ApplicationTestBuilder.createPerson(): PersonModel {
        val personRequest = PersonRequest(
            status = PersonStatus.ACTIVE,
            isMember = true,
            gender = Gender.MALE,
            firstName = faker.name().firstName(),
            lastName = faker.name().lastName(),
            birthdate = faker.timeAndDate().birthday().toKotlinLocalDate(),
            emailAddresses = listOf(faker.internet().emailAddress()),
            phoneNumbers = listOf(faker.phoneNumber().cellPhone()),
            address = AddressRequest(
                street = faker.address().streetName(),
                streetNo = faker.address().streetAddressNumber(),
                zipCode = faker.address().zipCode(),
                city = faker.address().city(),
                countryCode = faker.address().countryCode(),
            ),
        )
        return httpClient.post(Persons()) { setBody(personRequest) }.body()
    }
}
