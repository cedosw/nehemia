import java.net.URI
import java.time.Duration
import java.time.LocalDateTime
import kotlin.test.AfterTest
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlin.test.assertNull
import kotlin.test.assertTrue

private const val DEVICE = "TESTDEVICE"

class ThermostatTest {
    private val ccu = FakeCcu()
    private val pauses = mutableListOf<Duration>()
    private val commander = Commander(pause = { pauses += it })
    private val thermostat = Thermostat(ccu.client(), Generation.HOMEMATIC_IP, DEVICE)
    private val start = LocalDateTime.of(2027, 1, 10, 8, 0)
    private val end = LocalDateTime.of(2027, 1, 10, 8, 5)

    private val climate get() = ccu.values.getOrPut("$DEVICE:1") { mutableMapOf() }
    private val writes get() = ccu.calls.filter { it.method != "getParamset" }

    @AfterTest
    fun stop() = ccu.close()

    @Test
    fun `liest den Status aus Kanal 0 und 1`() {
        ccu.values["$DEVICE:0"] =
            mutableMapOf(
                "UNREACH" to false,
                "CONFIG_PENDING" to true,
                "LOW_BAT" to false,
                "OPERATING_VOLTAGE" to 2.9,
                "RSSI_DEVICE" to -71,
                "RSSI_PEER" to -74,
            )
        ccu.values["$DEVICE:1"] =
            mutableMapOf(
                "SET_POINT_TEMPERATURE" to 17.0,
                "ACTUAL_TEMPERATURE" to 19.3,
                "SET_POINT_MODE" to 0,
                "WINDOW_STATE" to 1,
            )

        assertEquals(Status(17.0, 19.3, 0, 1, false, true, false, 2.9, -71, -74), thermostat.status())
    }

    @Test
    fun `fehlende und leere Werte nach einem Neustart sind unbekannt`() {
        ccu.values["$DEVICE:1"] = mutableMapOf("SET_POINT_TEMPERATURE" to "", "ACTUAL_TEMPERATURE" to "")

        assertEquals(Status(null, null, null, null, null, null, null, null, null, null), thermostat.status())
    }

    @Test
    fun `setzt die Solltemperatur als double und liest sie zurück`() {
        val result = commander.setTemperature(thermostat, 22.0)

        assertEquals(Outcome.CONFIRMED, result.outcome)
        assertEquals(listOf(Call("setValue", listOf("$DEVICE:1", "SET_POINT_TEMPERATURE", 22.0))), writes)
    }

    @Test
    fun `wiederholt nach einem Fehler mit 30 Sekunden Abstand`() {
        var sent = 0
        ccu.onWrite = { if (++sent == 1) FakeCcu.Reply.FAULT else FakeCcu.Reply.APPLY }

        val result = commander.setTemperature(thermostat, 22.0)

        assertEquals(Outcome.CONFIRMED to 2, result.outcome to result.attempts)
        assertTrue(Duration.ofSeconds(30) in pauses)
    }

    @Test
    fun `ein gemeldeter Fehler gilt auch bei passendem Wert nicht als bestätigt`() {
        climate["SET_POINT_TEMPERATURE"] = 22.0
        ccu.onWrite = { FakeCcu.Reply.FAULT }

        assertEquals(Outcome.NOT_CONFIRMED, commander.setTemperature(thermostat, 22.0).outcome)
    }

    @Test
    fun `sendet nicht erneut, wenn der Wert erst während der Wartezeit ankommt`() {
        ccu.onWrite = { FakeCcu.Reply.IGNORE }
        val late = Commander(pause = { if (it == Duration.ofSeconds(30)) climate["SET_POINT_TEMPERATURE"] = 22.0 })

        val result = late.setTemperature(thermostat, 22.0)

        assertEquals(Outcome.CONFIRMED to 1, result.outcome to result.attempts)
        assertEquals(1, writes.size)
    }

    @Test
    fun `eine unlesbare Antwort ist ein XML-RPC-Fehler`() {
        assertFailsWith<XmlRpcException> { XmlRpc.parseResponse("kein XML".toByteArray()) }
    }

    @Test
    fun `gibt nach vier Versuchen auf`() {
        ccu.onWrite = { FakeCcu.Reply.IGNORE }

        val result = commander.setTemperature(thermostat, 22.0)

        assertEquals(Outcome.NOT_CONFIRMED to 4, result.outcome to result.attempts)
        assertEquals(4, writes.size)
    }

    @Test
    fun `wiederholt bei offenem Fenster nicht`() {
        climate["WINDOW_STATE"] = 1
        ccu.onWrite = { FakeCcu.Reply.IGNORE }

        val result = commander.setTemperature(thermostat, 22.0)

        assertEquals(Outcome.WINDOW_OPEN, result.outcome)
        assertEquals(1, writes.size)
    }

    @Test
    fun `wiederholt nicht, wenn das Fenster während der Wartezeit geöffnet wird`() {
        ccu.onWrite = { FakeCcu.Reply.IGNORE }
        val opening = Commander(pause = { if (it == Duration.ofSeconds(30)) climate["WINDOW_STATE"] = 1 })

        assertEquals(Outcome.WINDOW_OPEN, opening.setTemperature(thermostat, 22.0).outcome)
        assertEquals(1, writes.size)
    }

    @Test
    fun `setzt den Partymodus mit Beginn und Ende in einem Aufruf`() {
        val result = commander.heatUntil(thermostat, 22.0, start, end)

        assertEquals(Outcome.CONFIRMED, result.outcome)
        val expected =
            mapOf(
                "CONTROL_MODE" to 2,
                "SET_POINT_TEMPERATURE" to 22.0,
                "PARTY_TIME_START" to "2027_01_10 08:00",
                "PARTY_TIME_END" to "2027_01_10 08:05",
            )
        assertEquals(listOf(Call("putParamset", listOf("$DEVICE:1", "VALUES", expected))), writes)
    }

    @Test
    fun `wiederholt, wenn nur der Modus, aber nicht die Temperatur übernommen wurde`() {
        var sent = 0
        ccu.onWrite = {
            if (++sent == 1) {
                climate["SET_POINT_MODE"] = 2
                climate["SET_POINT_TEMPERATURE"] = 17.0
                FakeCcu.Reply.IGNORE
            } else {
                FakeCcu.Reply.APPLY
            }
        }

        val result = commander.heatUntil(thermostat, 22.0, start, end)

        assertEquals(Outcome.CONFIRMED to 2, result.outcome to result.attempts)
    }

    @Test
    fun `passende Temperatur ohne Partymodus reicht nicht`() {
        climate["SET_POINT_TEMPERATURE"] = 22.0
        climate["SET_POINT_MODE"] = 0
        ccu.onWrite = { FakeCcu.Reply.IGNORE }

        assertEquals(Outcome.NOT_CONFIRMED, commander.heatUntil(thermostat, 22.0, start, end).outcome)
    }

    @Test
    fun `schreibt 13 Abschnitte je Tag, liest sie zurück und bestätigt dann die Automatik`() {
        confirmedTransmission()

        val result = commander.writeSetbackProgram(thermostat, 17.0)

        assertEquals(Outcome.CONFIRMED to 1, result.program.outcome to result.program.attempts)
        assertEquals(Outcome.CONFIRMED, result.automaticIfProgramConfirmed?.outcome)
        val program = writes.first().params[2] as Map<*, *>
        assertEquals(listOf("$DEVICE:1", "MASTER"), writes.first().params.take(2))
        assertEquals(7 * 13 * 2, program.size)
        assertTrue(program.filterKeys { "TEMPERATURE" in it as String }.values.all { it == 17.0 })
        assertEquals(1440, program["P1_ENDTIME_SUNDAY_13"])
        assertEquals(listOf("ACTIVE_PROFILE", "CONTROL_MODE"), writes.drop(1).map { it.params[1] })
    }

    @Test
    fun `bestätigt die Automatik durch Zurücklesen des Modus`() {
        climate["SET_POINT_MODE"] = 1

        val result = commander.activateAutomatic(thermostat)

        assertEquals(Outcome.CONFIRMED to 1, result.outcome to result.attempts)
        assertEquals(listOf(Call("setValue", listOf("$DEVICE:1", "CONTROL_MODE", 0))), writes)
    }

    @Test
    fun `wiederholt die Automatik nach einem Timeout`() {
        val impatient =
            Thermostat(
                ccu.client(timeout = Duration.ofMillis(TIMEOUT_MILLIS / 3)),
                Generation.HOMEMATIC_IP,
                DEVICE,
            )
        climate["SET_POINT_MODE"] = 1
        var sent = 0
        ccu.onWrite = { if (++sent == 1) FakeCcu.Reply.TIMEOUT else FakeCcu.Reply.APPLY }

        val result = commander.activateAutomatic(impatient)

        assertEquals(Outcome.CONFIRMED to 2, result.outcome to result.attempts)
    }

    @Test
    fun `gibt die Automatik auf, wenn der Modus abweichend bleibt`() {
        climate["SET_POINT_MODE"] = 1
        ccu.onWrite = { FakeCcu.Reply.IGNORE }

        val result = commander.activateAutomatic(thermostat)

        assertEquals(Outcome.NOT_CONFIRMED to 4, result.outcome to result.attempts)
    }

    @Test
    fun `wiederholt die Automatik auch bei offenem Fenster`() {
        climate["SET_POINT_MODE"] = 1
        climate["WINDOW_STATE"] = 1
        var sent = 0
        ccu.onWrite = { if (++sent == 1) FakeCcu.Reply.IGNORE else FakeCcu.Reply.APPLY }

        val result = commander.activateAutomatic(thermostat)

        assertEquals(Outcome.CONFIRMED to 2, result.outcome to result.attempts)
    }

    @Test
    fun `schreibt das Programm nach einem Timeout erneut`() {
        confirmedTransmission()
        val impatient =
            Thermostat(
                ccu.client(timeout = Duration.ofMillis(TIMEOUT_MILLIS / 3)),
                Generation.HOMEMATIC_IP,
                DEVICE,
            )
        var sent = 0
        ccu.onWrite = { if (++sent == 1) FakeCcu.Reply.TIMEOUT else FakeCcu.Reply.APPLY }

        val result = commander.writeSetbackProgram(impatient, 17.0)

        assertEquals(Outcome.CONFIRMED to 2, result.program.outcome to result.program.attempts)
    }

    @Test
    fun `schreibt das Programm bei Abweichung erneut`() {
        confirmedTransmission()
        var sent = 0
        ccu.onWrite = { if (++sent == 1) FakeCcu.Reply.IGNORE else FakeCcu.Reply.APPLY }

        val result = commander.writeSetbackProgram(thermostat, 17.0)

        assertEquals(Outcome.CONFIRMED to 2, result.program.outcome to result.program.attempts)
        assertEquals(Outcome.CONFIRMED, result.automaticIfProgramConfirmed?.outcome)
    }

    @Test
    fun `sendet keine Automatik, wenn das Programm nach allen Versuchen abweicht`() {
        confirmedTransmission()
        ccu.onWrite = { FakeCcu.Reply.IGNORE }

        val result = commander.writeSetbackProgram(thermostat, 17.0)

        assertEquals(Outcome.NOT_CONFIRMED to 4, result.program.outcome to result.program.attempts)
        assertEquals(7 * 13 * 2, result.program.lastState?.deviatingValues)
        assertNull(result.automaticIfProgramConfirmed)
        assertTrue(writes.none { it.params[1] == "CONTROL_MODE" })
    }

    @Test
    fun `wartet bei CONFIG_PENDING ab, ohne erneut zu schreiben, und bestätigt nicht`() {
        ccu.values["$DEVICE:0"] = mutableMapOf("CONFIG_PENDING" to true)

        val result = commander.writeSetbackProgram(thermostat, 17.0)

        assertEquals(Outcome.NOT_CONFIRMED to 1, result.program.outcome to result.program.attempts)
        assertEquals(true, result.program.lastState?.configPending)
        assertEquals(3, pauses.count { it == Duration.ofSeconds(30) })
        assertNull(result.automaticIfProgramConfirmed)
    }

    @Test
    fun `bestätigt das Programm, sobald CONFIG_PENDING endet`() {
        ccu.values["$DEVICE:0"] = mutableMapOf("CONFIG_PENDING" to true)
        val delivering =
            Commander(pause = { if (it == Duration.ofSeconds(30)) confirmedTransmission() })

        val result = delivering.writeSetbackProgram(thermostat, 17.0)

        assertEquals(Outcome.CONFIRMED to 1, result.program.outcome to result.program.attempts)
    }

    @Test
    fun `unbekanntes CONFIG_PENDING gilt nicht als bestätigt`() {
        val result = commander.writeSetbackProgram(thermostat, 17.0)

        assertEquals(Outcome.NOT_CONFIRMED, result.program.outcome)
        assertNull(result.automaticIfProgramConfirmed)
    }

    @Test
    fun `meldet die Automatik als gescheiterten Schritt, wenn nur sie fehlschlägt`() {
        confirmedTransmission()
        ccu.onWrite = { if (it.params[1] == "CONTROL_MODE") FakeCcu.Reply.FAULT else FakeCcu.Reply.APPLY }

        val result = commander.writeSetbackProgram(thermostat, 17.0)

        assertEquals(Outcome.CONFIRMED, result.program.outcome)
        assertEquals(Outcome.NOT_CONFIRMED, result.automaticIfProgramConfirmed?.outcome)
    }

    private fun confirmedTransmission() {
        ccu.values["$DEVICE:0"] = mutableMapOf("CONFIG_PENDING" to false)
    }

    @Test
    fun `Schaltpunkte liegen im 5-Minuten-Raster höchstens zwei Stunden auseinander`() {
        val gaps = (listOf(0) + SetbackProgram.endTimes).zipWithNext { from, to -> to - from }

        assertEquals(13, gaps.size)
        assertTrue(gaps.all { it in 1..120 && it % 5 == 0 })
    }

    @Test
    fun `falsches Passwort wird gemeldet`() {
        val denied = Thermostat(ccu.client("falsch"), Generation.HOMEMATIC_IP, DEVICE)

        assertFailsWith<XmlRpcException> { denied.status() }
    }

    @Test
    fun `nicht erreichbare OpenCCU wird gemeldet`() {
        val client = XmlRpcClient(URI("http://127.0.0.1:${ccu.port}/"), "test", "geheim")
        ccu.close()

        assertFailsWith<XmlRpcException> { client.call("getParamset", "$DEVICE:1", "VALUES") }
    }

    @Test
    fun `erkennt eine Änderung, auch über unbekannte Werte hinweg`() {
        val detector = ChangeDetector()
        val before = Status(17.0, 19.0, 0, 0, false, false, false, 2.9, -70, -70)

        assertNull(detector.observe(before))
        assertNull(detector.observe(before.copy(setPoint = null, mode = null)))
        assertEquals(Change(17.0, 21.0, 0, 0, false), detector.observe(before.copy(setPoint = 21.0)))
        assertNull(detector.observe(before.copy(setPoint = 21.0)))
    }

    @Test
    fun `rundet das Ende auf das Raster auf`() {
        assertEquals(end, roundUpToRaster(LocalDateTime.of(2027, 1, 10, 8, 1), 5))
        assertEquals(end, roundUpToRaster(end.minusSeconds(30), 5))
        assertEquals(start, roundUpToRaster(start, 5))
        assertEquals(start, roundDownToRaster(start.plusMinutes(4).plusSeconds(59), 5))
        assertEquals(start.plusMinutes(30), roundUpToRaster(start.plusSeconds(1), 30))
    }

    @Test
    fun `eine Uhrzeit in der Vergangenheit meint morgen`() {
        assertEquals(end, pointInTime("+5", start))
        assertEquals(end, pointInTime("08:05", start))
        assertEquals(start.plusDays(1).withHour(7), pointInTime("07:00", start))
    }

    @Test
    fun `ordnet Räumen Thermostate aus der Datei zu`() {
        val file = kotlin.io.path.createTempFile(suffix = ".properties").toFile()
        file.writeText("room.saal=HOMEMATIC_IP:$DEVICE, CLASSIC:OTHER\nport.HOMEMATIC_IP=${ccu.port}\n")
        val environment =
            mapOf(
                "THERMOSTAT_CONFIG" to file.path,
                "CCU_HOST" to "127.0.0.1",
                "CCU_USER" to "test",
                "CCU_PASSWORD" to "geheim",
            )

        val thermostats = Config.load(environment).thermostats("saal")

        assertEquals(listOf(Generation.HOMEMATIC_IP, Generation.CLASSIC), thermostats.map { it.generation })
        thermostats.first().status()
        assertEquals("$DEVICE:0", ccu.calls.first().params[0])
        file.delete()
    }
}
