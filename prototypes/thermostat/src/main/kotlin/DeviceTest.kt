import java.io.File
import java.io.FileOutputStream
import java.nio.file.Files
import java.nio.file.StandardCopyOption
import java.time.Duration
import java.time.LocalDateTime
import java.time.format.DateTimeFormatter
import java.util.Properties

private const val SETBACK = 17.0
private const val HEATING = 22.0
private const val RASTER = 5
private const val MAX_FAILURES = 5
private const val MAX_REPEATS = 3
private val CLOCK_TIME = DateTimeFormatter.ofPattern("HH:mm")

enum class Step {
    SAVE, PROGRAM, HEAT, EXTEND, CHECK_EXTENDED, END_EARLY, CHECK_ENDED, READY,
    POWER_PROGRAM, POWER_HEAT, POWER_OFF, RESTORE, DONE,
}

/**
 * Prüft am Gerät: Partymodus verlängern und vorzeitig beenden, danach Absenken bei ausgeschaltetem Raspberry Pi.
 * Je Aufruf von [tick] läuft ein Schritt. Der Stand und die alten Einstellungen liegen auf der Karte und überstehen einen Abbruch.
 */
class DeviceTest(
    private val stateFile: File,
    private val starts: Int,
    private val commander: Commander,
    private val clock: () -> LocalDateTime,
    private val thermostat: (address: String) -> Thermostat,
    private val report: (String) -> Unit,
) {
    private val state = Properties().apply { if (stateFile.exists()) stateFile.reader().use { load(it) } }
    private var firstTick = true
    private val addresses get() = state.getProperty("addresses").split(",")

    val step get() = Step.valueOf(state.getProperty("step") ?: Step.SAVE.name)

    /** [clockTrusted]: Der Raspberry Pi hat keine Uhr mit Batterie, nach dem Einschalten kann die Zeit falsch sein. */
    fun tick(
        known: List<String>,
        clockTrusted: Boolean,
    ) {
        if (step == Step.DONE || !clockTrusted && step != Step.RESTORE) return
        try {
            run(known)
        } catch (_: XmlRpcException) {
            // Nächster Aufruf versucht denselben Schritt erneut.
        }
        if (clockTrusted) firstTick = false
    }

    private fun run(known: List<String>) {
        when (step) {
            Step.SAVE -> save(known)
            Step.PROGRAM ->
                forEach("Wochenprogramm $SETBACK", next = Step.HEAT) { writeProgram(it, SetbackProgram.endTimes) }
            Step.HEAT -> {
                val end = time("end") ?: remember("end", inMinutes(10))
                forEach("Heizen auf $HEATING bis ${end.format(CLOCK_TIME)}", next = Step.EXTEND) { heat(it, end) }
            }
            Step.EXTEND -> {
                val end = time("end")!!.plusMinutes(15)
                forEach("Verlängern bis ${end.format(CLOCK_TIME)}", next = Step.CHECK_EXTENDED) { heat(it, end) }
            }
            Step.CHECK_EXTENDED -> checkExtended()
            Step.END_EARLY ->
                forEach("Vorzeitig beenden", next = Step.CHECK_ENDED) { commander.activateAutomatic(thermostat(it)) }
            Step.CHECK_ENDED -> checkEnded()
            Step.READY -> waitForRestart()
            Step.POWER_PROGRAM -> preparePowerOff()
            Step.POWER_HEAT -> heatForPowerOff()
            Step.POWER_OFF -> checkAfterPowerOff()
            Step.RESTORE -> restore()
            Step.DONE -> Unit
        }
    }

    private fun save(known: List<String>) {
        if (known.isEmpty()) return
        val saved =
            known.associateWith { address ->
                val status = thermostat(address).status()
                val usable = status.unreachable == false && !status.windowOpen && status.setPoint != null
                if (!usable || status.mode == null || status.mode == MODE_PARTY) return
                val program = thermostat(address).readProgram() ?: return
                Triple(status, program, thermostat(address).buttonsLocked())
            }
        saved.forEach { (address, entry) ->
            val (status, program, _) = entry
            state["mode.$address"] = status.mode.toString()
            state["setPoint.$address"] = status.setPoint.toString()
            state["profile.$address"] = program.profile.toString()
            state["program.$address"] = program.parameters.entries.joinToString(";") { "${it.key}=${it.value}" }
        }
        state["addresses"] = known.joinToString(",")
        goTo(Step.PROGRAM)
        saved.forEach { (address, entry) ->
            val lock = when (entry.third) { true -> "EIN"; false -> "aus"; null -> "unbekannt" }
            report("${name(address)}: Bediensperre $lock, alte Einstellungen gespeichert (Soll ${entry.first.setPoint})")
        }
    }

    private fun checkExtended() {
        val firstEnd = time("end")!!
        if (clock() < firstEnd.plusMinutes(2)) return
        if (clock() >= firstEnd.plusMinutes(14)) return repeat(Step.HEAT, "Verlängern: Prüfung verpasst")
        reportStates("Verlängern, nach dem alten Ende ${firstEnd.format(CLOCK_TIME)}") {
            if (it.mode == MODE_PARTY && it.setPoint == HEATING) "KLAPPT" else "KLAPPT NICHT"
        }
        goTo(Step.END_EARLY)
    }

    private fun checkEnded() {
        if (!isDone("reported")) {
            reportStates("Vorzeitig beendet, ohne weiteren Befehl") {
                if (it.setPoint == SETBACK) "senkt SELBST ab" else "senkt NICHT selbst ab"
            }
            markDone("reported")
        }
        forEach("Absenktemperatur setzen", next = Step.READY) { commander.setTemperature(thermostat(it), SETBACK) }
        if (step == Step.READY) {
            state["readyStarts"] = starts.toString()
            remember("readySince", clock())
            report("TEIL 1 FERTIG. Für Teil 2 in OpenCCU unter Zusatzsoftware bei Nehemia-Test auf „Neustart“ klicken.")
        }
    }

    private fun waitForRestart() {
        if (starts <= state.getProperty("readyStarts").toInt()) {
            if (clock() > time("readySince")!!.plusHours(24)) abort("Teil 2 nach 24 Stunden nicht gestartet")
            return
        }
        if (clock().toLocalDate() != clock().plusMinutes(75).toLocalDate()) {
            report("Teil 2 geht nicht kurz vor Mitternacht, bitte morgen auf „Neustart“ klicken")
            state["readyStarts"] = starts.toString()
            persist()
            return
        }
        goTo(Step.POWER_PROGRAM)
        report("Teil 2 wird vorbereitet, bitte noch NICHT herunterfahren")
    }

    private fun preparePowerOff() {
        val end = time("end") ?: remember("end", inMinutes(25))
        forEach("Wochenprogramm für Teil 2", next = Step.POWER_HEAT, keep = "end") {
            writeProgram(it, SetbackProgram.endTimesAround(minuteOfDay(switchPoint(it, end)), quietMinutes = 45))
        }
    }

    private fun heatForPowerOff() {
        val end = time("end")!!
        forEach("Heizen auf $HEATING bis ${end.format(CLOCK_TIME)}", next = Step.POWER_OFF, keep = "end") { heat(it, end) }
        if (step != Step.POWER_OFF) return
        if (clock() > end.minusMinutes(10)) return repeat(Step.POWER_PROGRAM, "Vorbereitung dauerte zu lange")
        remember("alive", clock())
        report("JETZT HERUNTERFAHREN und Stecker ziehen, spätestens um ${end.minusMinutes(6).format(CLOCK_TIME)}.")
        report("Am Thermostat ablesen um ${end.plusMinutes(2).format(CLOCK_TIME)} und um ${lastReading(end).format(CLOCK_TIME)}, danach wieder einstecken.")
        addresses.forEach {
            report("${name(it)}: Ende ${end.format(CLOCK_TIME)}, Schaltpunkt ${switchPoint(it, end).format(CLOCK_TIME)}")
        }
    }

    private fun checkAfterPowerOff() {
        val end = time("end")!!
        val alive = time("alive")!!
        if (firstTick && clock() > end && alive < end) {
            state["wasOff"] = "true"
            report("Raspberry Pi war aus, etwa von ${alive.format(CLOCK_TIME)} bis ${clock().format(CLOCK_TIME)}")
        }
        remember("alive", clock())
        if (clock() < lastReading(end)) return
        val states = addresses.map { thermostat(it).status() }
        if (states.any { it.setPoint == null || it.unreachable != false }) return
        if (state["wasOff"] != "true") report("Teil 2 ZÄHLT NICHT: Der Raspberry Pi war zur Endzeit an")
        reportStates("Nach dem Ausschalten") { if (it.setPoint == SETBACK) "abgesenkt" else "NICHT abgesenkt" }
        goTo(Step.RESTORE)
    }

    private fun restore() {
        val retryAt = time("retryAt")
        if (retryAt != null && clock() < retryAt && Duration.between(clock(), retryAt) < Duration.ofMinutes(16)) return
        addresses.filterNot(::isDone).forEach { address ->
            val restored =
                writeSavedProgram(address) &&
                    confirmed(address, "Alter Modus", restoreMode(address)) &&
                    confirmed(address, "Alte Solltemperatur", commander.setTemperature(thermostat(address), savedSetPoint(address)))
            if (restored) markDone(address)
        }
        if (addresses.all(::isDone)) {
            goTo(Step.DONE)
            report("FERTIG. Alle alten Einstellungen sind wiederhergestellt.")
        } else {
            remember("retryAt", clock().plusMinutes(15))
            report("Zurückstellen unvollständig, nächster Versuch in 15 Minuten")
        }
    }

    private fun writeSavedProgram(address: String): Boolean {
        val parameters =
            state.getProperty("program.$address").split(";").associate {
                val (key, value) = it.split("=")
                key to if ("." in value) value.toDouble() else value.toInt()
            }
        val program = Program(parameters, state.getProperty("profile.$address").toInt())
        return confirmed(address, "Altes Wochenprogramm", commander.writeProgram(thermostat(address), program))
    }

    private fun restoreMode(address: String) =
        if (state.getProperty("mode.$address").toInt() == MODE_MANUAL) {
            commander.activateManual(thermostat(address))
        } else {
            commander.activateAutomatic(thermostat(address))
        }

    private fun savedSetPoint(address: String) = state.getProperty("setPoint.$address").toDouble()

    private fun writeProgram(
        address: String,
        endTimes: List<Int>,
    ): CommandResult<ProgramState> {
        val target = thermostat(address)
        return commander.writeProgram(target, Program(SetbackProgram.parameters(target.generation, SETBACK, endTimes), SETBACK_PROFILE))
    }

    /** Der Partymodus setzt auf der Automatik auf, sonst bliebe die Temperatur danach stehen. */
    private fun heat(
        address: String,
        end: LocalDateTime,
    ): CommandResult<Status> {
        val target = thermostat(address)
        if (target.status().mode == MODE_MANUAL) {
            val automatic = commander.activateAutomatic(target)
            if (automatic.outcome != Outcome.CONFIRMED) return automatic
        }
        return commander.heatUntil(target, HEATING, roundDownToRaster(clock(), RASTER), end)
    }

    private fun forEach(
        action: String,
        next: Step,
        keep: String? = "end",
        command: (address: String) -> CommandResult<*>,
    ) {
        addresses.filterNot(::isDone).forEach { address ->
            if (confirmed(address, action, command(address))) markDone(address)
        }
        if (addresses.all(::isDone)) return goTo(next, keep)
        val failures = (state.getProperty("failures")?.toInt() ?: 0) + 1
        state["failures"] = failures.toString()
        persist()
        if (failures >= MAX_FAILURES) abort("$action: $MAX_FAILURES Runden ohne Erfolg")
    }

    private fun confirmed(
        address: String,
        action: String,
        result: CommandResult<*>,
    ): Boolean {
        val outcome =
            when (result.outcome) {
                Outcome.CONFIRMED -> "bestätigt"
                Outcome.WINDOW_OPEN -> "abgebrochen, Fenster offen"
                Outcome.NOT_CONFIRMED -> "NICHT bestätigt"
            }
        val error = result.lastError?.let { ", letzter Fehler: $it" }.orEmpty()
        report("${name(address)}: $action, $outcome nach ${result.attempts} Versuch(en)$error")
        return result.outcome == Outcome.CONFIRMED
    }

    private fun reportStates(
        check: String,
        verdict: (Status) -> String,
    ) {
        addresses.map { it to thermostat(it).status() }.forEach { (address, status) ->
            val window = if (status.windowOpen) ", FENSTER OFFEN" else ""
            report("${name(address)}: $check: ${verdict(status)} (Soll ${status.setPoint}, Modus ${status.mode}$window)")
        }
    }

    private fun repeat(
        step: Step,
        reason: String,
    ) {
        val repeats = (state.getProperty("repeats")?.toInt() ?: 0) + 1
        if (repeats > MAX_REPEATS) return abort(reason)
        state["repeats"] = repeats.toString()
        goTo(step, keep = null)
        report("$reason, beginne diesen Teil neu")
    }

    private fun abort(reason: String) {
        goTo(Step.RESTORE)
        report("ABBRUCH: $reason. Alte Einstellungen werden wiederhergestellt")
    }

    private fun goTo(
        next: Step,
        keep: String? = null,
    ) {
        state["step"] = next.name
        state.stringPropertyNames().filter { it.startsWith("done.") }.forEach(state::remove)
        state.remove("failures")
        if (keep != "end") state.remove("end")
        persist()
    }

    /** Der erste Thermostat bekommt einen Schaltpunkt im Partymodus, die übrigen erst danach. */
    private fun switchPoint(
        address: String,
        end: LocalDateTime,
    ) = if (address == addresses.first()) end.minusMinutes(5) else end.plusMinutes(15)

    private fun lastReading(end: LocalDateTime) = end.plusMinutes(17)

    private fun inMinutes(minutes: Long) = roundUpToRaster(clock().plusMinutes(minutes), RASTER)

    private fun minuteOfDay(time: LocalDateTime) = time.hour * 60 + time.minute

    private fun name(address: String) = "T${addresses.indexOf(address) + 1}"

    private fun isDone(key: String) = state.containsKey("done.$key")

    private fun markDone(key: String) {
        state["done.$key"] = "true"
        persist()
    }

    private fun time(key: String): LocalDateTime? = state.getProperty(key)?.let(LocalDateTime::parse)

    private fun remember(
        key: String,
        time: LocalDateTime,
    ): LocalDateTime {
        state[key] = time.toString()
        persist()
        return time
    }

    private fun persist() {
        val temporary = File(stateFile.path + ".neu")
        FileOutputStream(temporary).use {
            state.store(it, null)
            it.fd.sync()
        }
        Files.move(temporary.toPath(), stateFile.toPath(), StandardCopyOption.REPLACE_EXISTING)
    }
}
