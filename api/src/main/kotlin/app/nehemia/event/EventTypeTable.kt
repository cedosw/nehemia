package app.nehemia.event

import app.nehemia.core.db.AbstractTable

private const val COLOR_KEY_LENGTH = 20

object EventTypeTable : AbstractTable("event_types") {
    val name = varchar("name", EventTypeRequest.MAX_NAME_LENGTH)
    val color = enumerationByName("color", COLOR_KEY_LENGTH, EventTypeColor::class)
    val isDefault = bool("is_default")
    val isArchived = bool("is_archived")
}
