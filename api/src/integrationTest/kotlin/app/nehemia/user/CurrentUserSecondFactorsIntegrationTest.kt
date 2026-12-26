@file:OptIn(ExperimentalUuidApi::class)

package app.nehemia.user

import app.nehemia.core.ProblemCode
import app.nehemia.core.ProblemDetailsModel
import app.nehemia.testApp
import app.nehemia.testclasses.BaseTest
import app.nehemia.testclasses.TestKeycloakServer
import app.nehemia.testclasses.TestTokens
import io.ktor.client.call.*
import io.ktor.client.plugins.resources.*
import io.ktor.client.statement.*
import io.ktor.http.*
import org.junit.After
import org.junit.Test
import strikt.api.expectThat
import strikt.assertions.containsExactly
import strikt.assertions.isEmpty
import strikt.assertions.isEqualTo
import strikt.assertions.isFalse
import kotlin.time.Instant
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

private const val CREATED_DATE = 1_767_261_600_000L

class CurrentUserSecondFactorsIntegrationTest : BaseTest() {

    @After
    fun resetKeycloak() {
        TestKeycloakServer.reset()
    }

    @Test
    fun shouldListOnlyAuthenticatorAppsOfOwnAccount() = testApp {
        val account = TestKeycloakServer.addAccount(faker.internet().emailAddress())
        val otherAccount = TestKeycloakServer.addAccount(faker.internet().emailAddress())
        TestKeycloakServer.addCredential(account.id, "password", null, CREATED_DATE)
        val labelled = TestKeycloakServer.addCredential(account.id, "otp", "Handy", CREATED_DATE)
        val unlabelled = TestKeycloakServer.addCredential(account.id, "otp", null, CREATED_DATE)
        TestKeycloakServer.addCredential(otherAccount.id, "otp", "Fremd", CREATED_DATE)

        httpClientWithToken(TestTokens.tokenFor(account.id, account.email)).get(CurrentUserSecondFactors()).apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
            val createdAt = Instant.fromEpochMilliseconds(CREATED_DATE)
            expectThat(body<List<SecondFactorModel>>()).containsExactly(
                SecondFactorModel(labelled.id, "Handy", createdAt),
                SecondFactorModel(unlabelled.id, null, createdAt),
            )
            expectThat(bodyAsText().contains("credentialData")).isFalse()
            expectThat(bodyAsText().contains("priority")).isFalse()
        }
    }

    @Test
    fun shouldListNothingWithoutAuthenticatorApp() = testApp {
        val account = TestKeycloakServer.addAccount(faker.internet().emailAddress())

        httpClientWithToken(TestTokens.tokenFor(account.id, account.email)).get(CurrentUserSecondFactors()).apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
            expectThat(body<List<SecondFactorModel>>()).isEmpty()
        }
    }

    @Test
    fun shouldRespondUnauthorizedWithoutToken() = testApp {
        httpClientWithToken(null).get(CurrentUserSecondFactors()).apply {
            expectThat(status).isEqualTo(HttpStatusCode.Unauthorized)
            expectThat(body<ProblemDetailsModel>().code).isEqualTo(ProblemCode.NICHT_ANGEMELDET)
        }
    }

    @Test
    fun shouldRespondServiceUnavailableWhenKeycloakFails() = testApp {
        val accountId = Uuid.random()
        TestKeycloakServer.failAccountLookups = true

        val token = TestTokens.tokenFor(accountId, faker.internet().emailAddress())
        httpClientWithToken(token).get(CurrentUserSecondFactors()).apply {
            expectThat(status).isEqualTo(HttpStatusCode.ServiceUnavailable)
            expectThat(body<ProblemDetailsModel>().code).isEqualTo(ProblemCode.ANMELDEDIENST_NICHT_ERREICHBAR)
        }
    }
}
