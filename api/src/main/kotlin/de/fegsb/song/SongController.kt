package de.fegsb.song

import de.fegsb.core.Controller
import io.ktor.http.*
import io.ktor.server.request.*
import io.ktor.server.resources.*
import io.ktor.server.response.*
import io.ktor.server.routing.Route
import org.koin.core.component.KoinComponent

class SongController(private val songRepository: SongRepository) :
    KoinComponent,
    Controller {
    override fun registerRoutes(route: Route) {
        route.apply {
            get<Songs> {
                val songList = songRepository.findAll()
                call.respond(songList)
            }

            get<Songs.Song> { song ->
                val foundSong = songRepository.findById(song.id)

                foundSong?.let {
                    call.respond(foundSong)
                } ?: call.respond(HttpStatusCode.NotFound)
            }

            post<Songs> {
                val createSongRequest = call.receive<SongRequest>()
                val createdSong = songRepository.create(createSongRequest)
                call.respond(createdSong)
            }

            put<Songs.Song> { song ->
                val updateSongRequest = call.receive<SongRequest>()
                val updatedSong = songRepository.update(song.id, updateSongRequest)
                call.respond(updatedSong)
            }

            delete<Songs.Song> { song ->
                val isDeleted = songRepository.deleteById(song.id)

                call.respond(mapOf("isDeleted" to isDeleted))
            }
        }
    }
}
