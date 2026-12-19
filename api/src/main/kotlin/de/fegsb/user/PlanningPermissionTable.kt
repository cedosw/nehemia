package de.fegsb.user

import de.fegsb.area.AreaTable
import de.fegsb.core.db.AbstractTable
import org.jetbrains.exposed.v1.core.ReferenceOption

object PlanningPermissionTable : AbstractTable("planning_permissions") {
    val userId =
        reference("user_id", UserTable, onDelete = ReferenceOption.CASCADE, onUpdate = ReferenceOption.RESTRICT)
    val areaId =
        reference("area_id", AreaTable, onDelete = ReferenceOption.CASCADE, onUpdate = ReferenceOption.RESTRICT)

    init {
        uniqueIndex(userId, areaId)
    }
}
