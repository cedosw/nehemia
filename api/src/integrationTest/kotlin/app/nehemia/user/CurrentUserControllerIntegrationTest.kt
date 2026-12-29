@file:OptIn(ExperimentalUuidApi::class)

package app.nehemia.user

import app.nehemia.core.ProblemCode
import app.nehemia.core.ProblemDetailsModel
import app.nehemia.ministry.Ministries
import app.nehemia.ministry.MinistryModel
import app.nehemia.ministry.MinistryRequest
import app.nehemia.person.AddressRequest
import app.nehemia.person.Gender
import app.nehemia.person.PersonModel
import app.nehemia.person.PersonRequest
import app.nehemia.person.Persons
import app.nehemia.testApp
import app.nehemia.testclasses.BaseTest
import app.nehemia.testclasses.TestTokens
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
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

class CurrentUserControllerIntegrationTest : BaseTest() {

    @Test
    fun shouldTellAdminToManageUsers() = testApp {
        httpClient.get(CurrentUser()).apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
            expectThat(body<CurrentUserModel>().mayManageUsers).isEqualTo(true)
        }
    }

    @Test
    fun shouldTellPlannerNotToManageUsers() = testApp {
        val planner = createAccountUser(UserStatus.ACTIVE, listOf(createMinistry()))

        httpClientWithToken(planner.token()).get(CurrentUser()).apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
            expectThat(body<CurrentUserModel>().mayManageUsers).isEqualTo(false)
        }
    }

    @Test
    fun shouldRespondOkWithoutPermissionForKnownUser() = testApp {
        val account = createAccountUser(UserStatus.ACTIVE)

        httpClientWithToken(account.token()).get(CurrentUser()).apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
            expectThat(body<CurrentUserModel>().mayManageUsers).isEqualTo(false)
        }
    }

    @Test
    fun shouldRespondOkWithoutPermissionForUnknownAccount() = testApp {
        val token = TestTokens.tokenFor(Uuid.random(), faker.internet().emailAddress())

        httpClientWithToken(token).get(CurrentUser()).apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
            expectThat(body<CurrentUserModel>().mayManageUsers).isEqualTo(false)
        }
    }

    @Test
    fun shouldRespondForbiddenOnOtherEndpointsWithoutPermission() = testApp {
        val account = createAccountUser(UserStatus.ACTIVE)
        val client = httpClientWithToken(account.token())

        client.get(CurrentUser()).apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
        }
        client.get(Users()).apply {
            expectThat(status).isEqualTo(HttpStatusCode.Forbidden)
            expectThat(body<ProblemDetailsModel>().code).isEqualTo(ProblemCode.KEINE_BERECHTIGUNG)
        }
    }

    @Test
    fun shouldRespondForbiddenForLockedUser() = testApp {
        val account = createAccountUser(UserStatus.LOCKED, listOf(createMinistry()))

        httpClientWithToken(account.token()).get(CurrentUser()).apply {
            expectThat(status).isEqualTo(HttpStatusCode.Forbidden)
            expectThat(body<ProblemDetailsModel>().code).isEqualTo(ProblemCode.NUTZER_GESPERRT)
        }
    }

    @Test
    fun shouldRespondForbiddenForLockedUserWithoutPermission() = testApp {
        val account = createAccountUser(UserStatus.LOCKED)

        httpClientWithToken(account.token()).get(CurrentUser()).apply {
            expectThat(status).isEqualTo(HttpStatusCode.Forbidden)
            expectThat(body<ProblemDetailsModel>().code).isEqualTo(ProblemCode.NUTZER_GESPERRT)
        }
    }

    @Test
    fun shouldRespondUnauthorizedWithoutToken() = testApp {
        httpClientWithToken(null).get(CurrentUser()).apply {
            expectThat(status).isEqualTo(HttpStatusCode.Unauthorized)
            expectThat(body<ProblemDetailsModel>().code).isEqualTo(ProblemCode.NICHT_ANGEMELDET)
        }
    }

    @Test
    fun shouldRespondForbiddenWithPersonalLink() = testApp {
        val linkToken = tokenOfNewLink(createPerson())

        httpClientWithToken(linkToken).get(CurrentUser()).apply {
            expectThat(status).isEqualTo(HttpStatusCode.Forbidden)
            expectThat(body<ProblemDetailsModel>().code).isEqualTo(ProblemCode.KEINE_BERECHTIGUNG)
        }
    }

    private suspend fun ApplicationTestBuilder.tokenOfNewLink(person: PersonModel): String =
        httpClient.post(PersonalLinkReplacement(person.id)).body<PersonalLinkModel>().url.substringAfterLast("/l/")

    private suspend fun ApplicationTestBuilder.createMinistry(): MinistryModel =
        httpClient.post(Ministries()) { setBody(MinistryRequest("Bereich " + Uuid.random())) }.body()

    private class AccountUser(val accountId: Uuid, val email: String) {
        fun token(): String = TestTokens.tokenFor(accountId, email)
    }

    private suspend fun ApplicationTestBuilder.createAccountUser(
        status: UserStatus,
        plannableMinistries: List<MinistryModel> = emptyList(),
    ): AccountUser {
        val person = createPerson()
        val accountId = Uuid.random()
        val email = faker.internet().emailAddress()
        transaction {
            val insertedUserId = UserTable.insertAndGetId {
                it[keycloakId] = accountId
                it[personId] = EntityID(person.id, app.nehemia.person.PersonTable)
                it[this.email] = email
                it[this.status] = status
            }
            plannableMinistries.forEach { ministry ->
                PlanningPermissionTable.insert {
                    it[userId] = insertedUserId
                    it[ministryId] = EntityID(ministry.id, app.nehemia.ministry.MinistryTable)
                }
            }
        }
        return AccountUser(accountId, email)
    }

    private suspend fun ApplicationTestBuilder.createPerson(): PersonModel = httpClient.post(Persons()) {
        setBody(
            PersonRequest(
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
