package de.fegsb.area

import de.fegsb.core.db.AbstractTable
import org.jetbrains.exposed.v1.core.ReferenceOption

object RoleTable : AbstractTable("roles") {
    val areaId =
        reference("area_id", AreaTable, onDelete = ReferenceOption.RESTRICT, onUpdate = ReferenceOption.RESTRICT)
    val name = varchar("name", 255)
    val mandatory = bool("mandatory").default(false)

    init {
        uniqueIndex(areaId, name)
    }
}
