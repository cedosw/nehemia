package app.nehemia.person

import kotlinx.serialization.Serializable
import kotlin.uuid.Uuid

@Serializable
data class AddressModel(
    val id: Uuid,
    val street: String,
    val streetNo: String,
    val zipCode: String,
    val city: String,
    val countryCode: String,
)
