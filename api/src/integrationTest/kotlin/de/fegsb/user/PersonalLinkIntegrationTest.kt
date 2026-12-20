@file:OptIn(ExperimentalUuidApi::class)

package de.fegsb.user

import de.fegsb.core.ProblemCode
import de.fegsb.core.ProblemDetailsModel
import de.fegsb.ministry.Ministries
import de.fegsb.ministry.MinistryModel
import de.fegsb.ministry.MinistryRequest
import de.fegsb.ministry.RoleModel
import de.fegsb.ministry.RoleRequest
import de.fegsb.person.AddressRequest
import de.fegsb.person.Gender
import de.fegsb.person.PersonModel
import de.fegsb.person.PersonRequest
import de.fegsb.person.PersonRolesRequest
import de.fegsb.person.PersonStatus
import de.fegsb.person.Persons
import de.fegsb.testApp
import de.fegsb.testclasses.BaseTest
import de.fegsb.testclasses.TestTokens
import io.ktor.client.call.*
import io.ktor.client.plugins.resources.*
import io.ktor.client.request.*
import io.ktor.client.statement.*
import io.ktor.http.*
import io.ktor.server.testing.ApplicationTestBuilder
import kotlinx.coroutines.async
import kotlinx.coroutines.awaitAll
import kotlinx.coroutines.coroutineScope
import org.jetbrains.exposed.v1.core.dao.id.EntityID
import org.jetbrains.exposed.v1.core.eq
import org.jetbrains.exposed.v1.core.isNull
import org.jetbrains.exposed.v1.jdbc.insert
import org.jetbrains.exposed.v1.jdbc.insertAndGetId
import org.jetbrains.exposed.v1.jdbc.selectAll
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import org.jetbrains.exposed.v1.jdbc.update
import org.junit.Test
import strikt.api.expectThat
import strikt.assertions.contains
import strikt.assertions.containsExactly
import strikt.assertions.doesNotContain
import strikt.assertions.hasSize
import strikt.assertions.isEqualTo
import strikt.assertions.isGreaterThanOrEqualTo
import strikt.assertions.isNotEqualTo
import strikt.assertions.startsWith
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

private const val CONCURRENT_CREATIONS = 5
private const val MIN_TOKEN_LENGTH = 22

class PersonalLinkIntegrationTest : BaseTest() {

    @Test
    fun shouldCreateUserAndLinkForPersonWithoutUser() = testApp {
        val person = createPerson()

        val response = httpClient.post(PersonalLinks(person.id))

        expectThat(response.status).isEqualTo(HttpStatusCode.OK)
        val link = response.body<PersonalLinkModel>()
        expectThat(link.url).startsWith("http://web.test/l/")
        expectThat(tokenOf(link).length).isGreaterThanOrEqualTo(MIN_TOKEN_LENGTH)
        val users = httpClient.get(Users()).body<List<UserModel>>().filter { it.personId == person.id }
        expectThat(users).hasSize(1)
        expectThat(users.single().status).isEqualTo(UserStatus.INVITED)
        expectThat(users.single().keycloakId).isEqualTo(null)
        expectThat(users.single().email).isEqualTo(person.emailAddresses.single())
    }

    @Test
    fun shouldStoreOnlyHashAndEncryptedLink() = testApp {
        val person = createPerson()

        val link = httpClient.post(PersonalLinks(person.id)).body<PersonalLinkModel>()

        val token = tokenOf(link)
        val rows = transaction {
            PersonalLinkTable.selectAll().map { it[PersonalLinkTable.tokenHash] to it[PersonalLinkTable.encryptedLink] }
        }
        val (hash, encryptedLink) = rows.single { (storedHash, _) -> storedHash == PersonalLinkToken.hash(token) }
        expectThat(hash).not().contains(token)
        expectThat(encryptedLink).not().contains(token)
        expectThat(encryptedLink).isNotEqualTo(link.url)
        expectThat(rows.map { it.first }).doesNotContain(token)
    }

    @Test
    fun shouldInvalidateOldLinkWhenCreatingNewOne() = testApp {
        val person = createPerson()
        val oldLink = httpClient.post(PersonalLinks(person.id)).body<PersonalLinkModel>()
        val newLink = httpClient.post(PersonalLinks(person.id)).body<PersonalLinkModel>()

        httpClientWithToken(tokenOf(oldLink)).get(Me()).expectInvalidLink()
        httpClientWithToken(tokenOf(newLink)).get(Me()).apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
        }
        expectThat(httpClient.get(PersonalLinks(person.id)).body<PersonalLinkModel>().url).isEqualTo(newLink.url)
        expectThat(httpClient.get(Users()).body<List<UserModel>>().filter { it.personId == person.id }).hasSize(1)
    }

    @Test
    fun shouldRejectRevokedLink() = testApp {
        val person = createPerson()
        val link = httpClient.post(PersonalLinks(person.id)).body<PersonalLinkModel>()

        val revoked = httpClient.delete(PersonalLinks(person.id))

        expectThat(revoked.status).isEqualTo(HttpStatusCode.OK)
        expectThat(revoked.body<PersonalLinkRevocationModel>()).isEqualTo(PersonalLinkRevocationModel(true))
        httpClientWithToken(tokenOf(link)).get(Me()).expectInvalidLink()
        httpClient.get(PersonalLinks(person.id)).apply {
            expectThat(status).isEqualTo(HttpStatusCode.NotFound)
        }
    }

    @Test
    fun shouldReportNothingRevokedForPersonWithoutLink() = testApp {
        val person = createPerson()

        val response = httpClient.delete(PersonalLinks(person.id))

        expectThat(response.status).isEqualTo(HttpStatusCode.OK)
        expectThat(response.body<PersonalLinkRevocationModel>()).isEqualTo(PersonalLinkRevocationModel(false))
    }

    @Test
    fun shouldRespondWithNameAndActivateUserOnFirstUse() = testApp {
        val person = createPerson()
        val link = httpClient.post(PersonalLinks(person.id)).body<PersonalLinkModel>()
        val client = httpClientWithToken(tokenOf(link))

        repeat(2) {
            client.get(Me()).apply {
                expectThat(status).isEqualTo(HttpStatusCode.OK)
                expectThat(body<MeModel>()).isEqualTo(MeModel(person.firstName, person.lastName))
            }
        }

        val user = httpClient.get(Users()).body<List<UserModel>>().single { it.personId == person.id }
        expectThat(user.status).isEqualTo(UserStatus.ACTIVE)
    }

    @Test
    fun shouldKeepLinkValidAfterRepeatedUse() = testApp {
        val person = createPerson()
        val link = httpClient.post(PersonalLinks(person.id)).body<PersonalLinkModel>()
        val client = httpClientWithToken(tokenOf(link))

        val statuses = List(CONCURRENT_CREATIONS) { client.get(Me()).status }

        expectThat(statuses).containsExactly(List(CONCURRENT_CREATIONS) { HttpStatusCode.OK })
    }

    @Test
    fun shouldRespondForbiddenForLinkTokenOnPlannerEndpointEvenIfUserHasPermissions() = testApp {
        httpClient.get(Persons())
        val adminUser = httpClient.get(Users()).body<List<UserModel>>()
            .single { it.keycloakId == TestTokens.adminAccountId }
        val link = httpClient.post(PersonalLinks(adminUser.personId)).body<PersonalLinkModel>()

        httpClientWithToken(tokenOf(link)).get(Persons()).apply {
            expectThat(status).isEqualTo(HttpStatusCode.Forbidden)
            expectThat(body<ProblemDetailsModel>().code).isEqualTo(ProblemCode.KEINE_BERECHTIGUNG)
        }
    }

    @Test
    fun shouldRespondUnauthorizedForUnknownLinkToken() = testApp {
        httpClientWithToken(Uuid.random().toString()).get(Persons()).apply {
            expectThat(status).isEqualTo(HttpStatusCode.Unauthorized)
            expectThat(body<ProblemDetailsModel>().code).isEqualTo(ProblemCode.NICHT_ANGEMELDET)
        }
        httpClientWithToken(Uuid.random().toString()).get(Me()).expectInvalidLink()
    }

    @Test
    fun shouldRespondUnauthorizedOnMeWithoutToken() = testApp {
        httpClientWithToken(null).get(Me()).apply {
            expectThat(status).isEqualTo(HttpStatusCode.Unauthorized)
            expectThat(body<ProblemDetailsModel>().code).isEqualTo(ProblemCode.NICHT_ANGEMELDET)
        }
    }

    @Test
    fun shouldNotAcceptAccountTokenOnMe() = testApp {
        httpClient.get(Me()).apply {
            expectThat(status).isEqualTo(HttpStatusCode.Unauthorized)
        }
    }

    @Test
    fun shouldRespondForbiddenForLockedUser() = testApp {
        val person = createPerson()
        val link = httpClient.post(PersonalLinks(person.id)).body<PersonalLinkModel>()
        val user = httpClient.get(Users()).body<List<UserModel>>().single { it.personId == person.id }
        httpClient.put(Users.User(user.id, Users())) {
            setBody(UserRequest(person.id, user.email, UserStatus.LOCKED))
        }

        httpClientWithToken(tokenOf(link)).get(Me()).apply {
            expectThat(status).isEqualTo(HttpStatusCode.Forbidden)
            expectThat(body<ProblemDetailsModel>().code).isEqualTo(ProblemCode.NUTZER_GESPERRT)
        }
    }

    @Test
    fun shouldRespondNotFoundForUnknownPerson() = testApp {
        val unknown = PersonalLinks(Uuid.random())

        expectThat(httpClient.post(unknown).status).isEqualTo(HttpStatusCode.NotFound)
        expectThat(httpClient.get(unknown).status).isEqualTo(HttpStatusCode.NotFound)
        expectThat(httpClient.delete(unknown).status).isEqualTo(HttpStatusCode.NotFound)
    }

    @Test
    fun shouldKeepExactlyOneValidLinkForConcurrentCreations() = testApp {
        val person = createPerson()

        val responses = coroutineScope {
            List(CONCURRENT_CREATIONS) { async { httpClient.post(PersonalLinks(person.id)) } }.awaitAll()
        }

        expectThat(responses.map { it.status }).containsExactly(List(CONCURRENT_CREATIONS) { HttpStatusCode.OK })
        val validLinks =
            transaction { PersonalLinkTable.selectAll().where { PersonalLinkTable.revokedAt.isNull() }.toList() }
        val validLinksOfPerson = validLinks.filter {
            PersonalLinkToken.hash(tokenOf(httpClient.get(PersonalLinks(person.id)).body())) ==
                it[PersonalLinkTable.tokenHash]
        }
        expectThat(validLinksOfPerson).hasSize(1)
        expectThat(httpClient.get(Users()).body<List<UserModel>>().filter { it.personId == person.id }).hasSize(1)
    }

    @Test
    fun shouldAllowPlannerOfMinistryOfPersonToHandleLink() = testApp {
        val ministry = createMinistry()
        val person = createPersonWithRoleIn(ministry)
        val planner = httpClientWithToken(createPlannerToken(listOf(ministry)))

        val created = planner.post(PersonalLinks(person.id))
        expectThat(created.status).isEqualTo(HttpStatusCode.OK)
        val link = created.body<PersonalLinkModel>()
        expectThat(planner.get(PersonalLinks(person.id)).body<PersonalLinkModel>().url).isEqualTo(link.url)
        planner.delete(PersonalLinks(person.id)).apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
            expectThat(body<PersonalLinkRevocationModel>()).isEqualTo(PersonalLinkRevocationModel(true))
        }
    }

    @Test
    fun shouldRespondForbiddenForPlannerOfOtherMinistryOnAllLinkEndpoints() = testApp {
        val person = createPersonWithRoleIn(createMinistry())
        val link = httpClient.post(PersonalLinks(person.id)).body<PersonalLinkModel>()
        val planner = httpClientWithToken(createPlannerToken(listOf(createMinistry())))

        listOf(
            planner.post(PersonalLinks(person.id)),
            planner.get(PersonalLinks(person.id)),
            planner.delete(PersonalLinks(person.id)),
        ).forEach { it.expectForbiddenWithoutPermission() }
        httpClientWithToken(tokenOf(link)).get(Me()).apply { expectThat(status).isEqualTo(HttpStatusCode.OK) }
    }

    @Test
    fun shouldAllowOnlyAdminToHandleLinkOfPersonWithoutRole() = testApp {
        val person = createPerson()
        val planner = httpClientWithToken(createPlannerToken(listOf(createMinistry())))

        planner.post(PersonalLinks(person.id)).expectForbiddenWithoutPermission()

        expectThat(httpClient.post(PersonalLinks(person.id)).status).isEqualTo(HttpStatusCode.OK)
    }

    @Test
    fun shouldRespondNotFoundForUnknownPersonToPlanner() = testApp {
        val planner = httpClientWithToken(createPlannerToken(listOf(createMinistry())))

        expectThat(planner.post(PersonalLinks(Uuid.random())).status).isEqualTo(HttpStatusCode.NotFound)
    }

    @Test
    fun shouldTreatLinkThatCannotBeDecryptedAsMissingButKeepItValid() = testApp {
        val person = createPerson()
        val link = httpClient.post(PersonalLinks(person.id)).body<PersonalLinkModel>()
        transaction { PersonalLinkTable.update { it[encryptedLink] = "no-valid-ciphertext" } }

        expectThat(httpClient.get(PersonalLinks(person.id)).status).isEqualTo(HttpStatusCode.NotFound)
        expectThat(httpClientWithToken(tokenOf(link)).get(Me()).status).isEqualTo(HttpStatusCode.OK)
    }

    private suspend fun HttpResponse.expectForbiddenWithoutPermission() {
        expectThat(status).isEqualTo(HttpStatusCode.Forbidden)
        expectThat(body<ProblemDetailsModel>().code).isEqualTo(ProblemCode.KEINE_BERECHTIGUNG)
    }

    private suspend fun ApplicationTestBuilder.createMinistry(): MinistryModel =
        httpClient.post(Ministries()) { setBody(MinistryRequest("Bereich " + Uuid.random())) }.body()

    private suspend fun ApplicationTestBuilder.createPersonWithRoleIn(ministry: MinistryModel): PersonModel {
        val person = createPerson()
        val role = httpClient.post(Ministries.Ministry.Roles(Ministries.Ministry(ministry.id, Ministries()))) {
            setBody(RoleRequest("Rolle " + Uuid.random()))
        }.body<RoleModel>()
        httpClient.put(Persons.Person.Roles(Persons.Person(person.id, Persons()))) {
            setBody(PersonRolesRequest(listOf(role.id)))
        }
        return person
    }

    private suspend fun ApplicationTestBuilder.createPlannerToken(plannableMinistries: List<MinistryModel>): String {
        val person = createPerson()
        val accountId = Uuid.random()
        val email = faker.internet().emailAddress()
        transaction {
            val userId = UserTable.insertAndGetId {
                it[keycloakId] = accountId
                it[personId] = EntityID(person.id, de.fegsb.person.PersonTable)
                it[this.email] = email
                it[status] = UserStatus.ACTIVE
            }
            plannableMinistries.forEach { ministry ->
                PlanningPermissionTable.insert {
                    it[this.userId] = userId
                    it[ministryId] = EntityID(ministry.id, de.fegsb.ministry.MinistryTable)
                }
            }
        }
        return TestTokens.tokenFor(accountId, email)
    }

    private suspend fun HttpResponse.expectInvalidLink() {
        expectThat(status).isEqualTo(HttpStatusCode.Unauthorized)
        expectThat(body<ProblemDetailsModel>().code).isEqualTo(ProblemCode.LINK_UNGUELTIG)
    }

    private fun tokenOf(link: PersonalLinkModel): String = link.url.substringAfterLast("/l/")

    private suspend fun ApplicationTestBuilder.createPerson(): PersonModel = httpClient.post(Persons()) {
        setBody(
            PersonRequest(
                status = PersonStatus.ACTIVE,
                isMember = true,
                gender = Gender.FEMALE,
                firstName = faker.name().firstName(),
                lastName = faker.name().lastName(),
                emailAddresses = listOf(faker.internet().emailAddress()),
                address = AddressRequest(
                    street = faker.address().streetName(),
                    streetNo = faker.address().streetAddressNumber(),
                    zipCode = faker.address().zipCode(),
                    city = faker.address().city(),
                    countryCode = faker.address().countryCode(),
                ),
            ),
        )
    }.body()
}
