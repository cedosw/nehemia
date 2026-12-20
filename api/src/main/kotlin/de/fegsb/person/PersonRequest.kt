package de.fegsb.person

import de.fegsb.core.InvalidRequestException
import kotlinx.datetime.LocalDate
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.JsonElement
import kotlin.uuid.Uuid

@Serializable
data class PersonRequest(
    val firstName: String,
    val lastName: String,
    val status: PersonStatus = PersonStatus.ACTIVE,
    val isMember: Boolean = false,
    val gender: Gender? = null,
    val title: String? = null,
    val birthdate: LocalDate? = null,
    val emailAddresses: List<String> = emptyList(),
    val phoneNumbers: List<String> = emptyList(),
    val attributes: Map<String, JsonElement> = emptyMap(),
    val addressId: Uuid? = null,
    val address: AddressRequest? = null,
) {
    fun validate() {
        if (firstName.isBlank()) throw InvalidRequestException("The first name must not be blank.")
        if (lastName.isBlank()) throw InvalidRequestException("The last name must not be blank.")
    }
}
