package app.nehemia.song

import kotlinx.serialization.Serializable

@Serializable
data class SongRequest(
    val title: String,
    val author: String? = null,
    val ccliNumber: String? = null,
    val originalKey: String,
)
