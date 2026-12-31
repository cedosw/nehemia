package app.nehemia.user

import kotlin.uuid.Uuid

fun interface UserArchivedListener {
    fun onArchived(userId: Uuid)
}
