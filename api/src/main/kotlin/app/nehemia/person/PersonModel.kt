package app.nehemia.person

import kotlinx.datetime.LocalDate
import kotlinx.datetime.LocalDateTime
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.JsonElement
import kotlin.uuid.Uuid

@Serializable
data class PersonModel(
    val id: Uuid,
    val pause: PersonPauseModel?,
    val isMember: Boolean,
    val gender: Gender?,
    val title: String?,
    val firstName: String,
    val lastName: String,
    val birthdate: LocalDate?,
    val emailAddresses: List<String>,
    val phoneNumbers: List<String>,
    val attributes: Map<String, JsonElement>,
    val createdAt: LocalDateTime,
    val updatedAt: LocalDateTime,
    val address: AddressModel?,
    val roles: List<PersonRoleModel>,
)
