package de.fegsb.area

import de.fegsb.core.db.AbstractTable

object AreaTable : AbstractTable("areas") {
    val name = varchar("name", 255).uniqueIndex()
}
