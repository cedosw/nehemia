package app.nehemia.availability

import app.nehemia.event.EventTable
import app.nehemia.person.PersonTable
import org.jetbrains.exposed.v1.core.ReferenceOption
import org.jetbrains.exposed.v1.core.Table

object AvailabilityTable : Table("availabilities") {
    val personId =
        reference("person_id", PersonTable, onDelete = ReferenceOption.CASCADE, onUpdate = ReferenceOption.RESTRICT)
    val eventId =
        reference("event_id", EventTable, onDelete = ReferenceOption.CASCADE, onUpdate = ReferenceOption.RESTRICT)
    val answer = enumerationByName<AvailabilityAnswer>("answer", 20)
    val comment = text("comment").nullable()

    override val primaryKey = PrimaryKey(personId, eventId)
}
