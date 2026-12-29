package app.nehemia.user

import app.nehemia.core.db.AbstractTable
import app.nehemia.ministry.MinistryTable
import org.jetbrains.exposed.v1.core.ReferenceOption

object PlanningPermissionTable : AbstractTable("planning_permissions") {
    val userId =
        reference("user_id", UserTable, onDelete = ReferenceOption.CASCADE, onUpdate = ReferenceOption.RESTRICT)
    val ministryId =
        reference("ministry_id", MinistryTable, onDelete = ReferenceOption.CASCADE, onUpdate = ReferenceOption.RESTRICT)

    init {
        uniqueIndex(userId, ministryId)
    }
}
