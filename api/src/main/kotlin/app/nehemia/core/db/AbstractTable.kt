package app.nehemia.core.db

import org.jetbrains.exposed.v1.core.dao.id.UuidTable
import org.jetbrains.exposed.v1.datetime.*

// Die Konsist-Regel "…Table ist ein object, das von AbstractTable erbt" braucht die abstrakte Basisklasse.
@Suppress("AbstractClassCanBeConcreteClass")
abstract class AbstractTable(name: String = "") : UuidTable(name) {
    val createdAt = datetime("created_at").defaultExpression(CurrentDateTime)
    val updatedAt = datetime("updated_at").defaultExpression(CurrentDateTime)
}
