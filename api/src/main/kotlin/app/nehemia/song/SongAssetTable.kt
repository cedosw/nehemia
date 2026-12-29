package app.nehemia.song

import app.nehemia.core.db.AbstractTable
import kotlinx.serialization.json.Json
import org.jetbrains.exposed.v1.core.ReferenceOption
import org.jetbrains.exposed.v1.json.jsonb

object SongAssetTable : AbstractTable("song_assets") {
    val songId = reference("song_id", SongTable, onDelete = ReferenceOption.CASCADE)
    val assetType = enumerationByName<SongAssetType>("asset_type", 20)
    val version = integer("version")
    val storagePath = varchar("storage_path", 255)
    val metadata = jsonb<Map<String, String>>("metadata", Json.Default)
}
