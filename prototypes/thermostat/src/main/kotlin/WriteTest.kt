import java.io.File
import java.io.FileOutputStream
import java.nio.file.Files
import java.nio.file.StandardCopyOption
import java.util.Properties

private const val DONE = "fertig"

/** Ändert je Thermostat einmal die Solltemperatur. Der alte Wert liegt vorher auf der Karte, damit er einen Abbruch übersteht. */
class WriteTest(
    private val stateFile: File,
    private val commander: Commander,
    private val report: (String) -> Unit,
) {
    private val state = Properties().apply { if (stateFile.exists()) stateFile.reader().use { load(it) } }

    fun advance(
        name: String,
        address: String,
        thermostat: Thermostat,
    ) {
        val entry = state.getProperty(address)
        if (entry == DONE) return
        val status = runCatchingXmlRpc { thermostat.status() }.getOrNull() ?: return
        val current = status.setPoint ?: return
        if (status.unreachable != false || status.mode == null || status.windowOpen) return
        if (entry != null) {
            val (original, test) = entry.split(";").map { it.toDouble() }
            resume(name, address, thermostat, current, original, test)
        } else if (status.mode != MODE_PARTY && current in 5.0..30.0) {
            val test = if (current <= 29.0) current + 1 else current - 1
            save(address, "$current;$test")
            report("$name: ändere Soll von $current auf $test")
            report("$name: Ändern ${describe(commander.setTemperature(thermostat, test))}")
            restore(name, address, thermostat, current)
        }
    }

    private fun resume(
        name: String,
        address: String,
        thermostat: Thermostat,
        current: Double,
        original: Double,
        test: Double,
    ) {
        if (current == original || current == test) {
            report("$name: Zurückstellen auf $original war noch offen, sende erneut")
            restore(name, address, thermostat, original)
        } else {
            report("$name: Soll steht auf $current, wurde anderweitig verstellt und bleibt so")
            save(address, DONE)
        }
    }

    private fun restore(
        name: String,
        address: String,
        thermostat: Thermostat,
        original: Double,
    ) {
        val result = commander.setTemperature(thermostat, original)
        report("$name: Zurückstellen auf $original ${describe(result)}")
        if (result.outcome == Outcome.CONFIRMED) save(address, DONE)
    }

    private fun describe(result: CommandResult<Status>): String {
        val outcome =
            when (result.outcome) {
                Outcome.CONFIRMED -> "bestätigt"
                Outcome.WINDOW_OPEN -> "abgebrochen, Fenster offen"
                Outcome.NOT_CONFIRMED -> "NICHT bestätigt"
            }
        return "$outcome nach ${result.attempts} Versuch(en)" + result.lastError?.let { ", letzter Fehler: $it" }.orEmpty()
    }

    private fun save(
        address: String,
        entry: String,
    ) {
        state.setProperty(address, entry)
        val temporary = File(stateFile.path + ".neu")
        FileOutputStream(temporary).use {
            state.store(it, null)
            it.fd.sync()
        }
        Files.move(temporary.toPath(), stateFile.toPath(), StandardCopyOption.REPLACE_EXISTING)
    }
}
