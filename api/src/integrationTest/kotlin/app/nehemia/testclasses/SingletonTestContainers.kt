package app.nehemia.testclasses

import org.testcontainers.containers.PostgreSQLContainer
import org.testcontainers.containers.wait.strategy.Wait
import org.testcontainers.utility.DockerImageName
import java.io.File
import java.time.Duration

object SingletonTestContainers {
    private val postgresImage: String by lazy {
        val productionStack = File("../betrieb/compose.yml").readText()
        checkNotNull(Regex("""image: (postgres:\S+)""").find(productionStack)).groupValues[1]
    }

    val POSTGRES_DB: PostgreSQLContainer<*> by lazy { newPostgresContainer() }

    fun newPostgresContainer(): PostgreSQLContainer<*> = PostgreSQLContainer(DockerImageName.parse(postgresImage))
        .withStartupTimeout(Duration.ofSeconds(20))
        .waitingFor(Wait.forListeningPort())

    init {
        POSTGRES_DB.start()
        // The lazy block will start the container on first access.
        // We register a shutdown hook to stop it when the JVM exits.
        Runtime.getRuntime().addShutdownHook(
            Thread {
                if (POSTGRES_DB.isRunning) {
                    POSTGRES_DB.stop()
                }
            },
        )
    }
}
