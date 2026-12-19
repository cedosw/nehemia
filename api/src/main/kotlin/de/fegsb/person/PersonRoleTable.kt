package de.fegsb.person

import de.fegsb.area.RoleTable
import de.fegsb.core.db.AbstractTable
import org.jetbrains.exposed.v1.core.ReferenceOption

object PersonRoleTable : AbstractTable("person_roles") {
    val personId =
        reference("person_id", PersonTable, onDelete = ReferenceOption.CASCADE, onUpdate = ReferenceOption.RESTRICT)
    val roleId =
        reference("role_id", RoleTable, onDelete = ReferenceOption.RESTRICT, onUpdate = ReferenceOption.RESTRICT)

    init {
        uniqueIndex(personId, roleId)
    }
}
