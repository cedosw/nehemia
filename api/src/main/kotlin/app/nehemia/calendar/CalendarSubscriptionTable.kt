package app.nehemia.calendar

import app.nehemia.core.db.AbstractTable
import app.nehemia.user.UserTable
import org.jetbrains.exposed.v1.core.ReferenceOption

object CalendarSubscriptionTable : AbstractTable("calendar_subscriptions") {
    val userId =
        reference("user_id", UserTable, onDelete = ReferenceOption.CASCADE, onUpdate = ReferenceOption.RESTRICT)
            .uniqueIndex()
    val tokenHash = varchar("token_hash", 64).uniqueIndex()
    val encryptedUrl = text("encrypted_url")
}
