package app.nehemia.media

import app.nehemia.core.db.AbstractTable
import kotlinx.serialization.json.Json
import org.jetbrains.exposed.v1.json.jsonb

object MediaAssetTable : AbstractTable("media_assets") {
    val storagePath = varchar("storage_path", 255)
    val fileName = varchar("file_name", 255)
    val mimeType = varchar("mime_type", 100)
    val fileSize = long("file_size")
    val folder = varchar("folder", 255).nullable()
    val tags = jsonb<List<String>>("tags", Json.Default)
}
