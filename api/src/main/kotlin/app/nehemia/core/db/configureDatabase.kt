package app.nehemia.core.db

import io.ktor.server.application.*
import org.koin.ktor.ext.inject

fun Application.configureDatabase() {
    val databaseFactory by inject<DatabaseFactory>()

    // Connect to database
    databaseFactory.migrate()
    databaseFactory.connect()
}
