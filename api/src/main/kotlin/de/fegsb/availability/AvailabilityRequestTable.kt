package de.fegsb.availability

import de.fegsb.area.AreaTable
import de.fegsb.core.db.AbstractTable
import de.fegsb.user.UserTable
import org.jetbrains.exposed.v1.core.ReferenceOption
import org.jetbrains.exposed.v1.datetime.datetime

object AvailabilityRequestTable : AbstractTable("availability_requests") {
    val areaId =
        reference("area_id", AreaTable, onDelete = ReferenceOption.CASCADE, onUpdate = ReferenceOption.RESTRICT)
    val title = varchar("title", 255)
    val deadline = datetime("deadline")
    val createdByUserId = reference(
        "created_by_user_id",
        UserTable,
        onDelete = ReferenceOption.SET_NULL,
        onUpdate = ReferenceOption.RESTRICT,
    ).nullable()
    val closedAt = datetime("closed_at").nullable()
}
