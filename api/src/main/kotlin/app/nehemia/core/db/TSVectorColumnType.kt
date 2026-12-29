package app.nehemia.core.db

import org.jetbrains.exposed.v1.core.ColumnType

class TSVectorColumnType : ColumnType<String>() {
    override fun sqlType(): String = "tsvector"

    override fun valueFromDB(value: Any): String = value.toString()

    override fun notNullValueToDB(value: String): Any = value
}
