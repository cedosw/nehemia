package de.fegsb.event

import de.fegsb.area.RoleTable
import de.fegsb.core.db.AbstractTable
import de.fegsb.person.PersonTable
import org.jetbrains.exposed.v1.core.ReferenceOption
import kotlin.uuid.ExperimentalUuidApi

@OptIn(ExperimentalUuidApi::class)
object EventAssignmentTable : AbstractTable("event_assignments") {
    val eventId =
        reference("event_id", EventTable, onDelete = ReferenceOption.CASCADE, onUpdate = ReferenceOption.RESTRICT)
    val personId =
        reference("person_id", PersonTable, onDelete = ReferenceOption.CASCADE, onUpdate = ReferenceOption.RESTRICT)
    val roleId =
        reference("role_id", RoleTable, onDelete = ReferenceOption.RESTRICT, onUpdate = ReferenceOption.RESTRICT)

    init {
        uniqueIndex(eventId, personId, roleId)
    }
}
