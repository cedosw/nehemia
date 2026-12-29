package app.nehemia.ministry

import app.nehemia.core.db.AbstractTable

object MinistryTable : AbstractTable("ministries") {
    val name = varchar("name", 255).uniqueIndex()
}
