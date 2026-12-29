package app.nehemia.song

import io.ktor.resources.*
import kotlin.uuid.Uuid

@Resource("/songs")
class Songs {
    @Resource("/{id}")
    class Song(val id: Uuid, val songs: Songs) {

        @Resource("/assets")
        class SongAssets(val song: Song)
    }
}
