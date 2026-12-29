@file:OptIn(ExperimentalUuidApi::class)

package app.nehemia.ministry

import app.nehemia.core.ProblemCode
import app.nehemia.core.ProblemDetailsModel
import app.nehemia.testApp
import app.nehemia.testclasses.BaseTest
import io.ktor.client.call.*
import io.ktor.client.plugins.resources.*
import io.ktor.client.request.*
import io.ktor.http.*
import io.ktor.server.testing.ApplicationTestBuilder
import org.junit.Test
import strikt.api.expectThat
import strikt.assertions.contains
import strikt.assertions.containsExactly
import strikt.assertions.isEqualTo
import strikt.assertions.isFalse
import strikt.assertions.isTrue
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

class MinistryControllerIntegrationTest : BaseTest() {

    @Test
    fun shouldCreateRenameListAndDeleteMinistry() = testApp {
        val created = createMinistry()
        val ministryResource = Ministries.Ministry(created.id, Ministries())

        httpClient.get(Ministries()).apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
            expectThat(body<List<MinistryModel>>().map { it.id }).contains(created.id)
        }

        val newName = "Neu " + Uuid.random()
        httpClient.put(ministryResource) { setBody(MinistryRequest(newName)) }.apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
            expectThat(body<MinistryModel>()).get { name }.isEqualTo(newName)
        }
        httpClient.get(ministryResource).apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
            expectThat(body<MinistryModel>()).get { name }.isEqualTo(newName)
        }

        httpClient.delete(ministryResource).apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
            expectThat(body<Map<String, Boolean>>()).get { get("isDeleted") }.isEqualTo(true)
        }
        httpClient.get(ministryResource).apply {
            expectThat(status).isEqualTo(HttpStatusCode.NotFound)
        }
    }

    @Test
    fun shouldRejectDuplicateMinistryName() = testApp {
        val created = createMinistry()

        httpClient.post(Ministries()) { setBody(MinistryRequest(created.name)) }.apply {
            expectThat(status).isEqualTo(HttpStatusCode.Conflict)
            expectThat(contentType()?.withoutParameters()).isEqualTo(ContentType.Application.ProblemJson)
            expectThat(body<ProblemDetailsModel>().code).isEqualTo(ProblemCode.BEREICH_EXISTIERT_BEREITS)
        }
    }

    @Test
    fun shouldRejectBlankMinistryName() = testApp {
        httpClient.post(Ministries()) { setBody(MinistryRequest("  ")) }.apply {
            expectThat(status).isEqualTo(HttpStatusCode.BadRequest)
        }
    }

    @Test
    fun shouldRespondNotFoundWhenUpdatingUnknownMinistry() = testApp {
        httpClient.put(Ministries.Ministry(Uuid.random(), Ministries())) {
            setBody(MinistryRequest("Unbekannt"))
        }.apply {
            expectThat(status).isEqualTo(HttpStatusCode.NotFound)
        }
    }

    @Test
    fun shouldNotDeleteMinistryWithRoles() = testApp {
        val ministry = createMinistry()
        createRole(ministry)

        httpClient.delete(Ministries.Ministry(ministry.id, Ministries())).apply {
            expectThat(status).isEqualTo(HttpStatusCode.Conflict)
            expectThat(contentType()?.withoutParameters()).isEqualTo(ContentType.Application.ProblemJson)
            expectThat(body<ProblemDetailsModel>().code).isEqualTo(ProblemCode.BEREICH_HAT_ROLLEN)
        }
    }

    @Test
    fun shouldCreateRoleAndToggleMandatory() = testApp {
        val ministry = createMinistry()
        val roles = Ministries.Ministry.Roles(Ministries.Ministry(ministry.id, Ministries()))
        val request = RoleRequest(name = "Piano " + Uuid.random(), mandatory = true)

        val created = httpClient.post(roles) { setBody(request) }.apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
        }.body<RoleModel>()
        expectThat(created) {
            get { ministryId }.isEqualTo(ministry.id)
            get { name }.isEqualTo(request.name)
            get { mandatory }.isTrue()
        }

        httpClient.put(Ministries.Ministry.Roles.Role(created.id, roles)) {
            setBody(request.copy(mandatory = false))
        }.apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
            expectThat(body<RoleModel>()).get { mandatory }.isFalse()
        }

        httpClient.get(roles).apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
            expectThat(body<List<RoleModel>>().map { it.id }).containsExactly(created.id)
        }

        httpClient.delete(Ministries.Ministry.Roles.Role(created.id, roles)).apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
            expectThat(body<Map<String, Boolean>>()).get { get("isDeleted") }.isEqualTo(true)
        }
    }

    @Test
    fun shouldRejectDuplicateRoleNameInSameMinistryButAllowItInAnother() = testApp {
        val ministry = createMinistry()
        val otherMinistry = createMinistry()
        val role = createRole(ministry)

        httpClient.post(Ministries.Ministry.Roles(Ministries.Ministry(ministry.id, Ministries()))) {
            setBody(RoleRequest(role.name))
        }.apply {
            expectThat(status).isEqualTo(HttpStatusCode.Conflict)
            expectThat(contentType()?.withoutParameters()).isEqualTo(ContentType.Application.ProblemJson)
            expectThat(body<ProblemDetailsModel>().code).isEqualTo(ProblemCode.ROLLE_EXISTIERT_BEREITS)
        }

        httpClient.post(Ministries.Ministry.Roles(Ministries.Ministry(otherMinistry.id, Ministries()))) {
            setBody(RoleRequest(role.name))
        }
            .apply {
                expectThat(status).isEqualTo(HttpStatusCode.OK)
            }
    }

    @Test
    fun shouldRespondNotFoundForRoleOfOtherMinistry() = testApp {
        val ministry = createMinistry()
        val otherMinistry = createMinistry()
        val role = createRole(ministry)
        val rolesOfOtherMinistry = Ministries.Ministry.Roles(Ministries.Ministry(otherMinistry.id, Ministries()))

        httpClient.put(Ministries.Ministry.Roles.Role(role.id, rolesOfOtherMinistry)) {
            setBody(RoleRequest("Anders"))
        }.apply {
            expectThat(status).isEqualTo(HttpStatusCode.NotFound)
        }
        httpClient.post(Ministries.Ministry.Roles(Ministries.Ministry(Uuid.random(), Ministries()))) {
            setBody(RoleRequest("Anders"))
        }.apply {
            expectThat(status).isEqualTo(HttpStatusCode.NotFound)
        }
    }

    private suspend fun ApplicationTestBuilder.createMinistry(): MinistryModel =
        httpClient.post(Ministries()) { setBody(MinistryRequest("Bereich " + Uuid.random())) }.body()

    private suspend fun ApplicationTestBuilder.createRole(ministry: MinistryModel): RoleModel =
        httpClient.post(Ministries.Ministry.Roles(Ministries.Ministry(ministry.id, Ministries()))) {
            setBody(RoleRequest("Rolle " + Uuid.random()))
        }.body()
}
