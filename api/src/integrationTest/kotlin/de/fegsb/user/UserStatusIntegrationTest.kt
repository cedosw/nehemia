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
import org.jetbrains.exposed.v1.core.dao.id.EntityID
import org.jetbrains.exposed.v1.jdbc.insert
import org.jetbrains.exposed.v1.jdbc.insertAndGetId
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import org.junit.Test
import strikt.api.expectThat
import strikt.assertions.isEqualTo
import strikt.assertions.isNotNull
import strikt.assertions.isNull
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

class UserStatusIntegrationTest : BaseTest() {

    @Test
    fun shouldRejectLinkOfLockedUserAndAcceptItAgainAfterUnlocking() = testApp {
        val person = createPerson()
        val linkToken = tokenOfNewLink(person)
        val user = findUser(person)

        changeStatus(user, UserStatus.LOCKED).expectOk()
        httpClientWithToken(linkToken).get(Me()).expectLocked()

        changeStatus(user, UserStatus.ACTIVE).expectOk()
        httpClientWithToken(linkToken).get(Me()).apply { expectThat(status).isEqualTo(HttpStatusCode.OK) }
    }

    @Test
    fun shouldRejectDeviceOfLockedUserAndAcceptItAgainAfterUnlocking() = testApp {
        val person = createPerson()
        val deviceToken = bindDeviceWith(tokenOfNewLink(person)).deviceToken
        val user = findUser(person)

        changeStatus(user, UserStatus.LOCKED).expectOk()
        httpClientWithToken(deviceToken).get(Me()).expectLocked()

        changeStatus(user, UserStatus.ACTIVE).expectOk()
        httpClientWithToken(deviceToken).get(Me()).apply { expectThat(status).isEqualTo(HttpStatusCode.OK) }
    }

    @Test
    fun shouldRevokeLinkOfArchivedUserForGood() = testApp {
        val person = createPerson()
        val linkToken = tokenOfNewLink(person)
        val user = findUser(person)

        changeStatus(user, UserStatus.ARCHIVED).expectOk()
        httpClientWithToken(linkToken).get(Me()).expectInvalidLink()

        changeStatus(user, UserStatus.ACTIVE).expectOk()
        httpClientWithToken(linkToken).get(Me()).expectInvalidLink()
    }

    @Test
    fun shouldRevokeDeviceOfArchivedUserForGood() = testApp {
        val person = createPerson()
        val deviceToken = bindDeviceWith(tokenOfNewLink(person)).deviceToken
        val user = findUser(person)

        changeStatus(user, UserStatus.ARCHIVED).expectOk()
        changeStatus(user, UserStatus.ACTIVE).expectOk()

        httpClientWithToken(deviceToken).get(Me()).apply {
            expectThat(status).isEqualTo(HttpStatusCode.Unauthorized)
            expectThat(body<ProblemDetailsModel>().code).isEqualTo(ProblemCode.GERAET_UNGUELTIG)
        }
    }

    @Test
    fun shouldDetachAccountOfArchivedUserAndNotActivateItOnSignIn() = testApp {
        val account = createAccountUser(UserStatus.ACTIVE)
        val user = httpClient.get(Users.User(account.userId, Users())).body<UserModel>()
        expectThat(user.keycloakId).isNotNull()

        changeStatus(user, UserStatus.ARCHIVED).expectOk()
        expectThat(httpClient.get(Users.User(user.id, Users())).body<UserModel>().keycloakId).isNull()

        httpClientWithToken(account.token()).get(Persons()).expectLocked()
        httpClientWithToken(TestTokens.tokenFor(Uuid.random(), account.email)).get(Persons()).expectLocked()

        val storedUser = httpClient.get(Users.User(user.id, Users())).body<UserModel>()
        expectThat(storedUser.status).isEqualTo(UserStatus.ARCHIVED)
        expectThat(storedUser.keycloakId).isNull()
    }

    @Test
    fun shouldNotRestoreAccountAccessWhenBringingArchivedUserBack() = testApp {
        val account = createAccountUser(UserStatus.ACTIVE)
        val user = httpClient.get(Users.User(account.userId, Users())).body<UserModel>()

        changeStatus(user, UserStatus.ARCHIVED).expectOk()
        changeStatus(user, UserStatus.ACTIVE).expectOk()

        expectThat(httpClient.get(Users.User(user.id, Users())).body<UserModel>().keycloakId).isNull()
    }

    @Test
    fun shouldAllowOnlyAdminToChangeUserStatus() = testApp {
        val account = createAccountUser(UserStatus.ACTIVE, plannableMinistries = listOf(createMinistry()))
        val user = httpClient.get(Users.User(account.userId, Users())).body<UserModel>()
        val planner = httpClientWithToken(account.token())

        listOf(UserStatus.LOCKED, UserStatus.ARCHIVED).forEach { newStatus ->
            planner.put(Users.User(user.id, Users())) {
                setBody(UserRequest(user.personId, user.email, newStatus))
            }.apply {
                expectThat(status).isEqualTo(HttpStatusCode.Forbidden)
                expectThat(body<ProblemDetailsModel>().code).isEqualTo(ProblemCode.KEINE_BERECHTIGUNG)
            }
        }
        expectThat(httpClient.get(Users.User(user.id, Users())).body<UserModel>().status).isEqualTo(UserStatus.ACTIVE)
    }

    @Test
    fun shouldKeepRolesAndPersonStatusWhenArchiving() = testApp {
        val ministry = createMinistry()
        val role = httpClient.post(Ministries.Ministry.Roles(Ministries.Ministry(ministry.id, Ministries()))) {
            setBody(RoleRequest("Rolle " + Uuid.random()))
        }.body<RoleModel>()
        val person = createPerson()
        httpClient.put(Persons.Person.Roles(Persons.Person(person.id, Persons()))) {
            setBody(PersonRolesRequest(listOf(role.id)))
        }
        tokenOfNewLink(person)
        val before = httpClient.get(Persons.Person(person.id, Persons())).body<PersonModel>()

        changeStatus(findUser(person), UserStatus.ARCHIVED).expectOk()

        val after = httpClient.get(Persons.Person(person.id, Persons())).body<PersonModel>()
        expectThat(after.roles).isEqualTo(before.roles)
        expectThat(after.status).isEqualTo(before.status)
    }

    @Test
    fun shouldRejectAdminLockingOrArchivingThemselves() = testApp {
        val admin = httpClient.get(Users()).body<List<UserModel>>().single { it.email == TestTokens.ADMIN_EMAIL }

        listOf(UserStatus.LOCKED, UserStatus.ARCHIVED).forEach { newStatus ->
            changeStatus(admin, newStatus).apply {
                expectThat(status).isEqualTo(HttpStatusCode.Conflict)
                expectThat(body<ProblemDetailsModel>().code).isEqualTo(ProblemCode.KONFLIKT)
            }
        }
        expectThat(httpClient.get(Users.User(admin.id, Users())).body<UserModel>().status).isEqualTo(admin.status)
    }

    private suspend fun HttpResponse.expectOk() {
        expectThat(status).isEqualTo(HttpStatusCode.OK)
    }

    private suspend fun HttpResponse.expectInvalidLink() {
        expectThat(status).isEqualTo(HttpStatusCode.Unauthorized)
        expectThat(body<ProblemDetailsModel>().code).isEqualTo(ProblemCode.LINK_UNGUELTIG)
    }

    private suspend fun HttpResponse.expectLocked() {
        expectThat(status).isEqualTo(HttpStatusCode.Forbidden)
        expectThat(body<ProblemDetailsModel>().code).isEqualTo(ProblemCode.NUTZER_GESPERRT)
    }

    private suspend fun ApplicationTestBuilder.changeStatus(user: UserModel, newStatus: UserStatus): HttpResponse =
        httpClient.put(Users.User(user.id, Users())) {
            setBody(UserRequest(user.personId, user.email, newStatus))
        }

    private suspend fun ApplicationTestBuilder.findUser(person: PersonModel): UserModel =
        httpClient.get(Users()).body<List<UserModel>>().single { it.personId == person.id }

    private suspend fun ApplicationTestBuilder.tokenOfNewLink(person: PersonModel): String =
        httpClient.post(PersonalLinkReplacement(person.id)).body<PersonalLinkModel>().url.substringAfterLast("/l/")

    private suspend fun ApplicationTestBuilder.bindDeviceWith(linkToken: String): BoundDeviceBindingModel =
        httpClientWithToken(linkToken).post(MeDevices()) { setBody(BoundDeviceBindRequest("Gerät")) }.body()

    private suspend fun ApplicationTestBuilder.createMinistry(): MinistryModel =
        httpClient.post(Ministries()) { setBody(MinistryRequest("Bereich " + Uuid.random())) }.body()

    private class AccountUser(val userId: Uuid, val accountId: Uuid, val email: String) {
        fun token(): String = TestTokens.tokenFor(accountId, email)
    }

    private suspend fun ApplicationTestBuilder.createAccountUser(
        status: UserStatus,
        plannableMinistries: List<MinistryModel> = emptyList(),
    ): AccountUser {
        val person = createPerson()
        val accountId = Uuid.random()
        val email = faker.internet().emailAddress()
        val userId = transaction {
            val insertedUserId = UserTable.insertAndGetId {
                it[keycloakId] = accountId
                it[personId] = EntityID(person.id, de.fegsb.person.PersonTable)
                it[this.email] = email
                it[this.status] = status
            }
            plannableMinistries.forEach { ministry ->
                PlanningPermissionTable.insert {
                    it[userId] = insertedUserId
                    it[ministryId] = EntityID(ministry.id, de.fegsb.ministry.MinistryTable)
                }
            }
            insertedUserId.value
        }
        return AccountUser(userId, accountId, email)
    }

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
