package app.nehemia.availability

enum class AvailabilityResponseStatus {
    COMPLETE,
    INCOMPLETE,
    NONE,
    ;

    companion object {
        fun of(answeredEventCount: Int, eventCount: Int): AvailabilityResponseStatus = when {
            answeredEventCount == 0 -> NONE
            answeredEventCount >= eventCount -> COMPLETE
            else -> INCOMPLETE
        }
    }
}
