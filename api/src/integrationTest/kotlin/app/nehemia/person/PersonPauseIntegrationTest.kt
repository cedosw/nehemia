@file:OptIn(ExperimentalUuidApi::class)

package app.nehemia.person

import app.nehemia.core.ProblemCode
import app.nehemia.core.ProblemDetailsModel
import app.nehemia.ministry.Ministries
import app.nehemia.ministry.MinistryModel
import app.nehemia.ministry.MinistryRequest
import app.nehemia.ministry.RoleModel
import app.nehemia.ministry.RoleRequest
import app.nehemia.testApp
import app.nehemia.testclasses.BaseTest
import app.nehemia.testclasses.TestTokens
import app.nehemia.user.PlanningPermissionTable
import app.nehemia.user.UserStatus
import app.nehemia.user.UserTable
import io.ktor.client.call.*
import io.ktor.client.plugins.resources.*
import io.ktor.client.request.*
import io.ktor.client.statement.*
import io.ktor.http.*
import io.ktor.server.testing.ApplicationTestBuilder
import kotlinx.datetime.DateTimeUnit
import kotlinx.datetime.minus
import kotlinx.datetime.plus
import org.jetbrains.exposed.v1.core.dao.id.EntityID
import org.jetbrains.exposed.v1.core.eq
import org.jetbrains.exposed.v1.jdbc.insert
import org.jetbrains.exposed.v1.jdbc.insertAndGetId
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import org.jetbrains.exposed.v1.jdbc.update
import org.junit.Test
import strikt.api.expectThat
import strikt.assertions.isEqualTo
import strikt.assertions.isNull
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

class PersonPauseIntegrationTest : BaseTest() {
    @Test
    fun shouldPauseWithoutEndAndResume() = testApp {
        val person = createPerson()
        expectThat(person.pause).isNull()

        httpClient.put(pauseOf(person)) { setBody(PersonPauseRequest()) }.apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
            expectThat(body<PersonModel>().pause).isEqualTo(PersonPauseModel(null))
        }
        expectThat(httpClient.get(personOf(person)).body<PersonModel>().pause).isEqualTo(PersonPauseModel(null))

        httpClient.delete(pauseOf(person)).apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
            expectThat(body<PersonModel>().pause).isNull()
        }
    }

    @Test
    fun shouldPauseUntilDateInclusive() = testApp {
        val person = createPerson()
        val today = PersonPauseModel.today()

        httpClient.put(pauseOf(person)) { setBody(PersonPauseRequest(today)) }

        expectThat(httpClient.get(personOf(person)).body<PersonModel>().pause).isEqualTo(PersonPauseModel(today))
    }

    @Test
    fun shouldIgnorePauseWhoseEndHasPassed() = testApp {
        val person = createPerson()
        transaction {
            PersonTable.update({ PersonTable.id eq person.id }) {
                it[isPaused] = true
                it[pausedUntil] = PersonPauseModel.today().minus(1, DateTimeUnit.DAY)
            }
        }

        expectThat(httpClient.get(personOf(person)).body<PersonModel>().pause).isNull()
    }

    @Test
    fun shouldRejectPauseWhoseEndIsInThePast() = testApp {
        val person = createPerson()

        httpClient.put(pauseOf(person)) {
            setBody(PersonPauseRequest(PersonPauseModel.today().minus(1, DateTimeUnit.DAY)))
        }.apply {
            expectThat(status).isEqualTo(HttpStatusCode.BadRequest)
            expectThat(body<ProblemDetailsModel>().code).isEqualTo(ProblemCode.UNGUELTIGE_ANFRAGE)
        }
        expectThat(httpClient.get(personOf(person)).body<PersonModel>().pause).isNull()
    }

    @Test
    fun shouldKeepPauseWhenPersonIsUpdated() = testApp {
        val person = createPerson()
        val until = PersonPauseModel.today().plus(10, DateTimeUnit.DAY)
        httpClient.put(pauseOf(person)) { setBody(PersonPauseRequest(until)) }

        val updated = httpClient.put(personOf(person)) {
            setBody(PersonRequest(firstName = "Neu", lastName = person.lastName))
        }.body<PersonModel>()

        expectThat(updated.pause).isEqualTo(PersonPauseModel(until))
    }

    @Test
    fun shouldAllowPlannerOfMinistryWithRoleOfPersonToPauseAndResume() = testApp {
        val ministry = createMinistry()
        val person = createPersonWithRoleIn(ministry)
        val planner = httpClientWithToken(createPlannerToken(listOf(ministry)))

        planner.put(pauseOf(person)) { setBody(PersonPauseRequest()) }.apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
            expectThat(body<PersonModel>().pause).isEqualTo(PersonPauseModel(null))
        }
        planner.delete(pauseOf(person)).apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
            expectThat(body<PersonModel>().pause).isNull()
        }
    }

    @Test
    fun shouldRespondForbiddenForPlannerWithoutMinistryOfPersonsRoles() = testApp {
        val person = createPersonWithRoleIn(createMinistry())
        val planner = httpClientWithToken(createPlannerToken(listOf(createMinistry())))
        val personWithoutRole = createPerson()

        listOf(
            planner.put(pauseOf(person)) { setBody(PersonPauseRequest()) },
            planner.delete(pauseOf(person)),
            planner.put(pauseOf(personWithoutRole)) { setBody(PersonPauseRequest()) },
        ).forEach { it.expectForbidden() }
        expectThat(httpClient.get(personOf(person)).body<PersonModel>().pause).isNull()
    }

    @Test
    fun shouldAllowAdminToPauseWithoutRole() = testApp {
        val person = createPerson()

        expectThat(httpClient.put(pauseOf(person)) { setBody(PersonPauseRequest()) }.status)
            .isEqualTo(HttpStatusCode.OK)
    }

    @Test
    fun shouldRespondNotFoundForUnknownPerson() = testApp {
        val unknown = Persons.Person.Pause(Persons.Person(Uuid.random(), Persons()))

        expectThat(httpClient.put(unknown) { setBody(PersonPauseRequest()) }.status).isEqualTo(HttpStatusCode.NotFound)
        expectThat(httpClient.delete(unknown).status).isEqualTo(HttpStatusCode.NotFound)
    }

    private suspend fun HttpResponse.expectForbidden() {
        expectThat(status).isEqualTo(HttpStatusCode.Forbidden)
        expectThat(body<ProblemDetailsModel>().code).isEqualTo(ProblemCode.KEINE_BERECHTIGUNG)
    }

    private fun personOf(person: PersonModel) = Persons.Person(person.id, Persons())

    private fun pauseOf(person: PersonModel) = Persons.Person.Pause(personOf(person))

    private suspend fun ApplicationTestBuilder.createMinistry(): MinistryModel =
        httpClient.post(Ministries()) { setBody(MinistryRequest("Bereich " + Uuid.random())) }.body()

    private suspend fun ApplicationTestBuilder.createPersonWithRoleIn(ministry: MinistryModel): PersonModel {
        val person = createPerson()
        val role = httpClient.post(Ministries.Ministry.Roles(Ministries.Ministry(ministry.id, Ministries()))) {
            setBody(RoleRequest("Rolle " + Uuid.random()))
        }.body<RoleModel>()
        httpClient.put(Persons.Person.Roles(personOf(person))) { setBody(PersonRolesRequest(listOf(role.id))) }
        return person
    }

    private suspend fun ApplicationTestBuilder.createPlannerToken(plannableMinistries: List<MinistryModel>): String {
        val person = createPerson()
        val accountId = Uuid.random()
        val email = faker.internet().emailAddress()
        transaction {
            val userId = UserTable.insertAndGetId {
                it[keycloakId] = accountId
                it[personId] = EntityID(person.id, PersonTable)
                it[this.email] = email
                it[status] = UserStatus.ACTIVE
            }
            plannableMinistries.forEach { ministry ->
                PlanningPermissionTable.insert {
                    it[this.userId] = userId
                    it[ministryId] = EntityID(ministry.id, app.nehemia.ministry.MinistryTable)
                }
            }
        }
        return TestTokens.tokenFor(accountId, email)
    }

    private suspend fun ApplicationTestBuilder.createPerson(): PersonModel = httpClient.post(Persons()) {
        setBody(PersonRequest(firstName = faker.name().firstName(), lastName = faker.name().lastName()))
    }.body()
}
