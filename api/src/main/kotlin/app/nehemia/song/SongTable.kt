package app.nehemia.song

import app.nehemia.core.db.AbstractTable
import app.nehemia.core.db.TSVectorColumnType

object SongTable : AbstractTable("songs") {
    val ccliNumber = varchar("ccli_number", 50).nullable()
    val title = varchar("title", 100)
    val author = varchar("author", 255).nullable()
    val originalKey = varchar("original_key", 5)
    val searchContent = registerColumn<String>("search_vector", TSVectorColumnType()).nullable()
}
