import java.io.File
import java.net.URI
import java.util.Properties

data class Device(
    val generation: Generation,
    val address: String,
)

class Config(
    private val host: String,
    private val user: String,
    private val password: String,
    private val rooms: Map<String, List<Device>>,
    private val ports: Map<Generation, Int>,
) {
    val roomNames get() = rooms.keys.sorted()

    fun thermostats(room: String): List<Thermostat> {
        val devices = requireNotNull(rooms[room]) { "Unbekannter Raum '$room', bekannt: ${roomNames.joinToString()}" }
        return devices.map { device ->
            val endpoint = URI("http://$host:${ports.getValue(device.generation)}/")
            Thermostat(XmlRpcClient(endpoint, user, password), device.generation, device.address)
        }
    }

    companion object {
        private const val ROOM_PREFIX = "room."

        /** Umgebungsvariablen haben Vorrang vor der Datei aus THERMOSTAT_CONFIG. */
        fun load(environment: Map<String, String>): Config {
            val file = Properties()
            environment["THERMOSTAT_CONFIG"]?.let { path -> File(path).reader().use { file.load(it) } }

            fun setting(
                variable: String,
                property: String,
            ) = environment[variable] ?: file.getProperty(property)

            fun required(
                variable: String,
                property: String,
            ) = requireNotNull(setting(variable, property)) { "$variable oder '$property' in der Datei fehlt" }

            val rooms =
                file
                    .stringPropertyNames()
                    .filter { it.startsWith(ROOM_PREFIX) }
                    .associate { it.removePrefix(ROOM_PREFIX) to devices(file.getProperty(it)) }
            require(rooms.isNotEmpty()) { "Keine Räume konfiguriert, siehe example.properties" }

            return Config(
                host = required("CCU_HOST", "host"),
                user = required("CCU_USER", "user"),
                password = required("CCU_PASSWORD", "password"),
                rooms = rooms,
                ports =
                    Generation.entries.associateWith {
                        file.getProperty("port.${it.name}")?.toInt() ?: it.defaultPort
                    },
            )
        }

        private fun devices(entry: String): List<Device> =
            entry.split(",").map { device ->
                val (generation, address) = device.trim().split(":", limit = 2)
                Device(Generation.valueOf(generation), address)
            }
    }
}
