@file:OptIn(ExperimentalUuidApi::class)

package de.fegsb.area

import de.fegsb.core.ProblemCode
import de.fegsb.core.ProblemDetailsModel
import de.fegsb.testApp
import de.fegsb.testclasses.BaseTest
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

class AreaControllerIntegrationTest : BaseTest() {

    @Test
    fun shouldCreateRenameListAndDeleteArea() = testApp {
        val created = createArea()
        val areaResource = Areas.Area(created.id, Areas())

        httpClient.get(Areas()).apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
            expectThat(body<List<AreaModel>>().map { it.id }).contains(created.id)
        }

        val newName = "Neu " + Uuid.random()
        httpClient.put(areaResource) { setBody(AreaRequest(newName)) }.apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
            expectThat(body<AreaModel>()).get { name }.isEqualTo(newName)
        }
        httpClient.get(areaResource).apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
            expectThat(body<AreaModel>()).get { name }.isEqualTo(newName)
        }

        httpClient.delete(areaResource).apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
            expectThat(body<Map<String, Boolean>>()).get { get("isDeleted") }.isEqualTo(true)
        }
        httpClient.get(areaResource).apply {
            expectThat(status).isEqualTo(HttpStatusCode.NotFound)
        }
    }

    @Test
    fun shouldRejectDuplicateAreaName() = testApp {
        val created = createArea()

        httpClient.post(Areas()) { setBody(AreaRequest(created.name)) }.apply {
            expectThat(status).isEqualTo(HttpStatusCode.Conflict)
            expectThat(contentType()?.withoutParameters()).isEqualTo(ContentType.Application.ProblemJson)
            expectThat(body<ProblemDetailsModel>().code).isEqualTo(ProblemCode.BEREICH_EXISTIERT_BEREITS)
        }
    }

    @Test
    fun shouldRejectBlankAreaName() = testApp {
        httpClient.post(Areas()) { setBody(AreaRequest("  ")) }.apply {
            expectThat(status).isEqualTo(HttpStatusCode.BadRequest)
        }
    }

    @Test
    fun shouldRespondNotFoundWhenUpdatingUnknownArea() = testApp {
        httpClient.put(Areas.Area(Uuid.random(), Areas())) { setBody(AreaRequest("Unbekannt")) }.apply {
            expectThat(status).isEqualTo(HttpStatusCode.NotFound)
        }
    }

    @Test
    fun shouldNotDeleteAreaWithRoles() = testApp {
        val area = createArea()
        createRole(area)

        httpClient.delete(Areas.Area(area.id, Areas())).apply {
            expectThat(status).isEqualTo(HttpStatusCode.Conflict)
            expectThat(contentType()?.withoutParameters()).isEqualTo(ContentType.Application.ProblemJson)
            expectThat(body<ProblemDetailsModel>().code).isEqualTo(ProblemCode.BEREICH_HAT_ROLLEN)
        }
    }

    @Test
    fun shouldCreateRoleAndToggleMandatory() = testApp {
        val area = createArea()
        val roles = Areas.Area.Roles(Areas.Area(area.id, Areas()))
        val request = RoleRequest(name = "Piano " + Uuid.random(), mandatory = true)

        val created = httpClient.post(roles) { setBody(request) }.apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
        }.body<RoleModel>()
        expectThat(created) {
            get { areaId }.isEqualTo(area.id)
            get { name }.isEqualTo(request.name)
            get { mandatory }.isTrue()
        }

        httpClient.put(Areas.Area.Roles.Role(created.id, roles)) { setBody(request.copy(mandatory = false)) }.apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
            expectThat(body<RoleModel>()).get { mandatory }.isFalse()
        }

        httpClient.get(roles).apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
            expectThat(body<List<RoleModel>>().map { it.id }).containsExactly(created.id)
        }

        httpClient.delete(Areas.Area.Roles.Role(created.id, roles)).apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
            expectThat(body<Map<String, Boolean>>()).get { get("isDeleted") }.isEqualTo(true)
        }
    }

    @Test
    fun shouldRejectDuplicateRoleNameInSameAreaButAllowItInAnother() = testApp {
        val area = createArea()
        val otherArea = createArea()
        val role = createRole(area)

        httpClient.post(Areas.Area.Roles(Areas.Area(area.id, Areas()))) { setBody(RoleRequest(role.name)) }.apply {
            expectThat(status).isEqualTo(HttpStatusCode.Conflict)
            expectThat(contentType()?.withoutParameters()).isEqualTo(ContentType.Application.ProblemJson)
            expectThat(body<ProblemDetailsModel>().code).isEqualTo(ProblemCode.ROLLE_EXISTIERT_BEREITS)
        }

        httpClient.post(Areas.Area.Roles(Areas.Area(otherArea.id, Areas()))) { setBody(RoleRequest(role.name)) }
            .apply {
                expectThat(status).isEqualTo(HttpStatusCode.OK)
            }
    }

    @Test
    fun shouldRespondNotFoundForRoleOfOtherArea() = testApp {
        val area = createArea()
        val otherArea = createArea()
        val role = createRole(area)
        val rolesOfOtherArea = Areas.Area.Roles(Areas.Area(otherArea.id, Areas()))

        httpClient.put(Areas.Area.Roles.Role(role.id, rolesOfOtherArea)) { setBody(RoleRequest("Anders")) }.apply {
            expectThat(status).isEqualTo(HttpStatusCode.NotFound)
        }
        httpClient.post(Areas.Area.Roles(Areas.Area(Uuid.random(), Areas()))) { setBody(RoleRequest("Anders")) }.apply {
            expectThat(status).isEqualTo(HttpStatusCode.NotFound)
        }
    }

    private suspend fun ApplicationTestBuilder.createArea(): AreaModel =
        httpClient.post(Areas()) { setBody(AreaRequest("Bereich " + Uuid.random())) }.body()

    private suspend fun ApplicationTestBuilder.createRole(area: AreaModel): RoleModel =
        httpClient.post(Areas.Area.Roles(Areas.Area(area.id, Areas()))) {
            setBody(RoleRequest("Rolle " + Uuid.random()))
        }.body()
}
