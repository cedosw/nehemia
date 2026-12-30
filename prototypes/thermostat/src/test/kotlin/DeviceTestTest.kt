import java.io.File
import java.time.Duration
import java.time.LocalDateTime
import kotlin.test.AfterTest
import kotlin.test.BeforeTest
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertTrue

class DeviceTestTest {
    private val ccu = FakeCcu()
    private val file = File.createTempFile("geraetetest", "").apply { delete() }
    private val log = mutableListOf<String>()
    private val devices = listOf("A", "B")
    private val oldProgram = SetbackProgram.parameters(Generation.HOMEMATIC_IP, 19.0, List(12) { 60 * (it + 1) } + 1440)
    private var now = LocalDateTime.of(2026, 12, 30, 17, 2)
    private var starts = 1
    private var test = start()

    @BeforeTest
    fun prepare() {
        devices.forEach {
            ccu.values["$it:0"] = mutableMapOf("UNREACH" to false, "CONFIG_PENDING" to false)
            ccu.values["$it:1"] =
                mutableMapOf("SET_POINT_TEMPERATURE" to 21.5, "SET_POINT_MODE" to MODE_MANUAL, "ACTIVE_PROFILE" to 2)
            ccu.master["$it:0"] = mutableMapOf("GLOBAL_BUTTON_LOCK" to (it == "A"))
            ccu.master["$it:1"] = oldProgram.toMutableMap()
        }
    }

    @AfterTest
    fun close() {
        ccu.close()
        file.delete()
    }

    private fun start() =
        DeviceTest(
            file,
            starts,
            Commander(pause = { now += it }),
            { now },
            { Thermostat(ccu.client(), Generation.HOMEMATIC_IP, it) },
        ) { log += it }

    private fun restart() {
        starts++
        test = start()
    }

    private fun tickUntil(step: Step) {
        repeat(200) {
            if (test.step == step) return
            test.tick(devices, clockTrusted = true)
            now += Duration.ofMinutes(1)
        }
        error("$step nicht erreicht, steht auf ${test.step}:\n${log.joinToString("\n")}")
    }

    private fun assertRestored() {
        devices.forEach {
            assertEquals<Map<String, Any>>(oldProgram, ccu.master["$it:1"]!!)
            assertEquals<Any?>(21.5, ccu.values["$it:1"]!!["SET_POINT_TEMPERATURE"])
            assertEquals<Any?>(MODE_MANUAL, ccu.values["$it:1"]!!["SET_POINT_MODE"])
            assertEquals<Any?>(2, ccu.values["$it:1"]!!["ACTIVE_PROFILE"])
        }
    }

    private fun logged(text: String) = log.count { text in it }

    @Test
    fun `läuft mit Ausschalten ganz durch und stellt alles wieder her`() {
        tickUntil(Step.READY)
        assertEquals(1, logged("Bediensperre EIN"))
        assertEquals(2, logged(": KLAPPT ("))
        assertEquals(2, logged("senkt NICHT selbst ab"))
        restart()
        tickUntil(Step.POWER_OFF)
        assertEquals(1, logged("JETZT HERUNTERFAHREN"))
        devices.forEach { ccu.values["$it:1"]!!["SET_POINT_TEMPERATURE"] = 17.0 }
        now += Duration.ofMinutes(60)
        restart()
        tickUntil(Step.DONE)
        assertEquals(1, logged("Raspberry Pi war aus"))
        assertEquals(2, logged("Nach dem Ausschalten: abgesenkt"))
        assertRestored()
    }

    @Test
    fun `ohne Neustart beginnt Teil 2 nicht und nach einem Tag wird zurückgestellt`() {
        tickUntil(Step.READY)
        repeat(3) { test.tick(devices, clockTrusted = true) }
        assertEquals(Step.READY, test.step)
        now += Duration.ofHours(25)
        tickUntil(Step.DONE)
        assertRestored()
    }

    @Test
    fun `bleibt der Raspberry Pi an, zählt Teil 2 nicht`() {
        tickUntil(Step.READY)
        restart()
        tickUntil(Step.DONE)
        assertEquals(1, logged("ZÄHLT NICHT"))
        assertRestored()
    }

    @Test
    fun `übersteht in jedem Schritt einen Neustart`() {
        val seen = mutableSetOf<Step>()
        repeat(400) {
            if (test.step == Step.DONE) return@repeat
            if (seen.add(test.step)) restart()
            test.tick(devices, clockTrusted = true)
            now += Duration.ofMinutes(1)
        }
        assertEquals(Step.DONE, test.step)
        assertRestored()
    }

    @Test
    fun `stellt nach dauernden Fehlern zurück, sobald der Funk wieder geht`() {
        tickUntil(Step.EXTEND)
        ccu.onWrite = { FakeCcu.Reply.FAULT }
        tickUntil(Step.RESTORE)
        repeat(3) { test.tick(devices, clockTrusted = true) }
        ccu.onWrite = { FakeCcu.Reply.APPLY }
        tickUntil(Step.DONE)
        assertRestored()
    }

    @Test
    fun `wartet auf eine gestellte Uhr und auf Werte`() {
        test.tick(devices, clockTrusted = false)
        ccu.values["B:0"]!!.clear()
        test.tick(devices, clockTrusted = true)
        assertEquals(Step.SAVE, test.step)
        assertFalse(ccu.calls.any { it.method != "getParamset" })
    }

    @Test
    fun `beginnt Teil 2 nicht kurz vor Mitternacht`() {
        tickUntil(Step.READY)
        now = now.withHour(23)
        restart()
        test.tick(devices, clockTrusted = true)
        now += Duration.ofHours(8)
        test.tick(devices, clockTrusted = true)
        assertEquals(Step.READY, test.step)
    }

    @Test
    fun `Schaltpunkt steht allein und das Programm hat 13 Abschnitte im Raster`() {
        for (switchPoint in 30..1410 step 5) {
            val times = SetbackProgram.endTimesAround(switchPoint, 45)
            assertEquals(13, times.size)
            assertEquals(times.sorted(), times)
            assertEquals(1440, times.last())
            assertEquals(listOf(switchPoint), times.filter { it < 1440 && it in switchPoint - 45..switchPoint + 45 })
            assertTrue(times.all { it % 5 == 0 })
        }
    }
}
