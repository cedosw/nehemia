package de.fegsb.core.db

import io.ktor.server.config.*
import org.flywaydb.core.Flyway
import org.jetbrains.exposed.v1.jdbc.Database
import org.koin.core.component.KoinComponent
import org.koin.core.component.inject
import org.slf4j.LoggerFactory
import java.sql.DriverManager
import java.sql.SQLException
import java.util.Properties

private const val PING_TIMEOUT_SECONDS = 2

class PostgresDatabaseFactory :
    DatabaseFactory,
    KoinComponent {
    private val applicationConfig: ApplicationConfig by inject()

    private val databaseConfig: DatabaseConfig = DatabaseConfig.extractFromApplicationConfig(applicationConfig)

    private val logger = LoggerFactory.getLogger(PostgresDatabaseFactory::class.java)

    @Volatile
    private var isMigrated = false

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
        isMigrated = true
    }

    override fun isReady(): Boolean = isMigrated && answers()

    // Eigene Verbindung mit kurzen Zeitlimits: Eine hängende Datenbank soll die Zustandsprüfung nicht blockieren.
    private fun answers(): Boolean {
        val properties = Properties().apply {
            setProperty("user", databaseConfig.databaseUser)
            setProperty("password", databaseConfig.databasePassword)
            setProperty("connectTimeout", "$PING_TIMEOUT_SECONDS")
            setProperty("socketTimeout", "$PING_TIMEOUT_SECONDS")
        }
        return try {
            DriverManager.getConnection(databaseConfig.databaseUrl, properties).use {
                it.isValid(PING_TIMEOUT_SECONDS)
            }
        } catch (exception: SQLException) {
            logger.warn("Die Datenbank antwortet nicht.", exception)
            false
        }
    }

    override fun close() {
        // NOP
    }
}
