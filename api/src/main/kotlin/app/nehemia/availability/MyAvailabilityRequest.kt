package app.nehemia.availability

import kotlinx.serialization.Serializable

@Serializable
data class MyAvailabilityRequest(val answer: AvailabilityAnswer, val comment: String? = null)
