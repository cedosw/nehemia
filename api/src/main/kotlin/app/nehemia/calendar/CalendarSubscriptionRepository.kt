package app.nehemia.calendar

import app.nehemia.core.API_PATH
import app.nehemia.core.CALENDAR_FEED_PATH
import app.nehemia.core.SecretLinkCipher
import app.nehemia.core.SecretToken
import app.nehemia.user.UserArchivedListener
import app.nehemia.user.UserTable
import org.jetbrains.exposed.v1.core.dao.id.EntityID
import org.jetbrains.exposed.v1.core.eq
import org.jetbrains.exposed.v1.jdbc.deleteWhere
import org.jetbrains.exposed.v1.jdbc.insertAndGetId
import org.jetbrains.exposed.v1.jdbc.selectAll
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import kotlin.uuid.Uuid

class CalendarSubscriptionRepository(private val cipher: SecretLinkCipher, private val webUrl: String) :
    UserArchivedListener {
    override fun onArchived(userId: Uuid): Unit = transaction { deleteOfUser(userId) }

    fun replaceForUser(userId: Uuid): CalendarSubscriptionModel = transaction {
        lockUser(userId)
        deleteOfUser(userId)

        val token = SecretToken.generate()
        val url = "${webUrl.trimEnd('/')}$API_PATH$CALENDAR_FEED_PATH/$token.ics"
        CalendarSubscriptionTable.insertAndGetId {
            it[CalendarSubscriptionTable.userId] = EntityID(userId, UserTable)
            it[tokenHash] = SecretToken.hash(token)
            it[encryptedUrl] = cipher.encrypt(url)
        }
        CalendarSubscriptionModel(url)
    }

    fun findByUserId(userId: Uuid): CalendarSubscriptionModel? = transaction {
        CalendarSubscriptionTable.selectAll()
            .where { CalendarSubscriptionTable.userId eq userId }
            .firstOrNull()
            ?.let { cipher.decryptOrNull(it[CalendarSubscriptionTable.encryptedUrl]) }
            ?.let(::CalendarSubscriptionModel)
    }

    fun findUserIdByToken(token: String): Uuid? = transaction {
        CalendarSubscriptionTable.selectAll()
            .where { CalendarSubscriptionTable.tokenHash eq SecretToken.hash(token) }
            .firstOrNull()
            ?.get(CalendarSubscriptionTable.userId)
            ?.value
    }

    private fun deleteOfUser(userId: Uuid) {
        CalendarSubscriptionTable.deleteWhere { CalendarSubscriptionTable.userId eq userId }
    }

    private fun lockUser(userId: Uuid) {
        UserTable.selectAll().where { UserTable.id eq userId }.forUpdate().toList()
    }
}
