package app.nehemia.ministry

import app.nehemia.core.db.AbstractTable
import org.jetbrains.exposed.v1.core.ReferenceOption

object RoleTable : AbstractTable("roles") {
    val ministryId =
        reference(
            "ministry_id",
            MinistryTable,
            onDelete = ReferenceOption.RESTRICT,
            onUpdate = ReferenceOption.RESTRICT,
        )
    val name = varchar("name", 255)
    val mandatory = bool("mandatory").default(false)

    init {
        uniqueIndex(ministryId, name)
    }
}
