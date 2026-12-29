package app.nehemia.user

import app.nehemia.core.db.AbstractTable
import org.jetbrains.exposed.v1.core.ReferenceOption

object AdministrationPermissionTable : AbstractTable("administration_permissions") {
    val userId =
        reference("user_id", UserTable, onDelete = ReferenceOption.CASCADE, onUpdate = ReferenceOption.RESTRICT)
            .uniqueIndex()
}
