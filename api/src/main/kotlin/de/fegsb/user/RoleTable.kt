package de.fegsb.user

import de.fegsb.core.db.AbstractTable

object RoleTable : AbstractTable("roles") {
    val role = varchar("role", 255)
    val category = varchar("category", 255)
}
