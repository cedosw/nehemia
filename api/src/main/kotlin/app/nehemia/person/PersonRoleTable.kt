package app.nehemia.person

import app.nehemia.ministry.RoleTable
import org.jetbrains.exposed.v1.core.ReferenceOption
import org.jetbrains.exposed.v1.core.Table

object PersonRoleTable : Table("person_roles") {
    val personId =
        reference("person_id", PersonTable, onDelete = ReferenceOption.CASCADE, onUpdate = ReferenceOption.RESTRICT)
    val roleId =
        reference("role_id", RoleTable, onDelete = ReferenceOption.RESTRICT, onUpdate = ReferenceOption.RESTRICT)

    override val primaryKey = PrimaryKey(personId, roleId)
}
