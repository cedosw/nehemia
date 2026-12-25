package de.fegsb

import de.fegsb.core.createOpenApiSpec
import de.fegsb.core.jsonModule
import io.ktor.server.application.*
import io.ktor.server.config.*
import io.ktor.server.engine.*
import io.ktor.server.netty.*
import kotlinx.serialization.ExperimentalSerializationApi
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json
import java.io.File
import java.util.Base64
import kotlin.system.exitProcess

private val prettyJson = Json(from = jsonModule) {
    prettyPrint = true
}

fun main(args: Array<String>) {
    val target = File(args.single())
    val environment = applicationEnvironment {
        config = MapApplicationConfig(
            "fegsb.version" to "openapi-export",
            "fegsb.auth.issuer" to "http://localhost/realms/openapi-export",
            "fegsb.auth.clientId" to "openapi-export",
            "fegsb.web.url" to "http://localhost",
            "fegsb.smtp.host" to "localhost",
            "fegsb.smtp.port" to "1025",
            "fegsb.smtp.from" to "openapi-export@localhost",
            "fegsb.expo.baseUrl" to "http://localhost",
            "fegsb.link.key" to Base64.getEncoder().encodeToString(ByteArray(32)),
            "fegsb.keycloakAdmin.url" to "http://localhost",
            "fegsb.keycloakAdmin.clientId" to "openapi-export",
            "fegsb.keycloakAdmin.clientSecret" to "openapi-export",
            "fegsb.keycloakAdmin.timeoutMillis" to "5000",
        )
    }
    val server = embeddedServer(Netty, environment, configure = { connector { port = 0 } }) {
        configureApiWithoutDatabase()
        target.writeText(prettyJson.encodeToString(createOpenApiSpec()) + "\n")
    }
    server.start(wait = false)
    server.stop()
    exitProcess(0)
}
