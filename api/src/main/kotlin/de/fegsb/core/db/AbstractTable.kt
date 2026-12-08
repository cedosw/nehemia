package de.fegsb.core.db

import org.jetbrains.exposed.v1.core.dao.id.UuidTable
import org.jetbrains.exposed.v1.datetime.*

// Die Konsist-Regel "Tabellen sind Objekte" erkennt Tabellen an der abstrakten Basisklasse.
@Suppress("AbstractClassCanBeConcreteClass")
abstract class AbstractTable(name: String = "") : UuidTable(name) {
    val createdAt = datetime("created_at").defaultExpression(CurrentDateTime)
    val updatedAt = datetime("updated_at").defaultExpression(CurrentDateTime)
}
