package app.nehemia.availability

fun interface AvailabilityRequestStartedListener {
    fun onStarted(request: AvailabilityRequestModel)
}
