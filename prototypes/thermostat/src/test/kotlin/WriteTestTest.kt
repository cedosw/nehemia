import java.io.File
import java.time.Duration
import kotlin.test.AfterTest
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue

class WriteTestTest {
    private val ccu = FakeCcu()
    private val file = File.createTempFile("schreibtest", "").apply { delete() }
    private val log = mutableListOf<String>()
    private val thermostat = Thermostat(ccu.client(), Generation.HOMEMATIC_IP, "A")
    private val sent get() = ccu.calls.filter { it.method == "setValue" }.map { it.params[2] }
    private val setPoint get() = ccu.values["A:1"]!!["SET_POINT_TEMPERATURE"]

    init {
        ccu.values["A:0"] = mutableMapOf("UNREACH" to false)
        ccu.values["A:1"] = mutableMapOf("SET_POINT_TEMPERATURE" to 19.5, "SET_POINT_MODE" to 1)
    }

    @AfterTest
    fun close() {
        ccu.close()
        file.delete()
    }

    private fun advance(pause: (Duration) -> Unit = {}) =
        WriteTest(file, Commander(pause = pause)) { log += it }.advance("T1", "A", thermostat)

    private fun advanceUntilPowerLoss() {
        runCatching { advance { error("Strom weg") } }
    }

    @Test
    fun `ändert und stellt zurück, auch nach Neustart nur einmal`() {
        advance()
        advance()
        assertEquals(listOf<Any?>(20.5, 19.5), sent)
    }

    @Test
    fun `stellt nach Abbruch mitten im Test den alten Wert wieder her`() {
        advanceUntilPowerLoss()
        assertEquals<Any?>(20.5, setPoint)
        advance()
        advance()
        assertEquals<Any?>(19.5, setPoint)
        assertEquals(listOf<Any?>(20.5, 19.5), sent)
    }

    @Test
    fun `lässt eine fremde Änderung nach Abbruch stehen`() {
        advanceUntilPowerLoss()
        ccu.values["A:1"]!!["SET_POINT_TEMPERATURE"] = 23.0
        advance()
        advance()
        assertEquals(listOf<Any?>(20.5), sent)
    }

    @Test
    fun `versucht fehlgeschlagenes Zurückstellen in der nächsten Runde erneut`() {
        ccu.onWrite = { if (it.params[2] == 19.5) FakeCcu.Reply.FAULT else FakeCcu.Reply.APPLY }
        advance()
        assertTrue(log.last().contains("NICHT bestätigt"))
        ccu.onWrite = { FakeCcu.Reply.APPLY }
        advance()
        assertEquals<Any?>(19.5, setPoint)
    }

    @Test
    fun `sendet nichts ohne Werte, bei offenem Fenster oder im Partymodus`() {
        ccu.values["A:1"]!!["WINDOW_STATE"] = 1
        advance()
        ccu.values["A:1"]!!["WINDOW_STATE"] = 0
        ccu.values["A:1"]!!["SET_POINT_MODE"] = 2
        advance()
        ccu.values["A:0"]!!.clear()
        ccu.values["A:1"]!!.clear()
        advance()
        assertEquals(emptyList<Any?>(), sent)
    }
}
