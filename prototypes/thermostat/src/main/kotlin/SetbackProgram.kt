import kotlin.math.roundToInt

/** Alle Abschnitte auf Absenktemperatur, damit nach dem Partymodus bald ein Schaltpunkt folgt (#150). */
object SetbackProgram {
    private const val SECTIONS = 13
    private const val MINUTES_PER_DAY = 1440
    private val DAYS = listOf("MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY", "SUNDAY")

    val endTimes: List<Int> =
        (1..SECTIONS).map { section -> (MINUTES_PER_DAY.toDouble() * section / SECTIONS / 5).roundToInt() * 5 }

    fun parameters(
        generation: Generation,
        temperature: Double,
    ): Map<String, Any> {
        val prefix = if (generation == Generation.HOMEMATIC_IP) "P1_" else ""
        return buildMap {
            for (day in DAYS) {
                endTimes.forEachIndexed { index, endTime ->
                    put("${prefix}ENDTIME_${day}_${index + 1}", endTime)
                    put("${prefix}TEMPERATURE_${day}_${index + 1}", temperature)
                }
            }
        }
    }
}
