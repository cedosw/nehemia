@file:OptIn(ExperimentalUuidApi::class)

package de.fegsb.user

import de.fegsb.area.AreaModel
import de.fegsb.area.AreaRequest
import de.fegsb.area.Areas
import de.fegsb.area.RoleRequest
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
import strikt.assertions.contains
import strikt.assertions.hasSize
import strikt.assertions.isEqualTo
import strikt.assertions.isNotNull
import strikt.assertions.single
import strikt.assertions.startsWith
import java.util.Date
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

class AccountAuthenticationIntegrationTest : BaseTest() {

    @Test
    fun shouldRespondUnauthorizedWithoutToken() = testApp {
        httpClientWithToken(null).get(Persons()).apply {
            expectThat(status).isEqualTo(HttpStatusCode.Unauthorized)
            expectThat(headers[HttpHeaders.WWWAuthenticate]).isNotNull().startsWith("Bearer")
            expectThat(contentType()?.withoutParameters()).isEqualTo(ContentType.Application.ProblemJson)
            expectThat(body<ProblemDetailsModel>().code).isEqualTo(ProblemCode.NICHT_ANGEMELDET)
        }
    }

    @Test
    fun shouldRespondUnauthorizedForTokenSignedWithForeignKey() = testApp {
        val token = TestTokens.tokenFor(
            Uuid.random(),
            TestTokens.ADMIN_EMAIL,
            privateKey = TestTokens.unknownPrivateKey(),
        )

        httpClientWithToken(token).get(Persons()).apply {
            expectThat(status).isEqualTo(HttpStatusCode.Unauthorized)
        }
    }

    @Test
    fun shouldRespondUnauthorizedForTokenOfOtherIssuer() = testApp {
        val token = TestTokens.tokenFor(Uuid.random(), TestTokens.ADMIN_EMAIL, issuer = "http://evil.test/realms/x")

        httpClientWithToken(token).get(Persons()).apply {
            expectThat(status).isEqualTo(HttpStatusCode.Unauthorized)
        }
    }

    @Test
    fun shouldRespondUnauthorizedForExpiredToken() = testApp {
        val token = TestTokens.tokenFor(
            Uuid.random(),
            TestTokens.ADMIN_EMAIL,
            expiresAt = Date(System.currentTimeMillis() - 60_000),
        )

        httpClientWithToken(token).get(Persons()).apply {
            expectThat(status).isEqualTo(HttpStatusCode.Unauthorized)
        }
    }

    @Test
    fun shouldRespondForbiddenForAccountWithoutPermission() = testApp {
        val token = TestTokens.tokenFor(Uuid.random(), faker.internet().emailAddress())

        httpClientWithToken(token).get(Persons()).apply {
            expectThat(status).isEqualTo(HttpStatusCode.Forbidden)
            expectThat(contentType()?.withoutParameters()).isEqualTo(ContentType.Application.ProblemJson)
            expectThat(body<ProblemDetailsModel>().code).isEqualTo(ProblemCode.KEINE_BERECHTIGUNG)
        }
    }

    @Test
    fun shouldRespondForbiddenForKnownUserWithoutPermission() = testApp {
        val account = createAccountUser(UserStatus.ACTIVE, plannableAreas = emptyList())

        httpClientWithToken(account.token()).get(Persons()).apply {
            expectThat(status).isEqualTo(HttpStatusCode.Forbidden)
            expectThat(body<ProblemDetailsModel>().code).isEqualTo(ProblemCode.KEINE_BERECHTIGUNG)
        }
    }

    @Test
    fun shouldCreatePersonAndUserOnFirstCallOfAdminAccount() = testApp {
        val adminToken = TestTokens.adminToken()

        httpClientWithToken(adminToken).get(Persons()).apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
        }

        val adminUsers = httpClient.get(Users()).body<List<UserModel>>()
            .filter { it.keycloakId == TestTokens.adminAccountId }
        expectThat(adminUsers).single().and {
            get { email }.isEqualTo(TestTokens.ADMIN_EMAIL)
            get { status }.isEqualTo(UserStatus.ACTIVE)
        }
        val adminPerson = httpClient.get(Persons()).body<List<PersonModel>>()
            .single { it.id == adminUsers.single().personId }
        expectThat(adminPerson) {
            get { firstName }.isEqualTo("Test")
            get { lastName }.isEqualTo("Konto")
            get { emailAddresses }.contains(TestTokens.ADMIN_EMAIL)
        }
    }

    @Test
    fun shouldNotTreatUnverifiedAdminEmailAsAdmin() = testApp {
        val token = TestTokens.tokenFor(Uuid.random(), TestTokens.ADMIN_EMAIL, emailVerified = false)

        httpClientWithToken(token).get(Persons()).apply {
            expectThat(status).isEqualTo(HttpStatusCode.Forbidden)
            expectThat(body<ProblemDetailsModel>().code).isEqualTo(ProblemCode.KEINE_BERECHTIGUNG)
        }
    }

    @Test
    fun shouldAllowAdminToPlanEveryAreaAndNotCreateUserTwice() = testApp {
        val area = createArea()

        repeat(2) {
            httpClient.post(Areas.Area.Roles(Areas.Area(area.id, Areas()))) {
                setBody(RoleRequest("Rolle " + Uuid.random()))
            }.apply { expectThat(status).isEqualTo(HttpStatusCode.OK) }
        }

        expectThat(
            httpClient.get(Users()).body<List<UserModel>>().filter {
                it.keycloakId == TestTokens.adminAccountId
            },
        )
            .hasSize(1)
    }

    @Test
    fun shouldRespondForbiddenForLockedUser() = testApp {
        val account = createAccountUser(UserStatus.LOCKED, plannableAreas = listOf(createArea()))

        httpClientWithToken(account.token()).get(Persons()).apply {
            expectThat(status).isEqualTo(HttpStatusCode.Forbidden)
            expectThat(body<ProblemDetailsModel>().code).isEqualTo(ProblemCode.NUTZER_GESPERRT)
        }
    }

    @Test
    fun shouldActivateInvitedUserOnFirstSignIn() = testApp {
        val account = createAccountUser(UserStatus.INVITED, plannableAreas = listOf(createArea()))

        httpClientWithToken(account.token()).get(Persons()).apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
        }

        expectThat(httpClient.get(Users.User(account.userId, Users())).body<UserModel>().status)
            .isEqualTo(UserStatus.ACTIVE)
    }

    @Test
    fun shouldAllowPlanningOnlyInAreaWithPermission() = testApp {
        val areaA = createArea()
        val areaB = createArea()
        val planner = httpClientWithToken(createAccountUser(UserStatus.ACTIVE, listOf(areaA)).token())

        planner.post(Areas.Area.Roles(Areas.Area(areaA.id, Areas()))) { setBody(RoleRequest("Rolle A")) }.apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
        }
        planner.post(Areas.Area.Roles(Areas.Area(areaB.id, Areas()))) { setBody(RoleRequest("Rolle B")) }.apply {
            expectThat(status).isEqualTo(HttpStatusCode.Forbidden)
            expectThat(body<ProblemDetailsModel>().code).isEqualTo(ProblemCode.KEINE_BERECHTIGUNG)
        }
        planner.delete(Areas.Area(areaB.id, Areas())).apply {
            expectThat(status).isEqualTo(HttpStatusCode.Forbidden)
        }
    }

    private class AccountUser(val userId: Uuid, val accountId: Uuid, val email: String) {
        fun token(): String = TestTokens.tokenFor(accountId, email)
    }

    private suspend fun ApplicationTestBuilder.createArea(): AreaModel =
        httpClient.post(Areas()) { setBody(AreaRequest("Bereich " + Uuid.random())) }.body()

    private suspend fun ApplicationTestBuilder.createAccountUser(
        status: UserStatus,
        plannableAreas: List<AreaModel>,
    ): AccountUser {
        val person = httpClient.post(Persons()) {
            setBody(
                PersonRequest(
                    status = PersonStatus.ACTIVE,
                    isMember = true,
                    gender = Gender.FEMALE,
                    firstName = faker.name().firstName(),
                    lastName = faker.name().lastName(),
                    address = AddressRequest(
                        street = faker.address().streetName(),
                        streetNo = faker.address().streetAddressNumber(),
                        zipCode = faker.address().zipCode(),
                        city = faker.address().city(),
                        countryCode = faker.address().countryCode(),
                    ),
                ),
            )
        }.body<PersonModel>()
        val accountId = Uuid.random()
        val email = faker.internet().emailAddress()
        val userId = transaction {
            val insertedUserId = UserTable.insertAndGetId {
                it[keycloakId] = accountId
                it[personId] = EntityID(person.id, de.fegsb.person.PersonTable)
                it[this.email] = email
                it[this.status] = status
            }
            plannableAreas.forEach { area ->
                PlanningPermissionTable.insert {
                    it[userId] = insertedUserId
                    it[areaId] = EntityID(area.id, de.fegsb.area.AreaTable)
                }
            }
            insertedUserId.value
        }
        return AccountUser(userId, accountId, email)
    }
}
