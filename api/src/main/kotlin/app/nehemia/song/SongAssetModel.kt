package app.nehemia.song

import kotlinx.datetime.LocalDateTime
import kotlinx.serialization.Serializable
import kotlin.uuid.Uuid

@Serializable
data class SongAssetModel(
    val id: Uuid,
    val songId: Uuid,
    val assetType: SongAssetType,
    val version: Int,
    val storagePath: String,
    val metadata: Map<String, String>,
    val createdAt: LocalDateTime,
    val updatedAt: LocalDateTime,
)
