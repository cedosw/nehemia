package app.nehemia.event

import app.nehemia.ministry.RoleTable
import app.nehemia.person.PersonTable
import org.jetbrains.exposed.v1.core.ReferenceOption
import org.jetbrains.exposed.v1.core.Table

object EventAssignmentTable : Table("event_assignments") {
    val eventId =
        reference("event_id", EventTable, onDelete = ReferenceOption.CASCADE, onUpdate = ReferenceOption.RESTRICT)
    val personId =
        reference("person_id", PersonTable, onDelete = ReferenceOption.CASCADE, onUpdate = ReferenceOption.RESTRICT)
    val roleId =
        reference("role_id", RoleTable, onDelete = ReferenceOption.RESTRICT, onUpdate = ReferenceOption.RESTRICT)

    override val primaryKey = PrimaryKey(eventId, personId, roleId)
}
