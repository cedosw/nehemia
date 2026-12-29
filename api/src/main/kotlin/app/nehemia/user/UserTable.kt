package app.nehemia.user

import app.nehemia.core.db.AbstractTable
import app.nehemia.person.PersonTable
import org.jetbrains.exposed.v1.core.ReferenceOption

object UserTable : AbstractTable("users") {
    val keycloakId = uuid("keycloak_id").nullable().uniqueIndex()
    val personId = reference("person_id", PersonTable, onDelete = ReferenceOption.RESTRICT)
    val email = varchar("email", 255)
    val status = enumerationByName<UserStatus>("status", 20)
}
