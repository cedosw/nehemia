@file:OptIn(ExperimentalUuidApi::class)

package de.fegsb.core

import de.fegsb.area.AreaController
import de.fegsb.area.AreaRepository
import de.fegsb.area.RoleController
import de.fegsb.area.RoleRepository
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
import de.fegsb.user.PlanningPermissionRepository
import de.fegsb.user.UserAccountResolver
import de.fegsb.user.UserController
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

    singleOf(::UserController) { bind<Controller>() }
    singleOf(::UserRepository)
    singleOf(::PlanningPermissionRepository)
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
