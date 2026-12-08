package de.fegsb

import de.fegsb.core.*
import de.fegsb.core.db.configureDatabase
import io.ktor.server.application.*
import io.ktor.server.netty.*

fun main(args: Array<String>) {
    EngineMain.main(args)
}

fun Application.module() {
    configureDependencyInjection()
    configureContentNegotiation()
//    configureExceptionHandling()
//    configureAuthentication()
    configureDatabase()
    configureRouting()
    configureOtherPlugins()
    configureDocumentation()
}
