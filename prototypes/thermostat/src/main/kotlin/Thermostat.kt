import java.time.LocalDateTime
import java.time.format.DateTimeFormatter
import java.time.temporal.ChronoUnit

const val MODE_AUTOMATIC = 0
const val MODE_MANUAL = 1
const val MODE_PARTY = 2

enum class Generation(
    val defaultPort: Int,
    val climateChannel: Int,
    val setPointKey: String,
    val modeKey: String,
    val lowBatteryKey: String,
    val batteryVoltageKey: String,
    val partyRasterMinutes: Int,
) {
    HOMEMATIC_IP(2010, 1, "SET_POINT_TEMPERATURE", "SET_POINT_MODE", "LOW_BAT", "OPERATING_VOLTAGE", 5),

    /** Nach Recherche #144 für HM-CC-RT-DN, an keinem Gerät getestet. */
    CLASSIC(2001, 4, "SET_TEMPERATURE", "CONTROL_MODE", "LOWBAT", "BATTERY_STATE", 30),
}

data class Status(
    val setPoint: Double?,
    val actual: Double?,
    val mode: Int?,
    val windowState: Int?,
    val unreachable: Boolean?,
    val configPending: Boolean?,
    val lowBattery: Boolean?,
    val batteryVoltage: Double?,
    val rssiDevice: Int?,
    val rssiPeer: Int?,
) {
    val windowOpen get() = windowState == 1
}

class Thermostat(
    private val client: XmlRpcClient,
    val generation: Generation,
    private val address: String,
) {
    private val climateAddress = "$address:${generation.climateChannel}"

    fun status(): Status {
        val maintenance = values("$address:0")
        val climate = values(climateAddress)
        val batteryChannel = if (generation == Generation.CLASSIC) climate else maintenance
        return Status(
            setPoint = climate.number(generation.setPointKey),
            actual = climate.number("ACTUAL_TEMPERATURE"),
            mode = climate.number(generation.modeKey)?.toInt(),
            windowState = climate.number("WINDOW_STATE")?.toInt(),
            unreachable = maintenance["UNREACH"] as? Boolean,
            configPending = maintenance["CONFIG_PENDING"] as? Boolean,
            lowBattery = maintenance[generation.lowBatteryKey] as? Boolean,
            batteryVoltage = batteryChannel.number(generation.batteryVoltageKey),
            rssiDevice = maintenance.number("RSSI_DEVICE")?.toInt(),
            rssiPeer = maintenance.number("RSSI_PEER")?.toInt(),
        )
    }

    fun sendSetPoint(temperature: Double) {
        client.call("setValue", climateAddress, generation.setPointKey, temperature)
    }

    fun sendParty(
        temperature: Double,
        start: LocalDateTime,
        end: LocalDateTime,
    ) {
        val values: Map<String, Any> =
            when (generation) {
                Generation.HOMEMATIC_IP ->
                    mapOf(
                        "CONTROL_MODE" to MODE_PARTY,
                        "SET_POINT_TEMPERATURE" to temperature,
                        "PARTY_TIME_START" to start.format(PARTY_TIME),
                        "PARTY_TIME_END" to end.format(PARTY_TIME),
                    )
                Generation.CLASSIC ->
                    mapOf("PARTY_MODE_SUBMIT" to "$temperature,${classicTime(start)},${classicTime(end)}")
            }
        client.call("putParamset", climateAddress, "VALUES", values)
    }

    fun activateAutomatic() {
        when (generation) {
            Generation.HOMEMATIC_IP -> client.call("setValue", climateAddress, "CONTROL_MODE", MODE_AUTOMATIC)
            Generation.CLASSIC -> client.call("setValue", climateAddress, "AUTO_MODE", true)
        }
    }

    fun writeSetbackProgram(temperature: Double) {
        val program = SetbackProgram.parameters(generation, temperature)
        when (generation) {
            Generation.HOMEMATIC_IP -> {
                client.call("putParamset", climateAddress, "MASTER", program)
                client.call("setValue", climateAddress, "ACTIVE_PROFILE", 1)
            }
            Generation.CLASSIC -> client.call("putParamset", address, "MASTER", program)
        }
        activateAutomatic()
    }

    private fun values(channelAddress: String): Map<*, *> =
        client.call("getParamset", channelAddress, "VALUES") as? Map<*, *>
            ?: throw XmlRpcException("getParamset: unerwartete Antwort")

    private fun Map<*, *>.number(key: String): Double? = (this[key] as? Number)?.toDouble()

    private fun classicTime(time: LocalDateTime) =
        "${time.hour * 60 + time.minute},${time.dayOfMonth},${time.monthValue},${time.year % 100}"

    private companion object {
        val PARTY_TIME: DateTimeFormatter = DateTimeFormatter.ofPattern("yyyy_MM_dd HH:mm")
    }
}

fun roundUpToRaster(
    time: LocalDateTime,
    rasterMinutes: Int,
): LocalDateTime {
    val roundedDown = roundDownToRaster(time, rasterMinutes)
    return if (roundedDown == time) time else roundedDown.plusMinutes(rasterMinutes.toLong())
}

fun roundDownToRaster(
    time: LocalDateTime,
    rasterMinutes: Int,
): LocalDateTime {
    val wholeMinute = time.truncatedTo(ChronoUnit.MINUTES)
    return wholeMinute.minusMinutes(((wholeMinute.hour * 60 + wholeMinute.minute) % rasterMinutes).toLong())
}
