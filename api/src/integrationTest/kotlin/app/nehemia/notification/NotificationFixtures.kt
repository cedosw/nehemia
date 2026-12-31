@file:OptIn(ExperimentalUuidApi::class)

package app.nehemia.notification

import app.nehemia.availability.AvailabilityRequestCreateRequest
import app.nehemia.availability.AvailabilityRequestModel
import app.nehemia.availability.AvailabilityRequests
import app.nehemia.availability.NotificationChannel
import app.nehemia.event.EventModel
import app.nehemia.event.EventRequest
import app.nehemia.event.EventTypeModel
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
import app.nehemia.user.BoundDeviceBindRequest
import app.nehemia.user.BoundDeviceBindingModel
import app.nehemia.user.BoundDevicePushRequest
import app.nehemia.user.MeDevices
import app.nehemia.user.PersonalLinkModel
import app.nehemia.user.PersonalLinkReplacement
import app.nehemia.user.PersonalLinks
import io.ktor.client.HttpClient
import io.ktor.client.call.*
import io.ktor.client.plugins.resources.*
import io.ktor.client.request.*
import io.ktor.http.*
import kotlinx.datetime.LocalDateTime
import kotlinx.datetime.TimeZone
import kotlinx.datetime.toLocalDateTime
import net.datafaker.Faker
import org.jetbrains.exposed.v1.core.ResultRow
import org.jetbrains.exposed.v1.core.eq
import org.jetbrains.exposed.v1.jdbc.selectAll
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import strikt.api.expectThat
import strikt.assertions.isEqualTo
import kotlin.time.Clock
import kotlin.time.Duration.Companion.days
import kotlin.time.Duration.Companion.hours
import kotlin.time.Duration.Companion.seconds
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

class NotificationFixtures(private val httpClient: HttpClient, private val faker: Faker) {
    class Setup(val ministry: MinistryModel, val role: RoleModel, val event: EventModel)

    private suspend fun defaultEventTypeId(): Uuid =
        httpClient.get(EventTypes()).body<List<EventTypeModel>>().single { it.isDefault }.id

    fun uniqueEmail(): String = "${Uuid.random()}@mail.test"

    fun notificationsOf(
        person: PersonModel,
        expectedCount: Int,
    ): List<Triple<NotificationKind, NotificationChannel, NotificationResult>> =
        awaitNotificationRows(person, expectedCount).map {
            Triple(it[NotificationTable.kind], it[NotificationTable.channel], it[NotificationTable.result])
        }

    fun awaitNotificationRows(person: PersonModel, expectedCount: Int): List<ResultRow> {
        val deadline = System.nanoTime() + BACKGROUND_SENDING_TIMEOUT.inWholeNanoseconds
        while (true) {
            val rows = transaction {
                NotificationTable.selectAll().where { NotificationTable.personId eq person.id }.toList()
            }
            if (rows.size >= expectedCount || System.nanoTime() > deadline) return rows
            Thread.sleep(POLL_INTERVAL_MILLIS)
        }
    }

    suspend fun createSetup(eventStartsInDays: Int = 1): Setup {
        val ministry = httpClient.post(Ministries()) {
            setBody(MinistryRequest("Bereich " + Uuid.random()))
        }.body<MinistryModel>()
        val role = httpClient.post(Ministries.Ministry.Roles(Ministries.Ministry(ministry.id, Ministries()))) {
            setBody(RoleRequest("Rolle " + Uuid.random(), false))
        }.body<RoleModel>()
        val start = Clock.System.now() + eventStartsInDays.days
        val event = httpClient.post(Events()) {
            setBody(
                EventRequest(
                    name = faker.app().name(),
                    typeId = defaultEventTypeId(),
                    startTime = start.toLocalDateTime(TimeZone.UTC),
                    endTime = (start + 2.hours).toLocalDateTime(TimeZone.UTC),
                ),
            )
        }.body<EventModel>()
        return Setup(ministry, role, event)
    }

    suspend fun createRequest(
        setup: Setup,
        deadline: LocalDateTime = LocalDateTime(2030, 1, 15, 18, 0),
    ): AvailabilityRequestModel = httpClient.post(AvailabilityRequests()) {
        setBody(
            AvailabilityRequestCreateRequest(
                setup.ministry.id,
                "Abfrage " + Uuid.random(),
                deadline,
                listOf(setup.event.id),
            ),
        )
    }.apply { expectThat(status).isEqualTo(HttpStatusCode.OK) }.body()

    suspend fun createPerson(role: RoleModel, email: String?): PersonModel {
        val person = httpClient.post(Persons()) {
            setBody(
                PersonRequest(
                    isMember = true,
                    gender = Gender.FEMALE,
                    firstName = faker.name().firstName(),
                    lastName = faker.name().lastName(),
                    emailAddresses = listOfNotNull(email),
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
        httpClient.put(Persons.Person.Roles(Persons.Person(person.id, Persons()))) {
            setBody(PersonRolesRequest(listOf(role.id)))
        }
        return person
    }

    suspend fun bindDeviceWithPush(
        person: PersonModel,
        expoPushToken: String,
        isPushAllowed: Boolean,
        clientWithToken: (String) -> HttpClient,
    ): BoundDeviceBindingModel {
        val linkToken = httpClient.post(PersonalLinkReplacement(person.id)).body<PersonalLinkModel>().url
            .substringAfterLast("/l/")
        val binding = clientWithToken(linkToken).post(MeDevices()) {
            setBody(BoundDeviceBindRequest("Gerät"))
        }.body<BoundDeviceBindingModel>()
        clientWithToken(binding.deviceToken).put(MeDevices.Current(MeDevices())) {
            setBody(BoundDevicePushRequest(expoPushToken, isPushAllowed))
        }
        return binding
    }

    suspend fun createLink(person: PersonModel): PersonalLinkModel = httpClient.post(PersonalLinks(person.id)).body()

    suspend fun createPersonWithLink(role: RoleModel): PersonModel =
        createPerson(role, uniqueEmail()).also { createLink(it) }

    private companion object {
        val BACKGROUND_SENDING_TIMEOUT = 10.seconds
        const val POLL_INTERVAL_MILLIS = 50L
    }
}
