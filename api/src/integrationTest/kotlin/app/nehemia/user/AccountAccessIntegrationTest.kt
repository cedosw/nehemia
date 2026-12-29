@file:OptIn(ExperimentalUuidApi::class)

package app.nehemia.user

import app.nehemia.core.ProblemCode
import app.nehemia.core.ProblemDetailsModel
import app.nehemia.ministry.Ministries
import app.nehemia.ministry.MinistryModel
import app.nehemia.ministry.MinistryRequest
import app.nehemia.person.PersonModel
import app.nehemia.person.PersonRequest
import app.nehemia.person.Persons
import app.nehemia.testApp
import app.nehemia.testclasses.BaseTest
import app.nehemia.testclasses.TestKeycloakServer
import app.nehemia.testclasses.TestTokens
import ch.qos.logback.classic.Logger
import ch.qos.logback.classic.spi.ILoggingEvent
import ch.qos.logback.classic.spi.ThrowableProxyUtil
import ch.qos.logback.core.read.ListAppender
import io.ktor.client.call.*
import io.ktor.client.plugins.resources.*
import io.ktor.client.request.*
import io.ktor.client.statement.*
import io.ktor.http.*
import io.ktor.server.testing.ApplicationTestBuilder
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.async
import kotlinx.coroutines.awaitAll
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.runBlocking
import org.junit.After
import org.junit.Test
import org.slf4j.LoggerFactory
import strikt.api.expectThat
import strikt.assertions.all
import strikt.assertions.contains
import strikt.assertions.containsExactlyInAnyOrder
import strikt.assertions.hasSize
import strikt.assertions.isEmpty
import strikt.assertions.isEqualTo
import strikt.assertions.isFalse
import strikt.assertions.isLessThan
import strikt.assertions.isNotEmpty
import strikt.assertions.isNotEqualTo
import strikt.assertions.isNull
import strikt.assertions.isTrue
import java.util.concurrent.atomic.AtomicInteger
import kotlin.time.Duration.Companion.seconds
import kotlin.time.measureTime
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

class AccountAccessIntegrationTest : BaseTest() {

    @After
    fun resetKeycloak() = TestKeycloakServer.reset()

    @Test
    fun shouldCreateAndBindAccountForPersonWithPermission() = testApp {
        val email = randomEmail()
        val person = createPerson(email)
        grantAdministration(person)

        val password = httpClient.post(PersonAccountAccess(person.id)).let {
            expectThat(it.status).isEqualTo(HttpStatusCode.OK)
            expectThat(it.headers[HttpHeaders.CacheControl]).isEqualTo("no-store")
            it.body<AccountAccessPasswordModel>()
        }

        expectThat(password.signInEmail).isEqualTo(email)
        expectThat(password.temporaryPassword.length).isEqualTo(TEMPORARY_PASSWORD_LENGTH)
        val account = TestKeycloakServer.accountsWithEmail(email).single()
        expectThat(account) {
            get { firstName }.isEqualTo(person.firstName)
            get { lastName }.isEqualTo(person.lastName)
            get { emailVerified }.isTrue()
            get { enabled }.isTrue()
            get { this.password }.isEqualTo(password.temporaryPassword)
            get { isPasswordTemporary }.isTrue()
        }
        expectThat(user(person)) {
            get { keycloakId }.isEqualTo(account.id)
            get { status }.isEqualTo(UserStatus.INVITED)
        }
    }

    @Test
    fun shouldTakeOverExistingUnboundAccount() = testApp {
        val email = randomEmail()
        val person = createPerson(email)
        grantAdministration(person)
        val existing = TestKeycloakServer.addAccount(email)

        val password = setUp(person)

        val account = TestKeycloakServer.accountsWithEmail(email).single()
        expectThat(account) {
            get { id }.isEqualTo(existing.id)
            get { firstName }.isEqualTo("Von")
            get { emailVerified }.isTrue()
            get { this.password }.isEqualTo(password.temporaryPassword)
            get { isPasswordTemporary }.isTrue()
        }
        expectThat(TestKeycloakServer.hasEndedSessions(account.id)).isTrue()
        expectThat(user(person).keycloakId).isEqualTo(existing.id)
    }

    @Test
    fun shouldTakeOverAccountWithAnotherUserNameByItsEmailAddress() = testApp {
        val email = randomEmail()
        val person = createPerson(email)
        grantAdministration(person)
        val existing = TestKeycloakServer.addAccount(email, username = "frueher-${Uuid.random()}")

        setUp(person)

        expectThat(TestKeycloakServer.accountsWithEmail(email).single().id).isEqualTo(existing.id)
        expectThat(user(person).keycloakId).isEqualTo(existing.id)
    }

    @Test
    fun shouldCreateAccountWithTheEmailAddressAsUserName() = testApp {
        val email = randomEmail()
        val person = createPerson(email)
        grantAdministration(person)

        setUp(person)

        expectThat(TestKeycloakServer.accountsWithEmail(email).single().username).isEqualTo(email.lowercase())
    }

    @Test
    fun shouldRejectAccountBoundToAnotherUserAndChangeNothing() = testApp {
        val email = randomEmail()
        val owner = createPerson(email)
        grantAdministration(owner)
        setUp(owner)
        val account = TestKeycloakServer.accountsWithEmail(email).single()
        updateUserEmail(user(owner), randomEmail())
        val person = createPerson(email)
        grantAdministration(person)

        httpClient.post(PersonAccountAccess(person.id)).apply {
            expectProblem(HttpStatusCode.Conflict, ProblemCode.KONTOZUGANG_ANDERWEITIG_VERGEBEN)
        }

        expectThat(TestKeycloakServer.accountsWithEmail(email).single().password).isEqualTo(account.password)
        expectThat(TestKeycloakServer.hasEndedSessions(account.id)).isFalse()
        expectThat(user(person).keycloakId).isNull()
        expectThat(user(owner).keycloakId).isEqualTo(account.id)
    }

    @Test
    fun shouldRejectUserNameTakenByAccountWithOtherAddress() = testApp {
        val email = randomEmail()
        val person = createPerson(email)
        grantAdministration(person)
        TestKeycloakServer.addAccount(randomEmail(), username = email)

        httpClient.post(PersonAccountAccess(person.id)).apply {
            expectProblem(HttpStatusCode.Conflict, ProblemCode.KONTOZUGANG_ABGELEHNT)
        }

        expectThat(user(person).keycloakId).isNull()
    }

    @Test
    fun shouldRejectUserWithoutPermissionOrBlockedWithoutCallingKeycloak() = testApp {
        val withoutUser = createPerson(randomEmail())
        val withoutPermission = createPerson(randomEmail())
        httpClient.post(PersonalLinks(withoutPermission.id)).apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
        }
        val locked = createPerson(randomEmail())
        grantAdministration(locked)
        changeStatus(user(locked), UserStatus.LOCKED)
        val archived = createPerson(randomEmail())
        grantAdministration(archived)
        changeStatus(user(archived), UserStatus.ARCHIVED)
        val requestsBefore = TestKeycloakServer.requestCount()

        listOf(withoutUser, withoutPermission, locked, archived).forEach { person ->
            listOf(
                httpClient.post(PersonAccountAccess(person.id)),
                httpClient.post(temporaryPasswordOf(person)),
            ).forEach { it.expectProblem(HttpStatusCode.Conflict, ProblemCode.KONTOZUGANG_NICHT_MOEGLICH) }
        }

        expectThat(TestKeycloakServer.requestCount()).isEqualTo(requestsBefore)
    }

    @Test
    fun shouldSetUpAccountForPlannerButNotTwice() = testApp {
        val person = createPerson(randomEmail())
        grantPlanning(person)
        setUp(person)

        httpClient.post(PersonAccountAccess(person.id)).apply {
            expectProblem(HttpStatusCode.Conflict, ProblemCode.KONTOZUGANG_VORHANDEN)
        }
    }

    @Test
    fun shouldSetUpOnlyOnceWhenCalledConcurrently() = testApp {
        val email = randomEmail()
        val person = createPerson(email)
        grantAdministration(person)
        TestKeycloakServer.responseDelayMillis = 100

        val responses = coroutineScope {
            List(2) { async(Dispatchers.IO) { httpClient.post(PersonAccountAccess(person.id)) } }.awaitAll()
        }

        expectThat(responses.map { it.status })
            .containsExactlyInAnyOrder(HttpStatusCode.OK, HttpStatusCode.Conflict)
        val password = responses.single { it.status == HttpStatusCode.OK }.body<AccountAccessPasswordModel>()
        expectThat(TestKeycloakServer.accountsWithEmail(email).single().password)
            .isEqualTo(password.temporaryPassword)
    }

    @Test
    fun shouldSetUpAgainWhenTheBoundAccountIsGoneFromKeycloak() = testApp {
        val email = randomEmail()
        val person = createPerson(email)
        grantAdministration(person)
        setUp(person)
        val deletedId = TestKeycloakServer.accountsWithEmail(email).single().id
        TestKeycloakServer.delete(deletedId)
        httpClient.post(temporaryPasswordOf(person)).apply {
            expectProblem(HttpStatusCode.Conflict, ProblemCode.KONTOZUGANG_FEHLT)
        }

        val password = setUp(person)

        val account = TestKeycloakServer.accountsWithEmail(email).single()
        expectThat(account.id).isNotEqualTo(deletedId)
        expectThat(account.password).isEqualTo(password.temporaryPassword)
        expectThat(user(person).keycloakId).isEqualTo(account.id)
    }

    @Test
    fun shouldKeepBindingWhenKeycloakCannotTellWhetherTheAccountExists() = testApp {
        val email = randomEmail()
        val person = createPerson(email)
        grantAdministration(person)
        setUp(person)
        val accountId = TestKeycloakServer.accountsWithEmail(email).single().id
        TestKeycloakServer.failAccountLookups = true

        httpClient.post(PersonAccountAccess(person.id)).apply {
            expectProblem(HttpStatusCode.ServiceUnavailable, ProblemCode.ANMELDEDIENST_NICHT_ERREICHBAR)
        }

        TestKeycloakServer.reset()
        expectThat(user(person).keycloakId).isEqualTo(accountId)
    }

    @Test
    fun shouldNotTakeOverDisabledAccount() = testApp {
        val email = randomEmail()
        val person = createPerson(email)
        grantAdministration(person)
        val existing = TestKeycloakServer.addAccount(email)
        TestKeycloakServer.disable(existing.id)

        httpClient.post(PersonAccountAccess(person.id)).apply {
            expectProblem(HttpStatusCode.Conflict, ProblemCode.KONTOZUGANG_DEAKTIVIERT)
        }

        expectThat(TestKeycloakServer.accountsWithEmail(email).single()).isEqualTo(existing.copy(enabled = false))
        expectThat(TestKeycloakServer.hasEndedSessions(existing.id)).isFalse()
        expectThat(user(person).keycloakId).isNull()
    }

    @Test
    fun shouldNotReplacePasswordOfDisabledAccount() = testApp {
        val email = randomEmail()
        val person = createPerson(email)
        grantAdministration(person)
        val password = setUp(person)
        val accountId = TestKeycloakServer.accountsWithEmail(email).single().id
        TestKeycloakServer.disable(accountId)

        httpClient.post(temporaryPasswordOf(person)).apply {
            expectProblem(HttpStatusCode.Conflict, ProblemCode.KONTOZUGANG_DEAKTIVIERT)
        }

        expectThat(TestKeycloakServer.accountsWithEmail(email).single()) {
            get { this.password }.isEqualTo(password.temporaryPassword)
            get { enabled }.isFalse()
        }
        expectThat(TestKeycloakServer.hasEndedSessions(accountId)).isFalse()
    }

    @Test
    fun shouldSearchForTheExactEmailAddress() = testApp {
        val person = createPerson(randomEmail())
        grantAdministration(person)
        val searchesBefore = TestKeycloakServer.searches().size

        setUp(person)

        val searches = TestKeycloakServer.searches().drop(searchesBefore)
        expectThat(searches).isNotEmpty()
        expectThat(searches).all { contains("exact=true") }
    }

    @Test
    fun shouldNotTakeOverPartialMatch() = testApp {
        val email = randomEmail()
        val person = createPerson(email)
        grantAdministration(person)
        val partialMatch = TestKeycloakServer.addAccount("vor-$email")
        TestKeycloakServer.ignoreExactSearch = true

        setUp(person)

        val account = TestKeycloakServer.accountsWithEmail(email).single()
        expectThat(account.id).isNotEqualTo(partialMatch.id)
        expectThat(user(person).keycloakId).isEqualTo(account.id)
        expectThat(TestKeycloakServer.accountsWithEmail(partialMatch.email).single()).isEqualTo(partialMatch)
    }

    @Test
    fun shouldTakeOverAccountWhoseEmailAddressDiffersOnlyInCase() = testApp {
        val email = randomEmail()
        val person = createPerson(email)
        grantAdministration(person)
        val existing = TestKeycloakServer.addAccount(email.uppercase())

        setUp(person)

        expectThat(user(person).keycloakId).isEqualTo(existing.id)
    }

    @Test
    fun shouldReplacePasswordsOneAfterAnother() = testApp {
        val person = createPerson(randomEmail())
        grantAdministration(person)
        setUp(person)
        val running = AtomicInteger()
        val mostRunningAtOnce = AtomicInteger()
        TestKeycloakServer.beforePasswordIsSet = {
            mostRunningAtOnce.accumulateAndGet(running.incrementAndGet(), ::maxOf)
            Thread.sleep(200)
            running.decrementAndGet()
        }

        val responses = coroutineScope {
            List(2) { async(Dispatchers.IO) { httpClient.post(temporaryPasswordOf(person)) } }.awaitAll()
        }

        expectThat(responses.map { it.status }).all { isEqualTo(HttpStatusCode.OK) }
        expectThat(mostRunningAtOnce.get()).isEqualTo(1)
    }

    @Test
    fun shouldAnswer503InsteadOfWaitingLongForAnotherAccountAccess() =
        testApp(configOverrides = mapOf("nehemia.keycloakAdmin.timeoutMillis" to "1000")) {
            val persons = List(2) { createPerson(randomEmail()).also { grantAdministration(it) } }
            TestKeycloakServer.responseDelayMillis = 400

            val responses = coroutineScope {
                persons.map { async(Dispatchers.IO) { httpClient.post(PersonAccountAccess(it.id)) } }.awaitAll()
            }

            expectThat(responses.map { it.status })
                .containsExactlyInAnyOrder(HttpStatusCode.OK, HttpStatusCode.ServiceUnavailable)
        }

    @Test
    fun shouldNotReportRejectedAccountAsUnavailableService() = testApp {
        val email = randomEmail()
        val person = createPerson(email)
        grantAdministration(person)
        TestKeycloakServer.addAccount(email)
        TestKeycloakServer.rejectUpdates = true

        httpClient.post(PersonAccountAccess(person.id)).apply {
            expectProblem(HttpStatusCode.Conflict, ProblemCode.KONTOZUGANG_ABGELEHNT)
        }

        expectThat(user(person).keycloakId).isNull()
    }

    @Test
    fun shouldReplacePasswordAndEndSessions() = testApp {
        val email = randomEmail()
        val person = createPerson(email)
        grantAdministration(person)
        val first = setUp(person)
        val accountId = TestKeycloakServer.accountsWithEmail(email).single().id
        expectThat(TestKeycloakServer.hasEndedSessions(accountId)).isFalse()

        val second = httpClient.post(temporaryPasswordOf(person)).let {
            expectThat(it.status).isEqualTo(HttpStatusCode.OK)
            expectThat(it.headers[HttpHeaders.CacheControl]).isEqualTo("no-store")
            it.body<AccountAccessPasswordModel>()
        }

        expectThat(second.signInEmail).isEqualTo(email)
        expectThat(second.temporaryPassword).isNotEqualTo(first.temporaryPassword)
        expectThat(TestKeycloakServer.accountsWithEmail(email).single()) {
            get { password }.isEqualTo(second.temporaryPassword)
            get { isPasswordTemporary }.isTrue()
        }
        expectThat(TestKeycloakServer.hasEndedSessions(accountId)).isTrue()
    }

    @Test
    fun shouldRejectNewPasswordForOwnUserAndForUserWithoutAccount() = testApp {
        val email = randomEmail()
        val person = createPerson(email)
        grantAdministration(person)

        httpClient.post(temporaryPasswordOf(person)).apply {
            expectProblem(HttpStatusCode.Conflict, ProblemCode.KONTOZUGANG_FEHLT)
        }
        httpClientWithToken(TestTokens.tokenFor(Uuid.random(), email)).post(temporaryPasswordOf(person)).apply {
            expectProblem(HttpStatusCode.Conflict, ProblemCode.EIGENES_PASSWORT_NICHT_ERSETZBAR)
        }
    }

    @Test
    fun shouldRejectPlannerAndAnonymous() = testApp {
        val email = randomEmail()
        val person = createPerson(email)
        grantPlanning(person)
        val planner = httpClientWithToken(TestTokens.tokenFor(Uuid.random(), email))

        listOf(planner.post(PersonAccountAccess(person.id)), planner.post(temporaryPasswordOf(person))).forEach {
            it.expectProblem(HttpStatusCode.Forbidden, ProblemCode.KEINE_BERECHTIGUNG)
        }
        val anonymous = httpClientWithToken(null)
        listOf(anonymous.post(PersonAccountAccess(person.id)), anonymous.post(temporaryPasswordOf(person))).forEach {
            expectThat(it.status).isEqualTo(HttpStatusCode.Unauthorized)
        }
        expectThat(TestKeycloakServer.accountsWithEmail(email)).isEmpty()
    }

    @Test
    fun shouldAnswer503WhenKeycloakIsNotReachable() =
        testApp(configOverrides = mapOf("nehemia.keycloakAdmin.url" to "http://localhost:1")) { expectUnavailable() }

    @Test
    fun shouldAnswer503WhenKeycloakRejectsTheSecret() =
        testApp(configOverrides = mapOf("nehemia.keycloakAdmin.clientSecret" to "wrong")) { expectUnavailable() }

    @Test
    fun shouldAnswer503WhenKeycloakDoesNotAnswerInTime() =
        testApp(configOverrides = mapOf("nehemia.keycloakAdmin.timeoutMillis" to "200")) {
            TestKeycloakServer.responseDelayMillis = 1000
            expectUnavailable()
        }

    @Test
    fun shouldAnswer503WhenKeycloakStallsAfterTheHeaders() =
        testApp(configOverrides = mapOf("nehemia.keycloakAdmin.timeoutMillis" to "200")) {
            val person = createPerson(randomEmail())
            grantAdministration(person)
            TestKeycloakServer.stallAfterHeadersMillis = 10_000

            val duration = measureTime {
                httpClient.post(PersonAccountAccess(person.id)).apply {
                    expectProblem(HttpStatusCode.ServiceUnavailable, ProblemCode.ANMELDEDIENST_NICHT_ERREICHBAR)
                }
            }

            expectThat(duration).isLessThan(5.seconds)
        }

    @Test
    fun shouldBindAccountOnSecondAttemptWhenBindingFailed() = testApp {
        val email = randomEmail()
        val person = createPerson(email)
        grantAdministration(person)
        val user = user(person)
        TestKeycloakServer.beforePasswordIsSet = { runBlocking { changeStatus(user, UserStatus.LOCKED) } }
        httpClient.post(PersonAccountAccess(person.id)).apply {
            expectProblem(HttpStatusCode.Conflict, ProblemCode.KONFLIKT)
        }
        expectThat(TestKeycloakServer.accountsWithEmail(email)).hasSize(1)
        expectThat(user(person).keycloakId).isNull()

        TestKeycloakServer.reset()
        changeStatus(user, UserStatus.INVITED)
        setUp(person)

        val account = TestKeycloakServer.accountsWithEmail(email).single()
        expectThat(user(person).keycloakId).isEqualTo(account.id)
    }

    @Test
    fun shouldBindAccountOnSecondAttemptWhenSettingThePasswordFailed() = testApp {
        val email = randomEmail()
        val person = createPerson(email)
        grantAdministration(person)
        TestKeycloakServer.failPasswordRequests = true
        httpClient.post(PersonAccountAccess(person.id)).apply {
            expectProblem(HttpStatusCode.ServiceUnavailable, ProblemCode.ANMELDEDIENST_NICHT_ERREICHBAR)
        }
        expectThat(user(person).keycloakId).isNull()

        TestKeycloakServer.reset()
        setUp(person)

        val account = TestKeycloakServer.accountsWithEmail(email).single()
        expectThat(user(person).keycloakId).isEqualTo(account.id)
    }

    @Test
    fun shouldNotLogPasswordOrSecret() = testApp {
        val person = createPerson(randomEmail())
        grantAdministration(person)
        val log = ListAppender<ILoggingEvent>().apply { start() }
        val rootLogger = LoggerFactory.getLogger(org.slf4j.Logger.ROOT_LOGGER_NAME) as Logger
        rootLogger.addAppender(log)
        val passwords = mutableListOf<String>()
        try {
            passwords += setUp(person).temporaryPassword
            passwords += httpClient.post(temporaryPasswordOf(person)).let {
                expectThat(it.status).isEqualTo(HttpStatusCode.OK)
                it.body<AccountAccessPasswordModel>().temporaryPassword
            }
            TestKeycloakServer.failPasswordRequests = true
            httpClient.post(temporaryPasswordOf(person)).apply {
                expectProblem(HttpStatusCode.ServiceUnavailable, ProblemCode.ANMELDEDIENST_NICHT_ERREICHBAR)
                expectThat(bodyAsText().contains("\"value\"")).isFalse()
            }
        } finally {
            rootLogger.detachAppender(log)
        }

        val lines = log.list.map { event ->
            event.formattedMessage + event.throwableProxy?.let(ThrowableProxyUtil::asString).orEmpty()
        }
        expectThat(lines).isNotEmpty()
        expectThat(lines.any { it.contains("reset-password with status 500") }).isTrue()
        expectThat(lines).all {
            not().contains(TestKeycloakServer.CLIENT_SECRET)
            not().contains("\"value\"")
            passwords.forEach { not().contains(it) }
        }
    }

    private suspend fun ApplicationTestBuilder.expectUnavailable() {
        val person = createPerson(randomEmail())
        grantAdministration(person)

        httpClient.post(PersonAccountAccess(person.id)).apply {
            expectProblem(HttpStatusCode.ServiceUnavailable, ProblemCode.ANMELDEDIENST_NICHT_ERREICHBAR)
        }

        expectThat(user(person).keycloakId).isNull()
        httpClient.get(Persons()).apply { expectThat(status).isEqualTo(HttpStatusCode.OK) }
    }

    private suspend fun HttpResponse.expectProblem(expectedStatus: HttpStatusCode, code: ProblemCode) {
        expectThat(status).isEqualTo(expectedStatus)
        expectThat(body<ProblemDetailsModel>().code).isEqualTo(code)
    }

    private fun randomEmail() = "person-${Uuid.random()}@example.org"

    private fun temporaryPasswordOf(person: PersonModel) =
        PersonAccountAccess.TemporaryPassword(PersonAccountAccess(person.id))

    private suspend fun ApplicationTestBuilder.createPerson(email: String): PersonModel {
        val response = httpClient.post(Persons()) {
            setBody(
                PersonRequest(
                    firstName = faker.name().firstName(),
                    lastName = faker.name().lastName(),
                    emailAddresses = listOf(email),
                ),
            )
        }
        expectThat(response.status).isEqualTo(HttpStatusCode.OK)
        return response.body()
    }

    private suspend fun ApplicationTestBuilder.setUp(person: PersonModel): AccountAccessPasswordModel {
        val response = httpClient.post(PersonAccountAccess(person.id))
        expectThat(response.status).isEqualTo(HttpStatusCode.OK)
        return response.body()
    }

    private suspend fun ApplicationTestBuilder.grantAdministration(person: PersonModel) =
        grant(person, PersonPermissionsRequest(managesNehemia = true, plannableMinistryIds = emptyList()))

    private suspend fun ApplicationTestBuilder.grantPlanning(person: PersonModel) {
        val response = httpClient.post(Ministries()) {
            setBody(MinistryRequest(name = "Bereich ${Uuid.random()}"))
        }
        expectThat(response.status).isEqualTo(HttpStatusCode.OK)
        val ministry = response.body<MinistryModel>()
        grant(person, PersonPermissionsRequest(managesNehemia = false, plannableMinistryIds = listOf(ministry.id)))
    }

    private suspend fun ApplicationTestBuilder.grant(person: PersonModel, request: PersonPermissionsRequest) {
        httpClient.put(PersonPermissions(person.id)) { setBody(request) }.apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
        }
    }

    private suspend fun ApplicationTestBuilder.user(person: PersonModel): UserModel {
        val response = httpClient.get(PersonPermissions(person.id))
        expectThat(response.status).isEqualTo(HttpStatusCode.OK)
        return checkNotNull(response.body<PersonPermissionsModel>().user)
    }

    private suspend fun ApplicationTestBuilder.changeStatus(user: UserModel, status: UserStatus) =
        updateUser(UserRequest(personId = user.personId, email = user.email, status = status), user)

    private suspend fun ApplicationTestBuilder.updateUserEmail(user: UserModel, email: String) =
        updateUser(UserRequest(personId = user.personId, email = email, status = user.status), user)

    private suspend fun ApplicationTestBuilder.updateUser(request: UserRequest, user: UserModel) {
        httpClient.put(Users.User(user.id, Users())) { setBody(request) }.apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
        }
    }
}
