@file:OptIn(ExperimentalKtorApi::class)

package de.fegsb.core

import de.fegsb.core.db.DatabaseFactory
import io.ktor.http.*
import io.ktor.server.application.*
import io.ktor.server.response.*
import io.ktor.server.routing.*
import io.ktor.server.routing.openapi.*
import io.ktor.utils.io.*
import org.koin.ktor.ext.inject

fun Application.configureHealth() {
    val databaseFactory by inject<DatabaseFactory>()
    val version = environment.config.property("fegsb.version").getString()

    routing {
        get("/health") {
            val status = if (databaseFactory.isReady()) HttpStatusCode.OK else HttpStatusCode.ServiceUnavailable
            call.respond(status, HealthModel(version))
        }.hide()
    }
}
