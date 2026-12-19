package de.fegsb.user

import de.fegsb.core.db.AbstractTable
import de.fegsb.person.PersonTable
import org.jetbrains.exposed.v1.core.ReferenceOption

object UserTable : AbstractTable("users") {
    val keycloakId = uuid("keycloak_id").nullable().uniqueIndex()
    val personId = reference("person_id", PersonTable, onDelete = ReferenceOption.RESTRICT)
    val email = varchar("email", 255)
    val status = enumerationByName<UserStatus>("status", 20)
}
