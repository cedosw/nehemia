package de.fegsb.song.omr

import de.fegsb.core.db.AbstractTable
import de.fegsb.song.SongAssetTable
import de.fegsb.song.SongTable
import org.jetbrains.exposed.v1.core.ReferenceOption
import org.jetbrains.exposed.v1.datetime.datetime

object OmrJobTable : AbstractTable("omr_jobs") {
    val songId = reference("song_id", SongTable, onDelete = ReferenceOption.CASCADE)
    val assetId = reference("asset_id", SongAssetTable, onDelete = ReferenceOption.CASCADE)
    val status = enumerationByName<OmrJobStatus>("status", 20).default(OmrJobStatus.PENDING)
    val attempts = integer("attempts").default(0)
    val lastError = text("last_error").nullable()
    val lockedAt = datetime("lockedAt").nullable()
    val lockedBy = uuid("lockedBy").nullable()
}
