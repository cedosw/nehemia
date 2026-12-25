@file:OptIn(ExperimentalUuidApi::class)

package de.fegsb.core

import de.fegsb.availability.AvailabilityPlanningRepository
import de.fegsb.availability.AvailabilityRequestController
import de.fegsb.availability.AvailabilityRequestEventRepository
import de.fegsb.availability.AvailabilityRequestRepository
import de.fegsb.availability.AvailabilityRequestStartedListener
import de.fegsb.availability.MyAvailabilityController
import de.fegsb.availability.MyAvailabilityRepository
import de.fegsb.availability.ReachabilityRepository
import de.fegsb.core.db.DatabaseFactory
import de.fegsb.core.db.PostgresDatabaseFactory
import de.fegsb.event.EventAssignmentController
import de.fegsb.event.EventAssignmentRepository
import de.fegsb.event.EventController
import de.fegsb.event.EventRepository
import de.fegsb.ministry.MinistryController
import de.fegsb.ministry.MinistryRepository
import de.fegsb.ministry.RoleController
import de.fegsb.ministry.RoleRepository
import de.fegsb.notification.ExpoPushSender
import de.fegsb.notification.ExpoPushSettings
import de.fegsb.notification.MailSender
import de.fegsb.notification.NotificationController
import de.fegsb.notification.NotificationDispatcher
import de.fegsb.notification.NotificationRepository
import de.fegsb.notification.NotificationScheduler
import de.fegsb.notification.NotificationService
import de.fegsb.notification.PushDeliveryRecorder
import de.fegsb.notification.PushReceiptService
import de.fegsb.notification.PushSender
import de.fegsb.notification.PushTicketRepository
import de.fegsb.notification.SmtpMailSender
import de.fegsb.notification.SmtpSettings
import de.fegsb.person.AddressRepository
import de.fegsb.person.PersonController
import de.fegsb.person.PersonPauseController
import de.fegsb.person.PersonPauseRepository
import de.fegsb.person.PersonRepository
import de.fegsb.person.PersonRoleController
import de.fegsb.person.PersonRoleRepository
import de.fegsb.song.SongController
import de.fegsb.song.SongRepository
import de.fegsb.user.AccountAccessController
import de.fegsb.user.AccountAccessLock
import de.fegsb.user.AccountAccessRepository
import de.fegsb.user.AccountAccessService
import de.fegsb.user.AdministrationPermissionRepository
import de.fegsb.user.BoundDevicePushRepository
import de.fegsb.user.BoundDeviceRepository
import de.fegsb.user.CurrentUserController
import de.fegsb.user.KeycloakClient
import de.fegsb.user.KeycloakSettings
import de.fegsb.user.MeController
import de.fegsb.user.MeDeviceController
import de.fegsb.user.PersonDeviceController
import de.fegsb.user.PersonPermissionController
import de.fegsb.user.PersonPermissionRepository
import de.fegsb.user.PersonalLinkCipher
import de.fegsb.user.PersonalLinkController
import de.fegsb.user.PersonalLinkRepository
import de.fegsb.user.PlanningPermissionRepository
import de.fegsb.user.SetupAdmin
import de.fegsb.user.UserAccountResolver
import de.fegsb.user.UserController
import de.fegsb.user.UserLinkResolver
import de.fegsb.user.UserRepository
import io.ktor.server.application.*
import io.ktor.server.config.*
import kotlinx.coroutines.cancel
import org.koin.core.module.dsl.bind
import org.koin.core.module.dsl.singleOf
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
    single { PersonalLinkCipher(get<ApplicationConfig>().propertyOrNull("link.key")?.getString()) }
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
    singleOf(::CurrentUserController) { bind<Controller>() }
    singleOf(::MeController) { bind<Controller>() }
    singleOf(::BoundDeviceRepository)
    singleOf(::BoundDevicePushRepository)
    singleOf(::ReachabilityRepository)
    singleOf(::MeDeviceController) { bind<Controller>() }
    singleOf(::PersonDeviceController) { bind<Controller>() }
    singleOf(::UserLinkResolver) { bind<LinkResolver>() }
    single<AccountResolver> {
        UserAccountResolver(
            userRepository = get(),
            planningPermissionRepository = get(),
            administrationPermissionRepository = get(),
            setupAdmin = get(),
        )
    }
}

fun Application.configureDependencyInjection() {
    val configModule = module {
        single {
            environment.config.config("fegsb")
        }
    }

    install(Koin) {
        slf4jLogger()
        modules(listOf(appModule, configModule))
    }
}
