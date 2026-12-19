package de.fegsb.availability

fun interface AvailabilityRequestStartedListener {
    fun onStarted(request: AvailabilityRequestModel)
}
