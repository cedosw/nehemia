@file:OptIn(ExperimentalUuidApi::class)

package app.nehemia.user

import app.nehemia.core.ProblemCode
import app.nehemia.core.ProblemDetailsModel
import app.nehemia.ministry.Ministries
import app.nehemia.ministry.MinistryModel
import app.nehemia.ministry.MinistryRequest
import app.nehemia.ministry.RoleRequest
import app.nehemia.person.PersonModel
import app.nehemia.person.PersonRequest
import app.nehemia.person.Persons
import app.nehemia.testApp
import app.nehemia.testclasses.BaseTest
import app.nehemia.testclasses.TestTokens
import io.ktor.client.HttpClient
import io.ktor.client.call.*
import io.ktor.client.plugins.resources.*
import io.ktor.client.request.*
import io.ktor.client.statement.*
import io.ktor.http.*
import io.ktor.server.testing.ApplicationTestBuilder
import org.junit.Test
import strikt.api.expectThat
import strikt.assertions.containsExactly
import strikt.assertions.isEmpty
import strikt.assertions.isEqualTo
import strikt.assertions.isFalse
import strikt.assertions.isNotNull
import strikt.assertions.isNull
import strikt.assertions.isTrue
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

class PersonPermissionIntegrationTest : BaseTest() {

    @Test
    fun shouldLetPersonWithoutUserAdministerAfterGrant() = testApp {
        val email = randomEmail()
        val person = createPerson(email)

        httpClient.put(permissionsOf(person)) { setBody(administration()) }.apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
            expectThat(body<PersonPermissionsModel>()) {
                get { managesNehemia }.isTrue()
                get { isAdminBySetup }.isFalse()
                get { isOwnUser }.isFalse()
                get { user }.isNotNull().and {
                    get { this.email }.isEqualTo(email)
                    get { this.status }.isEqualTo(UserStatus.INVITED)
                    get { keycloakId }.isNull()
                }
            }
        }

        val newAdmin = accountClient(email.uppercase())
        val other = createPerson(randomEmail())
        newAdmin.put(permissionsOf(other)) { setBody(administration()) }.apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
        }
        newAdmin.get(permissionsOf(person)).apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
            expectThat(body<PersonPermissionsModel>()) {
                get { isOwnUser }.isTrue()
                get { user }.isNotNull().get { this.status }.isEqualTo(UserStatus.ACTIVE)
            }
        }
    }

    @Test
    fun shouldLetPlannerPlanOnlyGrantedMinistryWithoutGrantingPermissions() = testApp {
        val granted = createMinistry()
        val other = createMinistry()
        val email = randomEmail()
        val person = createPerson(email)

        httpClient.put(permissionsOf(person)) { setBody(planning(granted)) }.apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
            expectThat(body<PersonPermissionsModel>().plannableMinistryIds).containsExactly(granted.id)
        }

        val planner = accountClient(email)
        planner.addRole(granted).apply { expectThat(status).isEqualTo(HttpStatusCode.OK) }
        planner.addRole(other).apply { expectThat(status).isEqualTo(HttpStatusCode.Forbidden) }
        planner.put(permissionsOf(person)) { setBody(administration()) }.apply {
            expectProblem(HttpStatusCode.Forbidden, ProblemCode.KEINE_BERECHTIGUNG)
        }
    }

    @Test
    fun shouldNotBindAccountWithUnverifiedEmail() = testApp {
        val email = randomEmail()
        val person = createPerson(email)
        grant(person, administration())

        val token = TestTokens.tokenFor(Uuid.random(), email, emailVerified = false)
        httpClientWithToken(token).get(Persons()).apply {
            expectProblem(HttpStatusCode.Forbidden, ProblemCode.KEINE_BERECHTIGUNG)
        }

        expectThat(permissions(person).user).isNotNull().get { keycloakId }.isNull()
    }

    @Test
    fun shouldDropRevokedPermissionsOnNextCall() = testApp {
        val ministry = createMinistry()
        val email = randomEmail()
        val person = createPerson(email)
        grant(person, administration(ministry))
        val account = accountClient(email)
        account.get(permissionsOf(person)).apply { expectThat(status).isEqualTo(HttpStatusCode.OK) }

        httpClient.put(permissionsOf(person)) { setBody(planning(ministry)) }.apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
        }
        account.get(permissionsOf(person)).apply {
            expectThat(status).isEqualTo(HttpStatusCode.Forbidden)
        }
        account.addRole(ministry).apply { expectThat(status).isEqualTo(HttpStatusCode.OK) }

        httpClient.put(permissionsOf(person)) { setBody(planning()) }.apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
            expectThat(body<PersonPermissionsModel>().plannableMinistryIds).isEmpty()
        }
        account.addRole(ministry).apply {
            expectProblem(HttpStatusCode.Forbidden, ProblemCode.KEINE_BERECHTIGUNG)
        }
    }

    @Test
    fun shouldKeepAdminFromSetupWithoutStoredPermission() = testApp {
        val adminUserPersonId = run {
            httpClient.get(Persons())
            httpClient.get(Users()).body<List<UserModel>>()
                .single { it.keycloakId == TestTokens.adminAccountId }.personId
        }
        val resource = PersonPermissions(adminUserPersonId)

        httpClient.get(resource).apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
            expectThat(body<PersonPermissionsModel>()) {
                get { isAdminBySetup }.isTrue()
                get { managesNehemia }.isFalse()
                get { isOwnUser }.isTrue()
            }
        }
        httpClient.put(resource) { setBody(planning()) }.apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
        }
        httpClient.get(resource).apply { expectThat(status).isEqualTo(HttpStatusCode.OK) }
    }

    @Test
    fun shouldRejectPlannerAndAnonymous() = testApp {
        val email = randomEmail()
        val person = createPerson(email)
        grant(person, planning(createMinistry()))
        val planner = accountClient(email)

        planner.get(permissionsOf(person)).apply {
            expectProblem(HttpStatusCode.Forbidden, ProblemCode.KEINE_BERECHTIGUNG)
        }
        planner.put(permissionsOf(person)) { setBody(administration()) }.apply {
            expectProblem(HttpStatusCode.Forbidden, ProblemCode.KEINE_BERECHTIGUNG)
        }
        httpClientWithToken(null).get(permissionsOf(person)).apply {
            expectThat(status).isEqualTo(HttpStatusCode.Unauthorized)
        }
        httpClientWithToken(null).put(permissionsOf(person)) { setBody(administration()) }.apply {
            expectThat(status).isEqualTo(HttpStatusCode.Unauthorized)
        }
        expectThat(permissions(person).managesNehemia).isFalse()
    }

    @Test
    fun shouldGiveUserFromPersonalLinkTheCurrentEmailAddress() = testApp {
        listOf(null, randomEmail()).forEach { formerEmail ->
            val person = createPerson(formerEmail)
            httpClient.post(PersonalLinks(person.id)).apply {
                expectThat(status).isEqualTo(HttpStatusCode.OK)
            }
            val currentEmail = randomEmail()
            updateEmail(person, currentEmail)

            httpClient.put(permissionsOf(person)) { setBody(administration()) }.apply {
                expectThat(status).isEqualTo(HttpStatusCode.OK)
                expectThat(body<PersonPermissionsModel>().user).isNotNull().get { email }.isEqualTo(currentEmail)
            }

            accountClient(currentEmail).get(permissionsOf(person)).apply {
                expectThat(status).isEqualTo(HttpStatusCode.OK)
            }
        }
    }

    @Test
    fun shouldRejectGrantWithoutEmailAddressAndChangeNothing() = testApp {
        val person = createPerson(email = null)

        httpClient.put(permissionsOf(person)) { setBody(administration(createMinistry())) }.apply {
            expectProblem(HttpStatusCode.Conflict, ProblemCode.EMAIL_ADRESSE_FEHLT)
        }

        expectThat(permissions(person)) {
            get { user }.isNull()
            get { managesNehemia }.isFalse()
            get { plannableMinistryIds }.isEmpty()
        }
    }

    @Test
    fun shouldAllowGrantWithoutEmailAddressForBoundAccount() = testApp {
        val email = randomEmail()
        val person = createPerson(email)
        val ministry = createMinistry()
        grant(person, planning(ministry))
        accountClient(email).get(Persons())
        updateEmail(person, email = null)

        httpClient.put(permissionsOf(person)) { setBody(administration(ministry)) }.apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
            expectThat(body<PersonPermissionsModel>().user).isNotNull().get { this.email }.isEqualTo(email)
        }
    }

    @Test
    fun shouldRejectDuplicateEmailAddressAndChangeNothing() = testApp {
        val email = randomEmail()
        grant(createPerson(email), administration())
        val person = createPerson(email.uppercase())

        httpClient.put(permissionsOf(person)) { setBody(administration()) }.apply {
            expectProblem(HttpStatusCode.Conflict, ProblemCode.EMAIL_ADRESSE_VERGEBEN)
        }

        expectThat(permissions(person)) {
            get { user }.isNull()
            get { managesNehemia }.isFalse()
        }
    }

    @Test
    fun shouldAllowPartialRevocationAlthoughAnotherUserHasTheEmailAddress() = testApp {
        val email = randomEmail()
        val person = createPerson(email)
        val ministry = createMinistry()
        grant(person, administration(ministry))
        httpClient.post(PersonalLinks(createPerson(email).id)).apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
        }

        httpClient.put(permissionsOf(person)) { setBody(planning(ministry)) }.apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
            expectThat(body<PersonPermissionsModel>().managesNehemia).isFalse()
        }
    }

    @Test
    fun shouldBindAccountToPermittedUserAlthoughAPersonalLinkUserSharesTheEmailAddress() = testApp {
        val email = randomEmail()
        val person = createPerson(email)
        grant(person, administration())
        httpClient.post(PersonalLinks(createPerson(email).id)).apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
        }

        accountClient(email).get(permissionsOf(person)).apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
            expectThat(body<PersonPermissionsModel>().isOwnUser).isTrue()
        }
    }

    @Test
    fun shouldRejectRevokingOwnAdministrationAndChangeNothing() = testApp {
        val email = randomEmail()
        val person = createPerson(email)
        val ministry = createMinistry()
        grant(person, administration())
        val admin = accountClient(email)

        admin.put(permissionsOf(person)) { setBody(planning(ministry)) }.apply {
            expectProblem(HttpStatusCode.Conflict, ProblemCode.EIGENE_VERWALTUNG_NICHT_ENTZIEHBAR)
        }

        expectThat(permissions(person)) {
            get { managesNehemia }.isTrue()
            get { plannableMinistryIds }.isEmpty()
        }
    }

    @Test
    fun shouldKeepEmailAddressOfUserFromPersonalLinkWhenGrantIsRejected() = testApp {
        val formerEmail = randomEmail()
        val takenEmail = randomEmail()
        httpClient.put(permissionsOf(createPerson(takenEmail))) { setBody(administration()) }.apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
        }
        val person = createPerson(formerEmail)
        httpClient.post(PersonalLinks(person.id)).apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
        }
        updateEmail(person, takenEmail)

        httpClient.put(permissionsOf(person)) { setBody(administration()) }.apply {
            expectProblem(HttpStatusCode.Conflict, ProblemCode.EMAIL_ADRESSE_VERGEBEN)
        }

        expectThat(permissions(person)) {
            get { user }.isNotNull().get { email }.isEqualTo(formerEmail)
            get { managesNehemia }.isFalse()
        }
    }

    @Test
    fun shouldNotReportPersonSharingTheSetupEmailAddressAsAdminBySetup() = testApp {
        httpClient.get(Persons()).apply { expectThat(status).isEqualTo(HttpStatusCode.OK) }
        val relative = createPerson(TestTokens.ADMIN_EMAIL)

        expectThat(permissions(relative).isAdminBySetup).isFalse()
    }

    @Test
    fun shouldDropPermissionsWhenUserIsArchived() = testApp {
        val email = randomEmail()
        val person = createPerson(email)
        val ministry = createMinistry()
        httpClient.put(permissionsOf(person)) { setBody(administration(ministry)) }.apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
        }
        val token = TestTokens.tokenFor(Uuid.random(), email)
        httpClientWithToken(token).get(permissionsOf(person)).apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
        }
        val user = checkNotNull(permissions(person).user)

        changeStatus(user, UserStatus.ARCHIVED)
        changeStatus(user, UserStatus.ACTIVE)

        httpClientWithToken(token).get(Persons()).apply {
            expectProblem(HttpStatusCode.Forbidden, ProblemCode.KEINE_BERECHTIGUNG)
        }
        expectThat(permissions(person)) {
            get { managesNehemia }.isFalse()
            get { plannableMinistryIds }.isEmpty()
            get { this.user }.isNotNull().get { keycloakId }.isNull()
        }
    }

    @Test
    fun shouldKeepPermissionsWhenUserIsLocked() = testApp {
        val email = randomEmail()
        val person = createPerson(email)
        val ministry = createMinistry()
        httpClient.put(permissionsOf(person)) { setBody(administration(ministry)) }.apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
        }
        val user = checkNotNull(permissions(person).user)

        changeStatus(user, UserStatus.LOCKED)

        expectThat(permissions(person)) {
            get { managesNehemia }.isTrue()
            get { plannableMinistryIds }.containsExactly(ministry.id)
        }
    }

    @Test
    fun shouldRejectUnknownMinistryAndUnknownPerson() = testApp {
        val person = createPerson(randomEmail())

        httpClient.put(permissionsOf(person)) {
            setBody(PersonPermissionsRequest(managesNehemia = false, plannableMinistryIds = listOf(Uuid.random())))
        }.apply { expectProblem(HttpStatusCode.BadRequest, ProblemCode.UNGUELTIGE_ANFRAGE) }

        httpClient.get(PersonPermissions(Uuid.random())).apply {
            expectProblem(HttpStatusCode.NotFound, ProblemCode.NICHT_GEFUNDEN)
        }
        httpClient.put(PersonPermissions(Uuid.random())) { setBody(administration()) }.apply {
            expectProblem(HttpStatusCode.NotFound, ProblemCode.NICHT_GEFUNDEN)
        }
    }

    private suspend fun HttpResponse.expectProblem(expectedStatus: HttpStatusCode, code: ProblemCode) {
        expectThat(status).isEqualTo(expectedStatus)
        expectThat(body<ProblemDetailsModel>().code).isEqualTo(code)
    }

    private fun randomEmail() = "person-${Uuid.random()}@example.org"

    private fun permissionsOf(person: PersonModel) = PersonPermissions(person.id)

    private fun administration(vararg ministries: MinistryModel) =
        PersonPermissionsRequest(managesNehemia = true, plannableMinistryIds = ministries.map { it.id })

    private fun planning(vararg ministries: MinistryModel) =
        PersonPermissionsRequest(managesNehemia = false, plannableMinistryIds = ministries.map { it.id })

    private fun ApplicationTestBuilder.accountClient(email: String): HttpClient =
        httpClientWithToken(TestTokens.tokenFor(Uuid.random(), email))

    private suspend fun ApplicationTestBuilder.permissions(person: PersonModel): PersonPermissionsModel {
        val response = httpClient.get(permissionsOf(person))
        expectThat(response.status).isEqualTo(HttpStatusCode.OK)
        return response.body()
    }

    private suspend fun ApplicationTestBuilder.grant(person: PersonModel, request: PersonPermissionsRequest) {
        httpClient.put(permissionsOf(person)) { setBody(request) }.apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
        }
    }

    private suspend fun ApplicationTestBuilder.changeStatus(user: UserModel, status: UserStatus) {
        httpClient.put(Users.User(user.id, Users())) {
            setBody(UserRequest(personId = user.personId, email = user.email, status = status))
        }.apply { expectThat(this.status).isEqualTo(HttpStatusCode.OK) }
    }

    private suspend fun ApplicationTestBuilder.createPerson(email: String?): PersonModel =
        httpClient.post(Persons()) { setBody(personRequest(email)) }.body()

    private suspend fun ApplicationTestBuilder.updateEmail(person: PersonModel, email: String?) {
        httpClient.put(Persons.Person(person.id, Persons())) { setBody(personRequest(email)) }.apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
        }
    }

    private fun personRequest(email: String?) = PersonRequest(
        firstName = faker.name().firstName(),
        lastName = faker.name().lastName(),
        emailAddresses = listOfNotNull(email),
    )

    private suspend fun ApplicationTestBuilder.createMinistry(): MinistryModel =
        httpClient.post(Ministries()) { setBody(MinistryRequest("Bereich " + Uuid.random())) }.body()

    private suspend fun HttpClient.addRole(ministry: MinistryModel): HttpResponse =
        post(Ministries.Ministry.Roles(Ministries.Ministry(ministry.id, Ministries()))) {
            setBody(RoleRequest("Rolle " + Uuid.random()))
        }
}
