package de.fegsb.core

import io.ktor.server.application.*
import io.ktor.server.config.*
import org.koin.ktor.ext.inject

fun Application.configureDocumentation() {
    val applicationConfig: ApplicationConfig by inject()

//    install(OpenApi) {
//        info {
//            title = "FeG"
//            description = "Die Dokumentation der API der FeG."
//            version = applicationConfig.property("version").getString()
//            termsOfService = "https://feg-sb.de/datenschutz/"
//        }
//
//        outputFormat = OutputFormat.YAML
//    }
}
