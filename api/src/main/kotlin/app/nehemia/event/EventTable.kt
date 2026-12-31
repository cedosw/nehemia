package app.nehemia.event

import app.nehemia.core.db.AbstractTable
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonElement
import org.jetbrains.exposed.v1.core.ReferenceOption
import org.jetbrains.exposed.v1.datetime.datetime
import org.jetbrains.exposed.v1.json.jsonb

object EventTable : AbstractTable("events") {
    val eventTypeId =
        reference(
            "event_type_id",
            EventTypeTable,
            onDelete = ReferenceOption.RESTRICT,
            onUpdate = ReferenceOption.RESTRICT,
        )
    val startTime = datetime("start_time")
    val endTime = datetime("end_time")
    val name = varchar("name", 100).nullable()
    val location = varchar("location", 100).nullable()
    val description = text("description").nullable()
    val sequence = jsonb<Map<String, JsonElement>>("sequence", Json.Default).nullable()
}
