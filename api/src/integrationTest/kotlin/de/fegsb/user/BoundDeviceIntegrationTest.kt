@file:OptIn(ExperimentalUuidApi::class)

package de.fegsb.user

import de.fegsb.availability.MyAvailabilityRequests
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
import org.jetbrains.exposed.v1.core.eq
import org.jetbrains.exposed.v1.jdbc.insert
import org.jetbrains.exposed.v1.jdbc.insertAndGetId
import org.jetbrains.exposed.v1.jdbc.selectAll
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import org.junit.Test
import strikt.api.expectThat
import strikt.assertions.contains
import strikt.assertions.containsExactly
import strikt.assertions.doesNotContain
import strikt.assertions.isEmpty
import strikt.assertions.isEqualTo
import strikt.assertions.isFalse
import strikt.assertions.isNotEqualTo
import strikt.assertions.isTrue
import strikt.assertions.startsWith
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

class BoundDeviceIntegrationTest : BaseTest() {

    @Test
    fun shouldBindDeviceWithLinkAndAcceptDeviceTokenOnMeEndpoints() = testApp {
        val person = createPerson()
        val linkClient = httpClientWithToken(tokenOfNewLink(person))

        val response = linkClient.post(MeDevices()) { setBody(BoundDeviceBindRequest("Pixel 8")) }

        expectThat(response.status).isEqualTo(HttpStatusCode.OK)
        val binding = response.body<BoundDeviceBindingModel>()
        expectThat(binding.deviceToken).startsWith("device.")
        httpClientWithToken(binding.deviceToken).get(MyAvailabilityRequests()).apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
        }
        httpClientWithToken(binding.deviceToken).get(Me()).apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
            expectThat(body<MeModel>()).isEqualTo(MeModel(person.firstName, person.lastName))
        }
    }

    @Test
    fun shouldStoreOnlyHashOfDeviceToken() = testApp {
        val person = createPerson()
        val binding = bindDevice(person)

        val hashes = transaction { BoundDeviceTable.selectAll().map { it[BoundDeviceTable.tokenHash] } }

        expectThat(hashes).contains(DeviceToken.hash(binding.deviceToken))
        expectThat(hashes).doesNotContain(binding.deviceToken)
    }

    @Test
    fun shouldBindManyDevicesWithOneLink() = testApp {
        val person = createPerson()
        val linkClient = httpClientWithToken(tokenOfNewLink(person))

        val first = linkClient.post(MeDevices()) {
            setBody(BoundDeviceBindRequest("A"))
        }.body<BoundDeviceBindingModel>()
        val second = linkClient.post(MeDevices()) {
            setBody(BoundDeviceBindRequest("B"))
        }.body<BoundDeviceBindingModel>()

        expectThat(first.deviceToken).isNotEqualTo(second.deviceToken)
        expectThat(httpClient.get(PersonDevices(person.id)).body<List<BoundDeviceModel>>().map { it.name })
            .containsExactly("A", "B")
    }

    @Test
    fun shouldKeepDeviceValidWhenLinkIsReplacedWithoutSigningOut() = testApp {
        val person = createPerson()
        val binding = bindDevice(person)

        httpClient.post(PersonalLinkReplacement(person.id)).apply { expectThat(status).isEqualTo(HttpStatusCode.OK) }

        httpClientWithToken(binding.deviceToken).get(Me()).apply { expectThat(status).isEqualTo(HttpStatusCode.OK) }
    }

    @Test
    fun shouldRejectDeviceWhenLinkIsReplacedWithSigningOut() = testApp {
        val person = createPerson()
        val binding = bindDevice(person)
        val otherPersonBinding = bindDevice(createPerson())

        httpClient.post(PersonalLinkReplacement(person.id, signOutDevices = true))

        httpClientWithToken(binding.deviceToken).get(Me()).expectInvalidDevice()
        httpClientWithToken(otherPersonBinding.deviceToken).get(Me()).apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
        }
    }

    @Test
    fun shouldSignOutOnlyCurrentDevice() = testApp {
        val person = createPerson()
        val link = tokenOfNewLink(person)
        val first = bindDeviceWith(link)
        val second = bindDeviceWith(link)

        val response = httpClientWithToken(first.deviceToken).delete(MeDevices.Current(MeDevices()))

        expectThat(response.status).isEqualTo(HttpStatusCode.OK)
        expectThat(response.body<BoundDeviceRevocationModel>().isRevoked).isTrue()
        httpClientWithToken(first.deviceToken).get(Me()).expectInvalidDevice()
        httpClientWithToken(second.deviceToken).get(Me()).apply { expectThat(status).isEqualTo(HttpStatusCode.OK) }
        httpClientWithToken(link).get(Me()).apply { expectThat(status).isEqualTo(HttpStatusCode.OK) }
    }

    @Test
    fun shouldReportPushAndUpdateLastSeen() = testApp {
        val person = createPerson()
        val binding = bindDevice(person)
        val deviceClient = httpClientWithToken(binding.deviceToken)
        val boundDevice = httpClient.get(PersonDevices(person.id)).body<List<BoundDeviceModel>>().single()
        expectThat(boundDevice.isPushAllowed).isFalse()

        val response = deviceClient.put(MeDevices.Current(MeDevices())) {
            setBody(BoundDevicePushRequest("ExponentPushToken[abc]", true))
        }

        expectThat(response.status).isEqualTo(HttpStatusCode.OK)
        val updated = response.body<BoundDeviceModel>()
        expectThat(updated.id).isEqualTo(binding.deviceId)
        expectThat(updated.isPushAllowed).isTrue()
        expectThat(
            transaction {
                BoundDeviceTable.selectAll().where { BoundDeviceTable.id eq binding.deviceId }.single()
                    .get(BoundDeviceTable.expoPushToken)
            },
        ).isEqualTo("ExponentPushToken[abc]")
        expectThat(updated.lastSeenAt >= boundDevice.lastSeenAt).isTrue()
    }

    @Test
    fun shouldRejectLinkOnCurrentDeviceEndpointsAndDeviceOnBinding() = testApp {
        val person = createPerson()
        val link = tokenOfNewLink(person)
        val binding = bindDeviceWith(link)

        httpClientWithToken(link).put(MeDevices.Current(MeDevices())) {
            setBody(BoundDevicePushRequest(null, false))
        }.expectInvalidDevice()
        httpClientWithToken(link).delete(MeDevices.Current(MeDevices())).expectInvalidDevice()
        httpClientWithToken(binding.deviceToken).post(MeDevices()) {
            setBody(BoundDeviceBindRequest("Zweites Gerät"))
        }.apply {
            expectThat(status).isEqualTo(HttpStatusCode.Unauthorized)
            expectThat(body<ProblemDetailsModel>().code).isEqualTo(ProblemCode.LINK_UNGUELTIG)
        }
    }

    @Test
    fun shouldRejectInvalidDeviceNameAndPushToken() = testApp {
        val person = createPerson()
        val link = tokenOfNewLink(person)
        val linkClient = httpClientWithToken(link)
        val binding = bindDeviceWith(link)

        listOf("", "x".repeat(101)).forEach { name ->
            expectThat(linkClient.post(MeDevices()) { setBody(BoundDeviceBindRequest(name)) }.status)
                .isEqualTo(HttpStatusCode.BadRequest)
        }
        httpClientWithToken(binding.deviceToken).put(MeDevices.Current(MeDevices())) {
            setBody(BoundDevicePushRequest("x".repeat(256), true))
        }.apply { expectThat(status).isEqualTo(HttpStatusCode.BadRequest) }
    }

    @Test
    fun shouldRespondUnauthorizedForUnknownDeviceToken() = testApp {
        httpClientWithToken("device.${Uuid.random()}").get(Me()).expectInvalidDevice()
    }

    @Test
    fun shouldRespondForbiddenForLockedUserOnDevice() = testApp {
        val person = createPerson()
        val binding = bindDevice(person)
        val user = httpClient.get(Users()).body<List<UserModel>>().single { it.personId == person.id }
        httpClient.put(Users.User(user.id, Users())) {
            setBody(UserRequest(person.id, user.email, UserStatus.LOCKED))
        }

        httpClientWithToken(binding.deviceToken).get(Me()).apply {
            expectThat(status).isEqualTo(HttpStatusCode.Forbidden)
            expectThat(body<ProblemDetailsModel>().code).isEqualTo(ProblemCode.NUTZER_GESPERRT)
        }
    }

    @Test
    fun shouldListDevicesForPlannerAndRevokeOne() = testApp {
        val ministry = createMinistry()
        val person = createPersonWithRoleIn(ministry)
        val link = tokenOfNewLink(person)
        val first = bindDeviceWith(link)
        val second = bindDeviceWith(link)
        httpClientWithToken(second.deviceToken).put(MeDevices.Current(MeDevices())) {
            setBody(BoundDevicePushRequest("ExponentPushToken[xyz]", true))
        }
        val planner = httpClientWithToken(createPlannerToken(listOf(ministry)))

        val devices = planner.get(PersonDevices(person.id)).body<List<BoundDeviceModel>>()
        expectThat(devices.map { it.id }).containsExactly(first.deviceId, second.deviceId)
        expectThat(devices.map { it.isPushAllowed }).containsExactly(false, true)

        val revoked = planner.delete(PersonDevices.Device(PersonDevices(person.id), first.deviceId))
        expectThat(revoked.status).isEqualTo(HttpStatusCode.OK)
        expectThat(revoked.body<BoundDeviceRevocationModel>().isRevoked).isTrue()
        httpClientWithToken(first.deviceToken).get(Me()).expectInvalidDevice()
        httpClientWithToken(second.deviceToken).get(Me()).apply { expectThat(status).isEqualTo(HttpStatusCode.OK) }
        expectThat(planner.get(PersonDevices(person.id)).body<List<BoundDeviceModel>>().map { it.id })
            .containsExactly(second.deviceId)
    }

    @Test
    fun shouldNotRevokeDeviceOfOtherPerson() = testApp {
        val person = createPerson()
        val otherBinding = bindDevice(createPerson())

        val response = httpClient.delete(PersonDevices.Device(PersonDevices(person.id), otherBinding.deviceId))

        expectThat(response.body<BoundDeviceRevocationModel>().isRevoked).isFalse()
        httpClientWithToken(otherBinding.deviceToken).get(Me()).apply {
            expectThat(status).isEqualTo(HttpStatusCode.OK)
        }
    }

    @Test
    fun shouldRespondNotFoundForUnknownPersonOnDeviceEndpoints() = testApp {
        val unknown = PersonDevices(Uuid.random())

        expectThat(httpClient.get(unknown).status).isEqualTo(HttpStatusCode.NotFound)
        expectThat(httpClient.delete(PersonDevices.Device(unknown, Uuid.random())).status)
            .isEqualTo(HttpStatusCode.NotFound)
    }

    @Test
    fun shouldRespondForbiddenForPlannerOfOtherMinistryOnDeviceEndpoints() = testApp {
        val person = createPersonWithRoleIn(createMinistry())
        val binding = bindDevice(person)
        val planner = httpClientWithToken(createPlannerToken(listOf(createMinistry())))

        listOf(
            planner.get(PersonDevices(person.id)),
            planner.delete(PersonDevices.Device(PersonDevices(person.id), binding.deviceId)),
        ).forEach {
            expectThat(it.status).isEqualTo(HttpStatusCode.Forbidden)
            expectThat(it.body<ProblemDetailsModel>().code).isEqualTo(ProblemCode.KEINE_BERECHTIGUNG)
        }
        expectThat(planner.post(PersonalLinkReplacement(person.id, signOutDevices = true)).status)
            .isEqualTo(HttpStatusCode.Forbidden)
        httpClientWithToken(binding.deviceToken).get(Me()).apply { expectThat(status).isEqualTo(HttpStatusCode.OK) }
    }

    @Test
    fun shouldRespondForbiddenForDeviceTokenOnPlannerEndpointEvenIfUserHasPermissions() = testApp {
        httpClient.get(Persons())
        val adminUser = httpClient.get(Users()).body<List<UserModel>>()
            .single { it.keycloakId == TestTokens.adminAccountId }
        val binding = bindDevice(adminUser.personId)

        httpClientWithToken(binding.deviceToken).get(Persons()).apply {
            expectThat(status).isEqualTo(HttpStatusCode.Forbidden)
            expectThat(body<ProblemDetailsModel>().code).isEqualTo(ProblemCode.KEINE_BERECHTIGUNG)
        }
        httpClientWithToken(binding.deviceToken).get(PersonDevices(adminUser.personId)).apply {
            expectThat(status).isEqualTo(HttpStatusCode.Forbidden)
        }
    }

    @Test
    fun shouldListNoDevicesForPersonWithoutUser() = testApp {
        val person = createPerson()

        expectThat(httpClient.get(PersonDevices(person.id)).body<List<BoundDeviceModel>>()).isEmpty()
    }

    private suspend fun HttpResponse.expectInvalidDevice() {
        expectThat(status).isEqualTo(HttpStatusCode.Unauthorized)
        expectThat(body<ProblemDetailsModel>().code).isEqualTo(ProblemCode.GERAET_UNGUELTIG)
    }

    private suspend fun ApplicationTestBuilder.tokenOfNewLink(person: PersonModel): String =
        httpClient.post(PersonalLinkReplacement(person.id)).body<PersonalLinkModel>().url.substringAfterLast("/l/")

    private suspend fun ApplicationTestBuilder.bindDevice(person: PersonModel): BoundDeviceBindingModel =
        bindDeviceWith(tokenOfNewLink(person))

    private suspend fun ApplicationTestBuilder.bindDevice(personId: Uuid): BoundDeviceBindingModel =
        bindDevice(httpClient.get(Persons.Person(personId, Persons())).body<PersonModel>())

    private suspend fun ApplicationTestBuilder.bindDeviceWith(linkToken: String): BoundDeviceBindingModel =
        httpClientWithToken(linkToken).post(MeDevices()) { setBody(BoundDeviceBindRequest("Gerät")) }.body()

    private suspend fun ApplicationTestBuilder.createMinistry(): MinistryModel =
        httpClient.post(Ministries()) { setBody(MinistryRequest("Bereich " + Uuid.random())) }.body()

    private suspend fun ApplicationTestBuilder.createPersonWithRoleIn(ministry: MinistryModel): PersonModel {
        val person = createPerson()
        val role = httpClient.post(Ministries.Ministry.Roles(Ministries.Ministry(ministry.id, Ministries()))) {
            setBody(RoleRequest("Rolle " + Uuid.random()))
        }.body<RoleModel>()
        httpClient.put(Persons.Person.Roles(Persons.Person(person.id, Persons()))) {
            setBody(PersonRolesRequest(listOf(role.id)))
        }
        return person
    }

    private suspend fun ApplicationTestBuilder.createPlannerToken(plannableMinistries: List<MinistryModel>): String {
        val person = createPerson()
        val accountId = Uuid.random()
        val email = faker.internet().emailAddress()
        transaction {
            val userId = UserTable.insertAndGetId {
                it[keycloakId] = accountId
                it[personId] = EntityID(person.id, de.fegsb.person.PersonTable)
                it[this.email] = email
                it[status] = UserStatus.ACTIVE
            }
            plannableMinistries.forEach { ministry ->
                PlanningPermissionTable.insert {
                    it[this.userId] = userId
                    it[ministryId] = EntityID(ministry.id, de.fegsb.ministry.MinistryTable)
                }
            }
        }
        return TestTokens.tokenFor(accountId, email)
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
