@file:OptIn(ExperimentalUuidApi::class)

package app.nehemia.user

import app.nehemia.core.ProblemCode
import app.nehemia.core.ProblemDetailsModel
import app.nehemia.event.EventAssignmentCreateRequest
import app.nehemia.event.EventModel
import app.nehemia.event.EventRequest
import app.nehemia.event.EventTypeColor
import app.nehemia.event.EventTypeModel
import app.nehemia.event.EventTypeRequest
import app.nehemia.event.EventTypes
import app.nehemia.event.Events
import app.nehemia.ministry.Ministries
import app.nehemia.ministry.MinistryModel
import app.nehemia.ministry.MinistryRequest
import app.nehemia.ministry.RoleModel
import app.nehemia.ministry.RoleRequest
import app.nehemia.person.AddressRequest
import app.nehemia.person.Gender
import app.nehemia.person.PersonModel
import app.nehemia.person.PersonRequest
import app.nehemia.person.PersonRolesRequest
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
import kotlinx.coroutines.async
import kotlinx.coroutines.awaitAll
import kotlinx.coroutines.coroutineScope
import kotlinx.datetime.TimeZone
import kotlinx.datetime.toLocalDateTime
import org.jetbrains.exposed.v1.core.dao.id.EntityID
import org.jetbrains.exposed.v1.jdbc.insert
import org.jetbrains.exposed.v1.jdbc.insertAndGetId
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import org.junit.Test
import strikt.api.expectThat
import strikt.assertions.contains
import strikt.assertions.containsExactly
import strikt.assertions.doesNotContain
import strikt.assertions.hasSize
import strikt.assertions.isEqualTo
import strikt.assertions.isNotNull
import strikt.assertions.single
import strikt.assertions.startsWith
import java.util.Date
import kotlin.time.Clock
import kotlin.time.Duration.Companion.hours
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

private const val CONCURRENT_FIRST_CALLS = 5
private const val REPEATED_CONCURRENT_FIRST_CALL_ROUNDS = 20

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
    fun shouldRespondUnauthorizedForIdToken() = testApp {
        val token = TestTokens.tokenFor(Uuid.random(), TestTokens.ADMIN_EMAIL, tokenType = "ID")

        httpClientWithToken(token).get(Persons()).apply {
            expectThat(status).isEqualTo(HttpStatusCode.Unauthorized)
        }
    }

    @Test
    fun shouldRespondUnauthorizedForTokenOfOtherClient() = testApp {
        val token = TestTokens.tokenFor(Uuid.random(), TestTokens.ADMIN_EMAIL, clientId = "other-client")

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
        val account = createAccountUser(UserStatus.ACTIVE, plannableMinistries = emptyList())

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
    fun shouldCreateAdminOnlyOnceForConcurrentFirstCalls() {
        val adminEmail = faker.internet().emailAddress()
        testApp(adminEmail) {
            val adminClient = httpClientWithToken(TestTokens.tokenFor(Uuid.random(), adminEmail))

            val statuses = coroutineScope {
                List(CONCURRENT_FIRST_CALLS) { async { adminClient.get(Persons()).status } }.awaitAll()
            }

            expectThat(statuses).containsExactly(List(CONCURRENT_FIRST_CALLS) { HttpStatusCode.OK })
            expectThat(adminClient.get(Users()).body<List<UserModel>>().filter { it.email == adminEmail }).hasSize(1)
        }
    }

    @Test
    fun shouldBindAdminAccountToExistingUserIgnoringEmailCase() {
        val adminEmail = faker.internet().emailAddress().lowercase()
        var invitedUserId: Uuid? = null
        testApp {
            invitedUserId = createAccountUser(
                UserStatus.INVITED,
                plannableMinistries = emptyList(),
                email = adminEmail,
                accountId = null,
            ).userId
        }
        val accountId = Uuid.random()

        testApp(adminEmail) {
            val adminClient = httpClientWithToken(TestTokens.tokenFor(accountId, adminEmail.uppercase()))
            adminClient.get(Persons()).apply {
                expectThat(status).isEqualTo(HttpStatusCode.OK)
            }

            expectThat(adminClient.get(Users.User(checkNotNull(invitedUserId), Users())).body<UserModel>()) {
                get { keycloakId }.isEqualTo(accountId)
                get { status }.isEqualTo(UserStatus.ACTIVE)
            }
        }
    }

    @Test
    fun shouldBindAccountOfPlannerWithVerifiedEmail() = testApp {
        val user = createAccountUser(UserStatus.INVITED, listOf(createMinistry()), accountId = null)
        val accountId = Uuid.random()

        httpClientWithToken(TestTokens.tokenFor(accountId, user.email.uppercase())).get(Persons()).apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
        }

        expectThat(httpClient.get(Users.User(user.userId, Users())).body<UserModel>()) {
            get { keycloakId }.isEqualTo(accountId)
            get { status }.isEqualTo(UserStatus.ACTIVE)
        }
    }

    @Test
    fun shouldNotBindAccountWithUnverifiedEmail() = testApp {
        val user = createAccountUser(UserStatus.INVITED, listOf(createMinistry()), accountId = null)
        val token = TestTokens.tokenFor(Uuid.random(), user.email, emailVerified = false)

        httpClientWithToken(token).get(Persons()).apply {
            expectThat(status).isEqualTo(HttpStatusCode.Forbidden)
            expectThat(body<ProblemDetailsModel>().code).isEqualTo(ProblemCode.KEINE_BERECHTIGUNG)
        }

        expectThat(httpClient.get(Users.User(user.userId, Users())).body<UserModel>()) {
            get { keycloakId }.isEqualTo(null)
            get { status }.isEqualTo(UserStatus.INVITED)
        }
    }

    @Test
    fun shouldNotBindAccountToUserWithoutPermission() = testApp {
        val user = createAccountUser(UserStatus.INVITED, plannableMinistries = emptyList(), accountId = null)

        httpClientWithToken(TestTokens.tokenFor(Uuid.random(), user.email)).get(Persons()).apply {
            expectThat(status).isEqualTo(HttpStatusCode.Forbidden)
            expectThat(body<ProblemDetailsModel>().code).isEqualTo(ProblemCode.KEINE_BERECHTIGUNG)
        }

        expectThat(httpClient.get(Users.User(user.userId, Users())).body<UserModel>().keycloakId).isEqualTo(null)
    }

    @Test
    fun shouldNotBindAccountToLockedUser() = testApp {
        val user = createAccountUser(UserStatus.LOCKED, listOf(createMinistry()), accountId = null)

        httpClientWithToken(TestTokens.tokenFor(Uuid.random(), user.email)).get(Persons()).apply {
            expectThat(status).isEqualTo(HttpStatusCode.Forbidden)
            expectThat(body<ProblemDetailsModel>().code).isEqualTo(ProblemCode.NUTZER_GESPERRT)
        }

        expectThat(httpClient.get(Users.User(user.userId, Users())).body<UserModel>().keycloakId).isEqualTo(null)
    }

    @Test
    fun shouldNotBindSecondAccountToAlreadyBoundUser() = testApp {
        val user = createAccountUser(UserStatus.ACTIVE, listOf(createMinistry()))

        httpClientWithToken(TestTokens.tokenFor(Uuid.random(), user.email)).get(Persons()).apply {
            expectThat(status).isEqualTo(HttpStatusCode.Forbidden)
            expectThat(body<ProblemDetailsModel>().code).isEqualTo(ProblemCode.KEINE_BERECHTIGUNG)
        }

        expectThat(httpClient.get(Users.User(user.userId, Users())).body<UserModel>().keycloakId)
            .isEqualTo(user.accountId)
    }

    @Test
    fun shouldAllowAdminToCreateMinistry() = testApp {
        httpClientWithToken(TestTokens.adminToken()).post(Ministries()) {
            setBody(MinistryRequest("Bereich " + Uuid.random()))
        }.apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
        }
    }

    @Test
    fun shouldRejectMinistryCreationByPlannerOfOtherMinistry() = testApp {
        val planner = createAccountUser(UserStatus.ACTIVE, listOf(createMinistry()))
        val newMinistryName = "Bereich " + Uuid.random()

        httpClientWithToken(planner.token()).post(Ministries()) { setBody(MinistryRequest(newMinistryName)) }.apply {
            expectThat(status).isEqualTo(HttpStatusCode.Forbidden)
            expectThat(body<ProblemDetailsModel>().code).isEqualTo(ProblemCode.KEINE_BERECHTIGUNG)
        }
        expectThat(
            httpClient.get(Ministries()).body<List<MinistryModel>>().map {
                it.name
            },
        ).doesNotContain(newMinistryName)
    }

    @Test
    fun shouldBindAccountOnceForConcurrentFirstCalls() = testApp {
        repeat(REPEATED_CONCURRENT_FIRST_CALL_ROUNDS) {
            val user = createAccountUser(UserStatus.INVITED, listOf(createMinistry()), accountId = null)
            val accountId = Uuid.random()
            val accountClient = httpClientWithToken(TestTokens.tokenFor(accountId, user.email))

            val statuses = coroutineScope {
                List(CONCURRENT_FIRST_CALLS) { async { accountClient.get(Persons()).status } }.awaitAll()
            }

            expectThat(statuses).containsExactly(List(CONCURRENT_FIRST_CALLS) { HttpStatusCode.OK })
            expectThat(httpClient.get(Users.User(user.userId, Users())).body<UserModel>()) {
                get { keycloakId }.isEqualTo(accountId)
                get { status }.isEqualTo(UserStatus.ACTIVE)
            }
        }
    }

    @Test
    fun shouldBindOnlyOneOfConcurrentAccountsWithSameEmail() = testApp {
        val user = createAccountUser(UserStatus.INVITED, listOf(createMinistry()), accountId = null)
        val accountIds = List(CONCURRENT_FIRST_CALLS) { Uuid.random() }

        val statuses = coroutineScope {
            accountIds.map { accountId ->
                async { httpClientWithToken(TestTokens.tokenFor(accountId, user.email)).get(Persons()).status }
            }.awaitAll()
        }

        expectThat(statuses.count { it == HttpStatusCode.OK }).isEqualTo(1)
        expectThat(statuses.count { it == HttpStatusCode.Forbidden }).isEqualTo(CONCURRENT_FIRST_CALLS - 1)
        expectThat(httpClient.get(Users.User(user.userId, Users())).body<UserModel>().keycloakId)
            .isNotNull().get { this in accountIds }.isEqualTo(true)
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
    fun shouldAllowAdminToPlanEveryMinistryAndNotCreateUserTwice() = testApp {
        val ministry = createMinistry()

        repeat(2) {
            httpClient.post(Ministries.Ministry.Roles(Ministries.Ministry(ministry.id, Ministries()))) {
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
        val account = createAccountUser(UserStatus.LOCKED, plannableMinistries = listOf(createMinistry()))

        httpClientWithToken(account.token()).get(Persons()).apply {
            expectThat(status).isEqualTo(HttpStatusCode.Forbidden)
            expectThat(body<ProblemDetailsModel>().code).isEqualTo(ProblemCode.NUTZER_GESPERRT)
        }
    }

    @Test
    fun shouldActivateInvitedUserOnFirstSignIn() = testApp {
        val account = createAccountUser(UserStatus.INVITED, plannableMinistries = listOf(createMinistry()))

        httpClientWithToken(account.token()).get(Persons()).apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
        }

        expectThat(httpClient.get(Users.User(account.userId, Users())).body<UserModel>().status)
            .isEqualTo(UserStatus.ACTIVE)
    }

    @Test
    fun shouldAllowPlanningOnlyInMinistryWithPermission() = testApp {
        val ministryA = createMinistry()
        val ministryB = createMinistry()
        val planner = httpClientWithToken(createAccountUser(UserStatus.ACTIVE, listOf(ministryA)).token())

        planner.post(Ministries.Ministry.Roles(Ministries.Ministry(ministryA.id, Ministries()))) {
            setBody(RoleRequest("Rolle A"))
        }.apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
        }
        planner.post(Ministries.Ministry.Roles(Ministries.Ministry(ministryB.id, Ministries()))) {
            setBody(RoleRequest("Rolle B"))
        }.apply {
            expectThat(status).isEqualTo(HttpStatusCode.Forbidden)
            expectThat(body<ProblemDetailsModel>().code).isEqualTo(ProblemCode.KEINE_BERECHTIGUNG)
        }
        planner.delete(Ministries.Ministry(ministryB.id, Ministries())).apply {
            expectThat(status).isEqualTo(HttpStatusCode.Forbidden)
        }
    }

    @Test
    fun shouldAllowAssigningOnlyForRoleInMinistryWithPermission() = testApp {
        val ministryA = createMinistry()
        val ministryB = createMinistry()
        val roleA = createRole(ministryA)
        val roleB = createRole(ministryB)
        val event = httpClient.post(Events()) { setBody(newEventRequest()) }.body<EventModel>()
        val assignments = Events.Event.Assignments(Events.Event(event.id, Events()))
        val plannerAccount = createAccountUser(UserStatus.ACTIVE, listOf(ministryA))
        val planner = httpClientWithToken(plannerAccount.token())

        planner.post(assignments) { setBody(EventAssignmentCreateRequest(plannerAccount.personId, roleA.id)) }.apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
        }
        planner.post(assignments) { setBody(EventAssignmentCreateRequest(plannerAccount.personId, roleB.id)) }.apply {
            expectThat(status).isEqualTo(HttpStatusCode.Forbidden)
            expectThat(body<ProblemDetailsModel>().code).isEqualTo(ProblemCode.KEINE_BERECHTIGUNG)
        }

        httpClient.post(assignments) { setBody(EventAssignmentCreateRequest(plannerAccount.personId, roleB.id)) }
        planner.delete(Events.Event.Assignments.Assignment(plannerAccount.personId, roleB.id, assignments)).apply {
            expectThat(status).isEqualTo(HttpStatusCode.Forbidden)
            expectThat(body<ProblemDetailsModel>().code).isEqualTo(ProblemCode.KEINE_BERECHTIGUNG)
        }
        planner.delete(Events.Event.Assignments.Assignment(plannerAccount.personId, roleA.id, assignments)).apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
        }
    }

    @Test
    fun shouldAllowChangingPersonRolesOnlyForRolesInMinistryWithPermission() = testApp {
        val ministryA = createMinistry()
        val ministryB = createMinistry()
        val roleA = createRole(ministryA)
        val roleB = createRole(ministryB)
        val plannerAccount = createAccountUser(UserStatus.ACTIVE, listOf(ministryA))
        val planner = httpClientWithToken(plannerAccount.token())
        val roles = Persons.Person.Roles(Persons.Person(plannerAccount.personId, Persons()))

        planner.put(roles) { setBody(PersonRolesRequest(listOf(roleA.id))) }.apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
        }
        planner.put(roles) { setBody(PersonRolesRequest(listOf(roleA.id, roleB.id))) }.apply {
            expectThat(status).isEqualTo(HttpStatusCode.Forbidden)
            expectThat(body<ProblemDetailsModel>().code).isEqualTo(ProblemCode.KEINE_BERECHTIGUNG)
        }

        httpClient.put(roles) { setBody(PersonRolesRequest(listOf(roleA.id, roleB.id))) }
        planner.put(roles) { setBody(PersonRolesRequest(listOf(roleA.id))) }.apply {
            expectThat(status).isEqualTo(HttpStatusCode.Forbidden)
        }
        planner.put(roles) { setBody(PersonRolesRequest(listOf(roleA.id, roleB.id))) }.apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
        }
    }

    @Test
    fun shouldAllowOnlyAdminToChangeUsersButPlannerToReadThem() = testApp {
        val plannerAccount = createAccountUser(UserStatus.ACTIVE, listOf(createMinistry()))
        val planner = httpClientWithToken(plannerAccount.token())
        val request = UserRequest(plannerAccount.personId, plannerAccount.email, UserStatus.LOCKED)
        val userResource = Users.User(plannerAccount.userId, Users())

        planner.get(Users()).apply { expectThat(status).isEqualTo(HttpStatusCode.OK) }
        planner.post(Users()) { setBody(request) }.apply { expectForbiddenWithoutPermission() }
        planner.put(userResource) { setBody(request) }.apply { expectForbiddenWithoutPermission() }
        planner.delete(userResource).apply { expectForbiddenWithoutPermission() }

        expectThat(httpClient.get(userResource).body<UserModel>().status).isEqualTo(UserStatus.ACTIVE)
    }

    @Test
    fun shouldAllowOnlyAdminToChangeEventTypesButPlannerToReadThem() = testApp {
        val planner = httpClientWithToken(createAccountUser(UserStatus.ACTIVE, listOf(createMinistry())).token())
        val request =
            EventTypeRequest("Art " + Uuid.random(), EventTypeColor.ROSE, isDefault = false, isArchived = false)
        val type = httpClient.post(EventTypes()) { setBody(request) }.body<EventTypeModel>()
        val typeResource = EventTypes.EventType(type.id, EventTypes())

        planner.get(EventTypes()).apply { expectThat(status).isEqualTo(HttpStatusCode.OK) }
        planner.post(EventTypes()) { setBody(request) }.apply { expectForbiddenWithoutPermission() }
        planner.put(typeResource) { setBody(request.copy(isArchived = true)) }
            .apply { expectForbiddenWithoutPermission() }
        planner.delete(typeResource).apply { expectForbiddenWithoutPermission() }

        httpClient.delete(typeResource)
    }

    private suspend fun HttpResponse.expectForbiddenWithoutPermission() {
        expectThat(status).isEqualTo(HttpStatusCode.Forbidden)
        expectThat(body<ProblemDetailsModel>().code).isEqualTo(ProblemCode.KEINE_BERECHTIGUNG)
    }

    private suspend fun ApplicationTestBuilder.createRole(ministry: MinistryModel): RoleModel =
        httpClient.post(Ministries.Ministry.Roles(Ministries.Ministry(ministry.id, Ministries()))) {
            setBody(RoleRequest("Rolle " + Uuid.random()))
        }
            .body()

    private suspend fun ApplicationTestBuilder.newEventRequest(): EventRequest {
        val start = Clock.System.now() + 1.hours
        return EventRequest(
            name = faker.app().name(),
            typeId = defaultEventTypeId(),
            startTime = start.toLocalDateTime(TimeZone.UTC),
            endTime = (start + 2.hours).toLocalDateTime(TimeZone.UTC),
            location = faker.address().fullAddress(),
            description = faker.lorem().paragraph(),
            sequence = emptyMap(),
        )
    }

    private class AccountUser(val userId: Uuid, val personId: Uuid, val accountId: Uuid?, val email: String) {
        fun token(): String = TestTokens.tokenFor(checkNotNull(accountId), email)
    }

    private suspend fun ApplicationTestBuilder.createMinistry(): MinistryModel =
        httpClient.post(Ministries()) { setBody(MinistryRequest("Bereich " + Uuid.random())) }.body()

    private suspend fun ApplicationTestBuilder.createAccountUser(
        status: UserStatus,
        plannableMinistries: List<MinistryModel>,
        email: String = faker.internet().emailAddress(),
        accountId: Uuid? = Uuid.random(),
    ): AccountUser {
        val person = httpClient.post(Persons()) {
            setBody(
                PersonRequest(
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
        val userId = transaction {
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
            insertedUserId.value
        }
        return AccountUser(userId, person.id, accountId, email)
    }
}
