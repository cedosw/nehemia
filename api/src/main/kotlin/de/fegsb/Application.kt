package de.fegsb

import de.fegsb.core.*
import de.fegsb.core.db.configureDatabase
import de.fegsb.notification.NotificationScheduler
import io.ktor.server.application.*
import io.ktor.server.netty.*
import org.koin.ktor.ext.inject

fun main(args: Array<String>) {
    EngineMain.main(args)
}

fun Application.module() {
    configureApiWithoutDatabase()
    configureDatabase()
    val reminderScheduler by inject<NotificationScheduler>()
    reminderScheduler.start()
}

fun Application.configureApiWithoutDatabase() {
    configureDependencyInjection()
    configureContentNegotiation()
    configureExceptionHandling()
    configureAuthentication()
    configureRouting()
    configureDocumentation()
}
