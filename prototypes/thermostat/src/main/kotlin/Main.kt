import java.time.Duration
import java.time.LocalDateTime
import java.time.LocalTime
import java.time.ZoneId
import kotlin.system.exitProcess

private val ZONE = ZoneId.of("Europe/Berlin")

private val USAGE =
    """
    status         <Raum>
    setze          <Raum> <Temperatur>
    heize          <Raum> <Temperatur> <HH:mm | +Minuten>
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
        "status" -> forEach(thermostats) { println(it.status()) }
        "setze" -> {
            val temperature = temperature(args)
            forEach(thermostats) { report { Commander().setTemperature(it, temperature) } }
        }
        "heize" -> {
            val temperature = temperature(args)
            val now = LocalDateTime.now(ZONE)
            val requestedEnd = endTime(requireNotNull(args.getOrNull(3)) { "Endzeit fehlt" }, now)
            forEach(thermostats) {
                val end = roundUpToRaster(requestedEnd, it.generation.partyRasterMinutes)
                println("Ende $end (Ortszeit, selbst merken: nicht zurücklesbar)")
                report { Commander().heatUntil(it, temperature, now, end) }
            }
        }
        "beobachte" -> watch(thermostats, Duration.ofSeconds(args.getOrNull(2)?.toLong() ?: 30))
        "automatik" ->
            forEach(thermostats) {
                it.activateAutomatic()
                println("Automatik gesendet, mit status prüfen")
            }
        "wochenprogramm" -> {
            val temperature = temperature(args)
            forEach(thermostats) {
                it.writeSetbackProgram(temperature)
                println("Wochenprogramm gesendet, CONFIG_PENDING mit status prüfen")
            }
        }
        else -> throw IllegalArgumentException("Unbekannter Befehl '$command'")
    }
}

private fun temperature(args: List<String>): Double {
    val temperature = requireNotNull(args.getOrNull(2)?.toDoubleOrNull()) { "Temperatur fehlt" }
    require(temperature in 5.0..30.0 && temperature * 2 % 1 == 0.0) { "Temperatur 5 bis 30 in halben Grad" }
    return temperature
}

fun endTime(
    text: String,
    now: LocalDateTime,
): LocalDateTime {
    if (text.startsWith("+")) return now.plusMinutes(text.drop(1).toLong())
    val today = now.toLocalDate().atTime(LocalTime.parse(text))
    return if (today.isAfter(now)) today else today.plusDays(1)
}

/** Nummer statt Geräteadresse, damit Ausgaben ohne Schwärzen weitergegeben werden können. */
private fun forEach(
    thermostats: List<Thermostat>,
    action: (Thermostat) -> Unit,
) {
    thermostats.forEachIndexed { index, thermostat ->
        val untested = if (thermostat.generation == Generation.CLASSIC) ", UNGETESTET" else ""
        println("Thermostat ${index + 1} (${thermostat.generation}$untested)")
        runCatchingXmlRpc { action(thermostat) }.onFailure { println(it.message) }
    }
}

private fun report(command: () -> CommandResult) {
    val started = System.nanoTime()
    val result = command()
    val seconds = Duration.ofNanos(System.nanoTime() - started).toSeconds()
    println("${result.outcome} nach ${result.attempts} Versuch(en), $seconds s")
    result.lastError?.let { println("Letzter Fehler: $it") }
    result.lastStatus?.let { println(it) }
}

private fun watch(
    thermostats: List<Thermostat>,
    interval: Duration,
) {
    val detectors = thermostats.map { ChangeDetector() }
    while (true) {
        thermostats.forEachIndexed { index, thermostat ->
            val prefix = "${LocalTime.now(ZONE).withNano(0)} Thermostat ${index + 1}"
            runCatchingXmlRpc { thermostat.status() }
                .onSuccess { status ->
                    println("$prefix Soll ${status.setPoint} Ist ${status.actual} Modus ${status.mode}")
                    detectors[index].observe(status)?.let { println("$prefix ÄNDERUNG $it") }
                }.onFailure { println("$prefix ${it.message}") }
        }
        Thread.sleep(interval)
    }
}
