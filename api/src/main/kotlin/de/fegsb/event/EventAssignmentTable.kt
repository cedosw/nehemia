package de.fegsb.event

import de.fegsb.area.RoleTable
import de.fegsb.core.db.AbstractTable
import de.fegsb.user.UserTable
import org.jetbrains.exposed.v1.core.ReferenceOption
import kotlin.uuid.ExperimentalUuidApi

@OptIn(ExperimentalUuidApi::class)
object EventAssignmentTable : AbstractTable("event_assignements") {
    val eventId = reference("event_id", EventTable, onDelete = ReferenceOption.CASCADE)
    val userId = reference("user_id", UserTable, onDelete = ReferenceOption.CASCADE)
    val roleId = reference("role_id", RoleTable, onDelete = ReferenceOption.RESTRICT)
    val status = enumerationByName<EventAssignmentStatus>("status", 20).default(EventAssignmentStatus.UNCONFIRMED)
}
