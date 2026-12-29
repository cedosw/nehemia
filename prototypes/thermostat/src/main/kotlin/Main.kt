import java.time.Duration
import java.time.LocalDateTime
import java.time.LocalTime
import java.time.ZoneId
import java.time.format.DateTimeParseException
import kotlin.system.exitProcess

private val ZONE = ZoneId.of("Europe/Berlin")

private val USAGE =
    """
    status         <Raum>
    setze          <Raum> <Temperatur>
    heize          <Raum> <Temperatur> <Ende: HH:mm | +Minuten> [Beginn, ebenso]
    beobachte      <Raum> [Abstand in Sekunden]
    automatik      <Raum>
    wochenprogramm <Raum> <Absenktemperatur>
    """.trimIndent()

fun main(args: Array<String>) {
    try {
        run(args.toList(), Config.load(System.getenv()))
    } catch (e: IllegalArgumentException) {
        println("${e.message}\n\n$USAGE")
        exitProcess(2)
    } catch (e: DateTimeParseException) {
        println("Uhrzeit als HH:mm angeben, z. B. 09:00\n\n$USAGE")
        exitProcess(2)
    } catch (e: XmlRpcException) {
        println(e.message)
        exitProcess(1)
    }
}

private fun run(
    args: List<String>,
    config: Config,
) {
    require(args.size >= 2) { "Befehl und Raum angeben. Räume: ${config.roomNames.joinToString()}" }
    val (command, room) = args
    val thermostats = config.thermostats(room)
    when (command) {
        "status" -> forEachThermostat(thermostats) { println(it.status()) }
        "setze" -> {
            val temperature = temperature(args)
            forEachThermostat(thermostats) { report { Commander().setTemperature(it, temperature) } }
        }
        "heize" -> {
            val temperature = temperature(args)
            val now = LocalDateTime.now(ZONE)
            val requestedEnd = pointInTime(requireNotNull(args.getOrNull(3)) { "Endzeit fehlt" }, now)
            val requestedStart = args.getOrNull(4)?.let { pointInTime(it, now) } ?: now
            require(requestedEnd.isAfter(requestedStart)) { "Das Ende muss nach dem Beginn liegen" }
            forEachThermostat(thermostats) {
                val start = roundDownToRaster(requestedStart, it.generation.partyRasterMinutes)
                val end = roundUpToRaster(requestedEnd, it.generation.partyRasterMinutes)
                if (it.status().mode == MODE_MANUAL) {
                    println("WARNUNG: Handbetrieb, nach dem Ende bleibt die Temperatur stehen. Vorher: automatik")
                }
                println("Beginn $start, Ende $end (Ortszeit)")
                println("Beide Zeiten sind nicht zurücklesbar, CONFIRMED prüft nur Modus und Temperatur")
                report { Commander().heatUntil(it, temperature, start, end) }
            }
        }
        "beobachte" -> watch(thermostats, Duration.ofSeconds(args.getOrNull(2)?.toLong() ?: 30))
        "automatik" -> forEachThermostat(thermostats) { report { Commander().activateAutomatic(it) } }
        "wochenprogramm" -> {
            val temperature = temperature(args)
            forEachThermostat(thermostats) { writeProgram(it, temperature) }
        }
        else -> throw IllegalArgumentException("Unbekannter Befehl '$command'")
    }
}

private fun temperature(args: List<String>): Double {
    val temperature = requireNotNull(args.getOrNull(2)?.toDoubleOrNull()) { "Temperatur fehlt" }
    require(temperature in 5.0..30.0 && temperature * 2 % 1 == 0.0) { "Temperatur 5 bis 30 in halben Grad" }
    return temperature
}

fun pointInTime(
    text: String,
    now: LocalDateTime,
): LocalDateTime {
    if (text.startsWith("+")) return now.plusMinutes(text.drop(1).toLong())
    val today = now.toLocalDate().atTime(LocalTime.parse(text))
    return if (today.isAfter(now)) today else today.plusDays(1)
}

/** Nummer statt Geräteadresse, damit Ausgaben ohne Schwärzen weitergegeben werden können. */
private fun forEachThermostat(
    thermostats: List<Thermostat>,
    action: (Thermostat) -> Unit,
) {
    thermostats.forEachIndexed { index, thermostat ->
        println(label(index, thermostat))
        runCatchingXmlRpc { action(thermostat) }.onFailure { println(it.message) }
    }
}

private fun label(
    index: Int,
    thermostat: Thermostat,
): String {
    val untested = if (thermostat.generation == Generation.CLASSIC) ", UNGETESTET" else ""
    return "Thermostat ${index + 1} (${thermostat.generation}$untested)"
}

private fun writeProgram(
    thermostat: Thermostat,
    temperature: Double,
) {
    val commander = Commander()
    println("Schritt Wochenprogramm")
    val started = System.nanoTime()
    val result = commander.writeSetbackProgram(thermostat, temperature)
    printResult(result.program, started)
    val automatic = result.automaticIfProgramConfirmed
    if (automatic == null) {
        println("FEHLGESCHLAGEN: Schritt Wochenprogramm, Automatik nicht gesendet")
        return
    }
    println("Schritt Automatik")
    printResult(automatic)
    if (automatic.outcome != Outcome.CONFIRMED) println("FEHLGESCHLAGEN: Schritt Automatik")
}

private fun <T> report(command: () -> CommandResult<T>) {
    val started = System.nanoTime()
    printResult(command(), started)
}

private fun <T> printResult(
    result: CommandResult<T>,
    started: Long? = null,
) {
    val duration = started?.let { ", ${Duration.ofNanos(System.nanoTime() - it).toSeconds()} s" }.orEmpty()
    println("${result.outcome} nach ${result.attempts} Versuch(en)$duration")
    result.lastError?.let { println("Letzter Fehler: $it") }
    result.lastState?.let { println(it) }
}

private fun watch(
    thermostats: List<Thermostat>,
    interval: Duration,
) {
    val detectors = thermostats.map { ChangeDetector() }
    while (true) {
        thermostats.forEachIndexed { index, thermostat ->
            val prefix = "${LocalTime.now(ZONE).withNano(0)} ${label(index, thermostat)}"
            runCatchingXmlRpc { thermostat.status() }
                .onSuccess { status ->
                    println("$prefix $status")
                    detectors[index].observe(status)?.let { println("$prefix ÄNDERUNG $it") }
                }.onFailure { println("$prefix ${it.message}") }
        }
        Thread.sleep(interval)
    }
}
