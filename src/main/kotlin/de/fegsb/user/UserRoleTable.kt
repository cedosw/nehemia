package de.fegsb.user

import org.jetbrains.exposed.v1.core.ReferenceOption
import org.jetbrains.exposed.v1.core.Table

object UserRoleTable : Table("user_roles") {
    val userId = reference("person_id", UserTable, onDelete = ReferenceOption.CASCADE)
    val roleId = reference("role_id", RoleTable, onDelete = ReferenceOption.CASCADE)


    override val primaryKey = PrimaryKey(userId, roleId)
}
