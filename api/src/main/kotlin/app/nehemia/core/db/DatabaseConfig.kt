package app.nehemia.core.db

import io.ktor.server.config.*

data class DatabaseConfig(
    val databaseHost: String,
    val databasePort: String,
    val databaseName: String,
    val databaseUser: String,
    val databasePassword: String,
    val databaseUrl: String,
) {
    companion object {
        fun extractFromApplicationConfig(applicationConfig: ApplicationConfig): DatabaseConfig {
            val dbConfig = applicationConfig.config("db")

            val databaseHost = dbConfig.property("host").getString()
            val databasePort = dbConfig.property("port").getString()
            val databaseName = dbConfig.property("database").getString()

            return DatabaseConfig(
                databaseHost = databaseHost,
                databasePort = databasePort,
                databaseName = databaseName,
                databaseUser = dbConfig.property("username").getString(),
                databasePassword = dbConfig.property("password").getString(),
                databaseUrl = "jdbc:postgresql://$databaseHost:$databasePort/$databaseName",
            )
        }
    }
}
