package app.nehemia.song

import app.nehemia.core.EntityNotFoundException
import org.jetbrains.exposed.v1.core.ResultRow
import org.jetbrains.exposed.v1.core.eq
import org.jetbrains.exposed.v1.core.statements.UpdateBuilder
import org.jetbrains.exposed.v1.jdbc.deleteWhere
import org.jetbrains.exposed.v1.jdbc.insertAndGetId
import org.jetbrains.exposed.v1.jdbc.selectAll
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import org.jetbrains.exposed.v1.jdbc.update
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

@OptIn(ExperimentalUuidApi::class)
class SongRepository {
    fun findAll(): List<SongModel> = transaction {
        SongTable
            .leftJoin(SongAssetTable)
            .selectAll()
            .toList()
            .toSongWithAssets()
    }

    fun findById(id: Uuid): SongModel? = transaction {
        SongTable
            .leftJoin(SongAssetTable)
            .selectAll()
            .where { SongTable.id eq id }
            .toSongWithAssets()
            .firstOrNull()
    }

    fun create(songRequest: SongRequest): SongModel = transaction {
        val insertedId = SongTable.insertAndGetId { mapRequestToStatement(it, songRequest) }

        findById(insertedId.value) ?: error("Song not found after insert.")
    }

    fun update(id: Uuid, songRequest: SongRequest): SongModel = transaction {
        val updatedRows = SongTable.update(
            where = { SongTable.id eq id },
        ) { mapRequestToStatement(it, songRequest) }
        if (updatedRows == 0) throw EntityNotFoundException("Song", id)

        findById(id) ?: error("Song not found after update.")
    }

    fun deleteById(id: Uuid): Boolean = transaction {
        val deletedRows = SongTable.deleteWhere { SongTable.id eq id }
        deletedRows == 1
    }

    private fun SongTable.mapRequestToStatement(statement: UpdateBuilder<*>, songRequest: SongRequest) {
        statement[title] = songRequest.title
        statement[author] = songRequest.author
        statement[ccliNumber] = songRequest.ccliNumber
        statement[originalKey] = songRequest.originalKey
    }

    private fun Iterable<ResultRow>.toSongWithAssets(): List<SongModel> {
        return this.groupBy { it[SongTable.id] }
            .map { (_, rows) ->
                val firstRow = rows.first()

                SongModel(
                    id = firstRow[SongTable.id].value,
                    title = firstRow[SongTable.title],
                    author = firstRow[SongTable.author],
                    ccliNumber = firstRow[SongTable.ccliNumber],
                    originalKey = firstRow[SongTable.originalKey],
                    createdAt = firstRow[SongTable.createdAt],
                    updatedAt = firstRow[SongTable.updatedAt],
                    songAssets = rows.mapNotNull { asset ->
                        val assetId = asset.getOrNull(SongAssetTable.id)
                            ?: return@mapNotNull null

                        SongAssetModel(
                            id = assetId.value,
                            songId = asset[SongAssetTable.songId].value,
                            assetType = asset[SongAssetTable.assetType],
                            version = asset[SongAssetTable.version],
                            storagePath = asset[SongAssetTable.storagePath],
                            metadata = asset[SongAssetTable.metadata],
                            createdAt = asset[SongAssetTable.createdAt],
                            updatedAt = asset[SongAssetTable.updatedAt],
                        )
                    },
                )
            }
    }
}
