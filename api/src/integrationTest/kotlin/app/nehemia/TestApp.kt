package app.nehemia

import app.nehemia.testclasses.SingletonTestContainers
import app.nehemia.testclasses.TestExpoServer
import app.nehemia.testclasses.TestKeycloakServer
import app.nehemia.testclasses.TestMailServer
import app.nehemia.testclasses.TestTokens
import io.ktor.server.config.*
import io.ktor.server.testing.*
import org.testcontainers.containers.PostgreSQLContainer

const val TEST_APPLICATION_VERSION = "test-version"

fun MapApplicationConfig.updateConfig(
    databaseContainer: PostgreSQLContainer<*>?,
    adminEmail: String = TestTokens.ADMIN_EMAIL,
) {
    put("nehemia.version", TEST_APPLICATION_VERSION)
    put("nehemia.db.host", databaseContainer?.host ?: "localhost")
    put("nehemia.db.port", (databaseContainer?.getMappedPort(5432) ?: "1").toString())
    put("nehemia.db.database", databaseContainer?.databaseName ?: "")
    put("nehemia.db.username", databaseContainer?.username ?: "")
    put("nehemia.db.password", databaseContainer?.password ?: "")
    put("nehemia.auth.issuer", TestTokens.ISSUER)
    put("nehemia.auth.clientId", TestTokens.CLIENT_ID)
    put("nehemia.auth.publicKey", TestTokens.publicKeyBase64)
    put("nehemia.auth.adminEmail", adminEmail)
    put("nehemia.web.url", "http://web.test")
    put("nehemia.link.key", TestTokens.linkKeyBase64)
    put("nehemia.smtp.host", "localhost")
    put("nehemia.smtp.port", TestMailServer.port.toString())
    put("nehemia.smtp.from", "nehemia@web.test")
    put("nehemia.expo.baseUrl", TestExpoServer.baseUrl)
    put("nehemia.keycloakAdmin.url", TestKeycloakServer.url)
    put("nehemia.keycloakAdmin.clientId", "nehemia-api")
    put("nehemia.keycloakAdmin.clientSecret", TestKeycloakServer.CLIENT_SECRET)
    put("nehemia.keycloakAdmin.timeoutMillis", "2000")
}

fun testApp(
    adminEmail: String = TestTokens.ADMIN_EMAIL,
    database: PostgreSQLContainer<*> = SingletonTestContainers.POSTGRES_DB,
    configOverrides: Map<String, String> = emptyMap(),
    block: suspend ApplicationTestBuilder.() -> Unit,
) {
    testApplication {
        application {
            (environment.config as MapApplicationConfig).apply {
                updateConfig(database, adminEmail)
                configOverrides.forEach { (path, value) -> put(path, value) }
            }

            module()
        }

        block()
    }
}
