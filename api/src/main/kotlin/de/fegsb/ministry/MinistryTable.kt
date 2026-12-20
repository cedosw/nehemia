package de.fegsb.ministry

import de.fegsb.core.db.AbstractTable

object MinistryTable : AbstractTable("ministries") {
    val name = varchar("name", 255).uniqueIndex()
}
