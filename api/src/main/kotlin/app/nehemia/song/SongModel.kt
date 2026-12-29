package app.nehemia.song

import kotlinx.datetime.LocalDateTime
import kotlinx.serialization.Serializable
import kotlin.uuid.Uuid

@Serializable
data class SongModel(
    val id: Uuid,
    val title: String,
    val author: String?,
    val ccliNumber: String?,
    val originalKey: String,

    val createdAt: LocalDateTime,
    val updatedAt: LocalDateTime,

    val songAssets: List<SongAssetModel> = emptyList(),
)
