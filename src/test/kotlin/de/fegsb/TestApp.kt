package de.fegsb

import de.fegsb.testclasses.SingletonTestContainers
import io.ktor.server.config.*
import io.ktor.server.testing.*
import org.testcontainers.containers.PostgreSQLContainer

fun MapApplicationConfig.updateConfig(databaseContainer: PostgreSQLContainer<*>?) {
    put("fegsb.db.host", databaseContainer?.host ?: "localhost")
    put("fegsb.db.port", (databaseContainer?.getMappedPort(5432) ?: "1").toString())
    put("fegsb.db.database", databaseContainer?.databaseName ?: "")
    put("fegsb.db.username", databaseContainer?.username ?: "")
    put("fegsb.db.password", databaseContainer?.password ?: "")
}

fun testApp(
    block: suspend ApplicationTestBuilder.() -> Unit
) {
    testApplication {
        application {
            (environment.config as MapApplicationConfig).apply {
                updateConfig(SingletonTestContainers.POSTGRES_DB)
            }

            module()
        }

        block()
    }
}
