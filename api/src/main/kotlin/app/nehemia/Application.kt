package app.nehemia

import app.nehemia.core.*
import app.nehemia.core.db.configureDatabase
import app.nehemia.notification.NotificationScheduler
import io.ktor.server.application.*
import io.ktor.server.netty.*
import org.koin.ktor.ext.inject

fun main(args: Array<String>) {
    EngineMain.main(args)
}

fun Application.module() {
    configureApiWithoutDatabase()
    configureDatabase()
    val notificationScheduler by inject<NotificationScheduler>()
    notificationScheduler.start()
}

fun Application.configureApiWithoutDatabase() {
    configureDependencyInjection()
    configureContentNegotiation()
    configureExceptionHandling()
    configureAuthentication()
    configureRouting()
    configureHealth()
    configureDocumentation()
}
