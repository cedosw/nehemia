package app.nehemia.user

import app.nehemia.core.db.AbstractTable
import org.jetbrains.exposed.v1.core.ReferenceOption
import org.jetbrains.exposed.v1.datetime.datetime

object PersonalLinkTable : AbstractTable("personal_links") {
    val userId =
        reference("user_id", UserTable, onDelete = ReferenceOption.CASCADE, onUpdate = ReferenceOption.RESTRICT)
    val tokenHash = varchar("token_hash", 64).uniqueIndex()
    val encryptedLink = text("encrypted_link")
    val revokedAt = datetime("revoked_at").nullable()
}
