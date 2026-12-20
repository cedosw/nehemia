@file:OptIn(ExperimentalUuidApi::class)

package de.fegsb.core

import de.fegsb.area.AreaController
import de.fegsb.area.AreaRepository
import de.fegsb.area.RoleController
import de.fegsb.area.RoleRepository
import de.fegsb.availability.AvailabilityPlanningRepository
import de.fegsb.availability.AvailabilityRequestController
import de.fegsb.availability.AvailabilityRequestEventRepository
import de.fegsb.availability.AvailabilityRequestRepository
import de.fegsb.availability.AvailabilityRequestStartedListener
import de.fegsb.availability.MyAvailabilityController
import de.fegsb.availability.MyAvailabilityRepository
import de.fegsb.core.db.DatabaseFactory
import de.fegsb.core.db.PostgresDatabaseFactory
import de.fegsb.event.EventAssignmentController
import de.fegsb.event.EventAssignmentRepository
import de.fegsb.event.EventController
import de.fegsb.event.EventRepository
import de.fegsb.person.PersonController
import de.fegsb.person.PersonRepository
import de.fegsb.person.PersonRoleController
import de.fegsb.person.PersonRoleRepository
import de.fegsb.song.SongController
import de.fegsb.song.SongRepository
import de.fegsb.user.MeController
import de.fegsb.user.PersonalLinkCipher
import de.fegsb.user.PersonalLinkController
import de.fegsb.user.PersonalLinkRepository
import de.fegsb.user.PlanningPermissionRepository
import de.fegsb.user.UserAccountResolver
import de.fegsb.user.UserController
import de.fegsb.user.UserLinkResolver
import de.fegsb.user.UserRepository
import io.ktor.server.application.*
import io.ktor.server.config.*
import org.koin.core.module.dsl.bind
import org.koin.core.module.dsl.singleOf
import org.koin.dsl.module
import org.koin.ktor.plugin.Koin
import org.koin.logger.slf4jLogger
import kotlin.uuid.ExperimentalUuidApi

val appModule = module {
    // Database factory
    singleOf(::PostgresDatabaseFactory) { bind<DatabaseFactory>() }

    singleOf(::PersonRepository)
    singleOf(::PersonController) { bind<Controller>() }
    singleOf(::PersonRoleRepository)
    singleOf(::PersonRoleController) { bind<Controller>() }

    singleOf(::SongController) { bind<Controller>() }
    singleOf(::SongRepository)

    singleOf(::EventController) { bind<Controller>() }
    singleOf(::EventRepository)

    singleOf(::EventAssignmentController) { bind<Controller>() }
    singleOf(::EventAssignmentRepository)

    singleOf(::AreaController) { bind<Controller>() }
    singleOf(::AreaRepository)

    singleOf(::RoleController) { bind<Controller>() }
    singleOf(::RoleRepository)

    singleOf(::AvailabilityRequestController) { bind<Controller>() }
    singleOf(::AvailabilityRequestEventRepository)
    singleOf(::AvailabilityRequestRepository)
    singleOf(::AvailabilityPlanningRepository)
    singleOf(::MyAvailabilityController) { bind<Controller>() }
    singleOf(::MyAvailabilityRepository)
    single<AvailabilityRequestStartedListener> { AvailabilityRequestStartedListener { } }

    singleOf(::UserController) { bind<Controller>() }
    singleOf(::UserRepository)
    singleOf(::PlanningPermissionRepository)
    single { PersonalLinkCipher(get<ApplicationConfig>().propertyOrNull("link.key")?.getString()) }
    single {
        PersonalLinkRepository(
            personRepository = get(),
            userRepository = get(),
            cipher = get(),
            webUrl = get<ApplicationConfig>().property("web.url").getString(),
        )
    }
    singleOf(::PersonalLinkController) { bind<Controller>() }
    singleOf(::MeController) { bind<Controller>() }
    singleOf(::UserLinkResolver) { bind<LinkResolver>() }
    single<AccountResolver> {
        UserAccountResolver(
            userRepository = get(),
            planningPermissionRepository = get(),
            adminEmail = get<ApplicationConfig>().propertyOrNull("auth.adminEmail")?.getString(),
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
