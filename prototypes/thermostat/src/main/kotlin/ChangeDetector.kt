data class Change(
    val setPointBefore: Double,
    val setPointAfter: Double,
    val modeBefore: Int,
    val modeAfter: Int,
    val windowOpen: Boolean,
)

/**
 * Meldet jede Abweichung von Solltemperatur oder Modus. Ob jemand am Gerät gedreht hat, das Wochenprogramm
 * geschaltet hat oder der Partymodus endete, lässt sich an den Werten nicht unterscheiden.
 */
class ChangeDetector {
    private var setPoint: Double? = null
    private var mode: Int? = null

    fun observe(status: Status): Change? {
        val previousSetPoint = setPoint
        val previousMode = mode
        setPoint = status.setPoint ?: previousSetPoint
        mode = status.mode ?: previousMode
        val currentSetPoint = setPoint
        val currentMode = mode
        if (previousSetPoint == null || previousMode == null || currentSetPoint == null || currentMode == null) {
            return null
        }
        if (previousSetPoint == currentSetPoint && previousMode == currentMode) return null
        return Change(previousSetPoint, currentSetPoint, previousMode, currentMode, status.windowOpen)
    }
}
