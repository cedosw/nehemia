package app.nehemia.user

import app.nehemia.core.db.AbstractTable
import org.jetbrains.exposed.v1.core.ReferenceOption
import org.jetbrains.exposed.v1.datetime.datetime

object BoundDeviceTable : AbstractTable("bound_devices") {
    val userId =
        reference("user_id", UserTable, onDelete = ReferenceOption.CASCADE, onUpdate = ReferenceOption.RESTRICT)
    val tokenHash = varchar("token_hash", 64).uniqueIndex()
    val name = varchar("name", 100)
    val lastSeenAt = datetime("last_seen_at")
    val expoPushToken = varchar("expo_push_token", 255).nullable()
    val isPushAllowed = bool("is_push_allowed")
    val revokedAt = datetime("revoked_at").nullable()
}
