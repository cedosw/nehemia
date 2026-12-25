package de.fegsb

import de.fegsb.testclasses.SingletonTestContainers
import de.fegsb.testclasses.TestExpoServer
import de.fegsb.testclasses.TestKeycloakServer
import de.fegsb.testclasses.TestMailServer
import de.fegsb.testclasses.TestTokens
import io.ktor.server.config.*
import io.ktor.server.testing.*
import org.testcontainers.containers.PostgreSQLContainer

const val TEST_APPLICATION_VERSION = "test-version"

fun MapApplicationConfig.updateConfig(
    databaseContainer: PostgreSQLContainer<*>?,
    adminEmail: String = TestTokens.ADMIN_EMAIL,
) {
    put("fegsb.version", TEST_APPLICATION_VERSION)
    put("fegsb.db.host", databaseContainer?.host ?: "localhost")
    put("fegsb.db.port", (databaseContainer?.getMappedPort(5432) ?: "1").toString())
    put("fegsb.db.database", databaseContainer?.databaseName ?: "")
    put("fegsb.db.username", databaseContainer?.username ?: "")
    put("fegsb.db.password", databaseContainer?.password ?: "")
    put("fegsb.auth.issuer", TestTokens.ISSUER)
    put("fegsb.auth.clientId", TestTokens.CLIENT_ID)
    put("fegsb.auth.publicKey", TestTokens.publicKeyBase64)
    put("fegsb.auth.adminEmail", adminEmail)
    put("fegsb.web.url", "http://web.test")
    put("fegsb.link.key", TestTokens.linkKeyBase64)
    put("fegsb.smtp.host", "localhost")
    put("fegsb.smtp.port", TestMailServer.port.toString())
    put("fegsb.smtp.from", "nehemia@web.test")
    put("fegsb.expo.baseUrl", TestExpoServer.baseUrl)
    put("fegsb.keycloakAdmin.url", TestKeycloakServer.url)
    put("fegsb.keycloakAdmin.clientId", "nehemia-api")
    put("fegsb.keycloakAdmin.clientSecret", TestKeycloakServer.CLIENT_SECRET)
    put("fegsb.keycloakAdmin.timeoutMillis", "2000")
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
