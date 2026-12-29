package app.nehemia.song

import app.nehemia.testApp
import app.nehemia.testclasses.BaseTest
import io.ktor.client.call.*
import io.ktor.client.plugins.resources.*
import io.ktor.client.request.*
import io.ktor.http.*
import org.junit.Test
import strikt.api.expectThat
import strikt.assertions.hasSize
import strikt.assertions.isEqualTo
import kotlin.random.Random
import kotlin.uuid.Uuid

@OptIn(kotlin.uuid.ExperimentalUuidApi::class)
class SongControllerIntegrationTest : BaseTest() {

    @Test
    fun shouldGetSongList() = testApp {
        val initialSize = httpClient.get(Songs()).body<List<SongModel>>().size

        val songCount = 3

        repeat(songCount) {
            httpClient.post(Songs()) { setBody(randomSongRequest()) }
        }

        httpClient.get(Songs())
            .apply {
                expectThat(status).isEqualTo(HttpStatusCode.OK)
                expectThat(body<List<SongModel>>()).hasSize(initialSize + songCount)
            }
    }

    @Test
    fun shouldCreateSong() = testApp {
        val songRequest = randomSongRequest()

        httpClient.post(Songs()) { setBody(songRequest) }
            .apply {
                expectThat(status).isEqualTo(HttpStatusCode.OK)
                expectThat(body<SongModel>()) {
                    get { title }.isEqualTo(songRequest.title)
                    get { author }.isEqualTo(songRequest.author)
                    get { ccliNumber }.isEqualTo(songRequest.ccliNumber)
                    get { originalKey }.isEqualTo(songRequest.originalKey)
                }
            }
    }

    @Test
    fun shouldUpdateSong() = testApp {
        val createSongRequest = randomSongRequest()
        val createdSong = httpClient.post(Songs()) { setBody(createSongRequest) }.body<SongModel>()

        val updateSongRequest = createSongRequest.copy(
            title = faker.book().title(), // Just generating random strings
            author = faker.name().fullName(),
            ccliNumber = Random.nextLong(100000L, 999999L).toString(),
            originalKey = "G",
        )

        httpClient.put(Songs.Song(createdSong.id, Songs())) { setBody(updateSongRequest) }
            .apply {
                expectThat(status).isEqualTo(HttpStatusCode.OK)
                expectThat(body<SongModel>()) {
                    get { title }.isEqualTo(updateSongRequest.title)
                    get { author }.isEqualTo(updateSongRequest.author)
                    get { ccliNumber }.isEqualTo(updateSongRequest.ccliNumber)
                    get { originalKey }.isEqualTo(updateSongRequest.originalKey)
                }
            }
    }

    @Test
    fun shouldDeleteSong() = testApp {
        val createdSong = httpClient.post(Songs()) { setBody(randomSongRequest()) }.body<SongModel>()

        httpClient.get(Songs.Song(createdSong.id, Songs()))
            .apply {
                expectThat(status).isEqualTo(HttpStatusCode.OK)
            }

        httpClient.delete(Songs.Song(createdSong.id, Songs()))
            .apply {
                expectThat(status).isEqualTo(HttpStatusCode.OK)
                expectThat(body<Map<String, Boolean>>()) {
                    get { get("isDeleted") }.isEqualTo(true)
                }
            }

        httpClient.get(Songs.Song(createdSong.id, Songs()))
            .apply {
                expectThat(status).isEqualTo(HttpStatusCode.NotFound)
            }
    }

    @Test
    fun shouldRespondNotFoundWhenUpdatingUnknownSong() = testApp {
        httpClient.put(Songs.Song(Uuid.random(), Songs())) { setBody(randomSongRequest()) }
            .apply {
                expectThat(status).isEqualTo(HttpStatusCode.NotFound)
            }
    }

    private fun randomSongRequest(): SongRequest = SongRequest(
        title = faker.book().title(),
        author = faker.name().fullName(),
        ccliNumber = Random.nextLong(100000L, 999999L).toString(),
        originalKey = listOf("C", "D", "E", "F", "G", "A", "B").random(),
    )
}
