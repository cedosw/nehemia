package app.nehemia.person

import kotlinx.serialization.Serializable

@Serializable
data class AddressRequest(
    val street: String,
    val streetNo: String,
    val zipCode: String,
    val city: String,
    val countryCode: String,
)
