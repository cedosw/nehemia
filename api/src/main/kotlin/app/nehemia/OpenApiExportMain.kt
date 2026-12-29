package app.nehemia

import app.nehemia.core.createOpenApiSpec
import app.nehemia.core.jsonModule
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
            "nehemia.version" to "openapi-export",
            "nehemia.auth.issuer" to "http://localhost/realms/openapi-export",
            "nehemia.auth.clientId" to "openapi-export",
            "nehemia.web.url" to "http://localhost",
            "nehemia.smtp.host" to "localhost",
            "nehemia.smtp.port" to "1025",
            "nehemia.smtp.from" to "openapi-export@localhost",
            "nehemia.expo.baseUrl" to "http://localhost",
            "nehemia.link.key" to Base64.getEncoder().encodeToString(ByteArray(32)),
            "nehemia.keycloakAdmin.url" to "http://localhost",
            "nehemia.keycloakAdmin.clientId" to "openapi-export",
            "nehemia.keycloakAdmin.clientSecret" to "openapi-export",
            "nehemia.keycloakAdmin.timeoutMillis" to "5000",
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
