package app.nehemia.person

import app.nehemia.core.db.AbstractTable
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonElement
import org.jetbrains.exposed.v1.core.ReferenceOption
import org.jetbrains.exposed.v1.datetime.date
import org.jetbrains.exposed.v1.json.jsonb

object PersonTable : AbstractTable("persons") {
    val isPaused = bool("is_paused").default(false)
    val pausedUntil = date("paused_until").nullable()
    val isMember = bool("is_member")
    val gender = enumerationByName<Gender>("gender", 10).nullable()
    val title = varchar("title", 20).nullable()
    val firstName = varchar("first_name", 100)
    val lastName = varchar("last_name", 100)
    val birthdate = date("birthdate").nullable()
    val emailAddresses = jsonb<List<String>>("email_addresses", Json.Default)
    val phoneNumbers = jsonb<List<String>>("phone_numbers", Json.Default)
    val attributes = jsonb<Map<String, JsonElement>>("attributes", Json.Default)

    val addressId = reference(
        "address_id",
        AddressTable,
        onDelete = ReferenceOption.RESTRICT,
        onUpdate = ReferenceOption.CASCADE,
    ).nullable()
}
