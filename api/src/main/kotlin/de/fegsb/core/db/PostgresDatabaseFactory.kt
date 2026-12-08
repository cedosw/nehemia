package de.fegsb.core.db

import io.ktor.server.config.*
import org.flywaydb.core.Flyway
import org.jetbrains.exposed.v1.jdbc.Database
import org.koin.core.component.KoinComponent
import org.koin.core.component.inject

class PostgresDatabaseFactory :
    DatabaseFactory,
    KoinComponent {
    private val applicationConfig: ApplicationConfig by inject()

    private val databaseConfig: DatabaseConfig = DatabaseConfig.extractFromApplicationConfig(applicationConfig)

    override fun connect() {
        Database.connect(
            url = databaseConfig.databaseUrl,
            driver = "org.postgresql.Driver",
            user = databaseConfig.databaseUser,
            password = databaseConfig.databasePassword,
        )
    }

    override fun migrate() {
        val flyway = Flyway
            .configure()
            .dataSource(databaseConfig.databaseUrl, databaseConfig.databaseUser, databaseConfig.databasePassword)
            .load()

        flyway.migrate()
    }

    override fun close() {
        // NOP
    }
}
