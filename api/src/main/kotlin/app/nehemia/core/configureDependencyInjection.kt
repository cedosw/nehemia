@file:OptIn(ExperimentalUuidApi::class)

package app.nehemia.core

import app.nehemia.availability.AvailabilityPlanningRepository
import app.nehemia.availability.AvailabilityRequestController
import app.nehemia.availability.AvailabilityRequestEventRepository
import app.nehemia.availability.AvailabilityRequestRepository
import app.nehemia.availability.AvailabilityRequestStartedListener
import app.nehemia.availability.MyAvailabilityController
import app.nehemia.availability.MyAvailabilityRepository
import app.nehemia.availability.ReachabilityRepository
import app.nehemia.calendar.CalendarAudience
import app.nehemia.calendar.CalendarFeedController
import app.nehemia.calendar.CalendarFeedService
import app.nehemia.calendar.CalendarSubscriptionController
import app.nehemia.calendar.CalendarSubscriptionRepository
import app.nehemia.core.db.DatabaseFactory
import app.nehemia.core.db.PostgresDatabaseFactory
import app.nehemia.event.EventAssignmentController
import app.nehemia.event.EventAssignmentRepository
import app.nehemia.event.EventController
import app.nehemia.event.EventRepository
import app.nehemia.event.EventTypeController
import app.nehemia.event.EventTypeRepository
import app.nehemia.ministry.MinistryController
import app.nehemia.ministry.MinistryRepository
import app.nehemia.ministry.RoleController
import app.nehemia.ministry.RoleRepository
import app.nehemia.notification.ExpoPushSender
import app.nehemia.notification.ExpoPushSettings
import app.nehemia.notification.MailSender
import app.nehemia.notification.NotificationController
import app.nehemia.notification.NotificationDispatcher
import app.nehemia.notification.NotificationRepository
import app.nehemia.notification.NotificationScheduler
import app.nehemia.notification.NotificationService
import app.nehemia.notification.PushDeliveryRecorder
import app.nehemia.notification.PushReceiptService
import app.nehemia.notification.PushSender
import app.nehemia.notification.PushTicketRepository
import app.nehemia.notification.SmtpMailSender
import app.nehemia.notification.SmtpSettings
import app.nehemia.person.AddressRepository
import app.nehemia.person.PersonController
import app.nehemia.person.PersonPauseController
import app.nehemia.person.PersonPauseRepository
import app.nehemia.person.PersonRepository
import app.nehemia.person.PersonRoleController
import app.nehemia.person.PersonRoleRepository
import app.nehemia.song.SongController
import app.nehemia.song.SongRepository
import app.nehemia.user.AccountAccessController
import app.nehemia.user.AccountAccessLock
import app.nehemia.user.AccountAccessRepository
import app.nehemia.user.AccountAccessService
import app.nehemia.user.AdministrationPermissionRepository
import app.nehemia.user.BoundDevicePushRepository
import app.nehemia.user.BoundDeviceRepository
import app.nehemia.user.CurrentUserController
import app.nehemia.user.EffectivePermissions
import app.nehemia.user.KeycloakClient
import app.nehemia.user.KeycloakSettings
import app.nehemia.user.MeController
import app.nehemia.user.MeDeviceController
import app.nehemia.user.PersonDeviceController
import app.nehemia.user.PersonPermissionController
import app.nehemia.user.PersonPermissionRepository
import app.nehemia.user.PersonalLinkController
import app.nehemia.user.PersonalLinkRepository
import app.nehemia.user.PlanningPermissionRepository
import app.nehemia.user.SetupAdmin
import app.nehemia.user.UserAccountResolver
import app.nehemia.user.UserArchivedListener
import app.nehemia.user.UserController
import app.nehemia.user.UserLinkResolver
import app.nehemia.user.UserRepository
import io.ktor.server.application.*
import io.ktor.server.config.*
import kotlinx.coroutines.cancel
import org.koin.core.module.dsl.bind
import org.koin.core.module.dsl.singleOf
import org.koin.dsl.bind
import org.koin.dsl.module
import org.koin.dsl.onClose
import org.koin.ktor.plugin.Koin
import org.koin.logger.slf4jLogger
import java.time.Duration
import kotlin.uuid.ExperimentalUuidApi

val appModule = module {
    // Database factory
    singleOf(::PostgresDatabaseFactory) { bind<DatabaseFactory>() }

    singleOf(::PersonRepository)
    singleOf(::AddressRepository)
    singleOf(::PersonPauseRepository)
    singleOf(::PersonController) { bind<Controller>() }
    singleOf(::PersonRoleRepository)
    singleOf(::PersonPauseController) { bind<Controller>() }
    singleOf(::PersonRoleController) { bind<Controller>() }

    singleOf(::SongController) { bind<Controller>() }
    singleOf(::SongRepository)

    singleOf(::EventController) { bind<Controller>() }
    singleOf(::EventRepository)

    singleOf(::EventTypeController) { bind<Controller>() }
    singleOf(::EventTypeRepository)

    singleOf(::EventAssignmentController) { bind<Controller>() }
    singleOf(::EventAssignmentRepository)

    singleOf(::MinistryController) { bind<Controller>() }
    singleOf(::MinistryRepository)

    singleOf(::RoleController) { bind<Controller>() }
    singleOf(::RoleRepository)

    singleOf(::AvailabilityRequestController) { bind<Controller>() }
    singleOf(::AvailabilityRequestEventRepository)
    singleOf(::AvailabilityRequestRepository)
    singleOf(::AvailabilityPlanningRepository)
    singleOf(::MyAvailabilityController) { bind<Controller>() }
    singleOf(::MyAvailabilityRepository)

    single<MailSender> {
        val smtp = get<ApplicationConfig>().config("smtp")
        SmtpMailSender(
            SmtpSettings(
                host = smtp.property("host").getString(),
                port = smtp.property("port").getString().toInt(),
                user = smtp.propertyOrNull("user")?.getString(),
                password = smtp.propertyOrNull("password")?.getString(),
                from = smtp.property("from").getString(),
            ),
        )
    }
    single<PushSender> {
        val expo = get<ApplicationConfig>().config("expo")
        ExpoPushSender(
            ExpoPushSettings(
                baseUrl = expo.property("baseUrl").getString(),
                accessToken = expo.propertyOrNull("accessToken")?.getString()?.takeIf { token -> token.isNotBlank() },
            ),
        )
    }
    single { createBackgroundScope() } onClose { it?.cancel() }
    singleOf(::NotificationRepository)
    singleOf(::NotificationDispatcher)
    singleOf(::NotificationService) { bind<AvailabilityRequestStartedListener>() }
    singleOf(::NotificationScheduler)
    singleOf(::PushTicketRepository)
    singleOf(::PushReceiptService)
    singleOf(::PushDeliveryRecorder)
    singleOf(::NotificationController) { bind<Controller>() }

    singleOf(::UserController) { bind<Controller>() }
    singleOf(::UserRepository)
    singleOf(::PlanningPermissionRepository)
    singleOf(::AdministrationPermissionRepository)
    singleOf(::PersonPermissionRepository)
    singleOf(::PersonPermissionController) { bind<Controller>() }
    single {
        val keycloak = get<ApplicationConfig>().config("keycloakAdmin")
        KeycloakClient(
            KeycloakSettings(
                url = keycloak.property("url").getString(),
                realm = get<ApplicationConfig>().property(
                    "auth.issuer",
                ).getString().trimEnd('/').substringAfterLast('/'),
                clientId = keycloak.property("clientId").getString(),
                clientSecret = keycloak.property("clientSecret").getString(),
                timeout = Duration.ofMillis(keycloak.property("timeoutMillis").getString().toLong()),
            ),
        )
    }
    singleOf(::AccountAccessRepository)
    single { AccountAccessLock(keycloakClient = get()) }
    singleOf(::AccountAccessService)
    singleOf(::AccountAccessController) { bind<Controller>() }
    single { SetupAdmin(get<ApplicationConfig>().propertyOrNull("auth.adminEmail")?.getString()) }
    single { SecretLinkCipher(get<ApplicationConfig>().propertyOrNull("link.key")?.getString()) }
    single {
        PersonalLinkRepository(
            personRepository = get(),
            userRepository = get(),
            boundDeviceRepository = get(),
            cipher = get(),
            webUrl = get<ApplicationConfig>().property("web.url").getString(),
        )
    }
    singleOf(::PersonalLinkController) { bind<Controller>() }
    single {
        CalendarSubscriptionRepository(
            cipher = get(),
            webUrl = get<ApplicationConfig>().property("web.url").getString(),
        )
    } bind UserArchivedListener::class
    singleOf(::CalendarAudience)
    single {
        val congregationName = get<ApplicationConfig>().propertyOrNull("congregation.name")?.getString()
        CalendarFeedService(
            subscriptionRepository = get(),
            audience = get(),
            eventRepository = get(),
            calendarName = congregationName?.takeIf { name -> name.isNotBlank() } ?: "Nehemia",
        )
    }
    singleOf(::CalendarSubscriptionController) { bind<Controller>() }
    singleOf(::CalendarFeedController) { bind<Controller>() }
    singleOf(::CurrentUserController) { bind<Controller>() }
    singleOf(::MeController) { bind<Controller>() }
    singleOf(::BoundDeviceRepository)
    singleOf(::BoundDevicePushRepository)
    singleOf(::ReachabilityRepository)
    singleOf(::MeDeviceController) { bind<Controller>() }
    singleOf(::PersonDeviceController) { bind<Controller>() }
    singleOf(::UserLinkResolver) { bind<LinkResolver>() }
    singleOf(::EffectivePermissions)
    single<AccountResolver> {
        UserAccountResolver(
            userRepository = get(),
            effectivePermissions = get(),
            setupAdmin = get(),
        )
    }
}

fun Application.configureDependencyInjection() {
    val configModule = module {
        single {
            environment.config.config("nehemia")
        }
    }

    install(Koin) {
        slf4jLogger()
        modules(listOf(appModule, configModule))
    }
}
