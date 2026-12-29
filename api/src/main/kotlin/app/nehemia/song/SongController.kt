package app.nehemia.song

import app.nehemia.core.Controller
import app.nehemia.core.EntityNotFoundException
import app.nehemia.core.describeJson
import io.ktor.http.*
import io.ktor.server.request.*
import io.ktor.server.resources.*
import io.ktor.server.response.*
import io.ktor.server.routing.Route
import io.ktor.utils.io.ExperimentalKtorApi
import org.koin.core.component.KoinComponent

@OptIn(ExperimentalKtorApi::class)
class SongController(private val songRepository: SongRepository) :
    KoinComponent,
    Controller {
    override fun registerRoutes(route: Route) {
        route.apply {
            get<Songs> {
                val songList = songRepository.findAll()
                call.respond(songList)
            }.describeJson<List<SongModel>>("listSongs")

            get<Songs.Song> { song ->
                val foundSong = songRepository.findById(song.id)

                call.respond(foundSong ?: throw EntityNotFoundException("Song", song.id))
            }.describeJson<SongModel>("getSong", HttpStatusCode.NotFound)

            post<Songs> {
                val createSongRequest = call.receive<SongRequest>()
                val createdSong = songRepository.create(createSongRequest)
                call.respond(createdSong)
            }.describeJson<SongRequest, SongModel>("createSong")

            put<Songs.Song> { song ->
                val updateSongRequest = call.receive<SongRequest>()
                val updatedSong = songRepository.update(song.id, updateSongRequest)
                call.respond(updatedSong)
            }.describeJson<SongRequest, SongModel>("updateSong", HttpStatusCode.NotFound)

            delete<Songs.Song> { song ->
                val isDeleted = songRepository.deleteById(song.id)

                call.respond(mapOf("isDeleted" to isDeleted))
            }.describeJson<Map<String, Boolean>>("deleteSong")
        }
    }
}
