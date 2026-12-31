package app.nehemia.calendar

import app.nehemia.user.PersonalLinkCipher
import app.nehemia.user.PersonalLinkToken
import app.nehemia.user.UserTable
import org.jetbrains.exposed.v1.core.dao.id.EntityID
import org.jetbrains.exposed.v1.core.eq
import org.jetbrains.exposed.v1.jdbc.deleteWhere
import org.jetbrains.exposed.v1.jdbc.insertAndGetId
import org.jetbrains.exposed.v1.jdbc.selectAll
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import kotlin.uuid.Uuid

class CalendarSubscriptionRepository(private val cipher: PersonalLinkCipher, private val webUrl: String) {
    fun replaceForUser(userId: Uuid): CalendarSubscriptionModel = transaction {
        lockUser(userId)
        CalendarSubscriptionTable.deleteWhere { CalendarSubscriptionTable.userId eq userId }

        val token = PersonalLinkToken.generate()
        val url = "${webUrl.trimEnd('/')}/api/v1/calendar/$token.ics"
        CalendarSubscriptionTable.insertAndGetId {
            it[CalendarSubscriptionTable.userId] = EntityID(userId, UserTable)
            it[tokenHash] = PersonalLinkToken.hash(token)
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
            .where { CalendarSubscriptionTable.tokenHash eq PersonalLinkToken.hash(token) }
            .firstOrNull()
            ?.get(CalendarSubscriptionTable.userId)
            ?.value
    }

    private fun lockUser(userId: Uuid) {
        UserTable.selectAll().where { UserTable.id eq userId }.forUpdate().toList()
    }
}
