@file:OptIn(ExperimentalUuidApi::class)

package app.nehemia.user

import app.nehemia.core.EntityNotFoundException
import app.nehemia.core.InvalidRequestException
import app.nehemia.core.ProblemCode
import app.nehemia.core.ProblemException
import app.nehemia.person.PersonRepository
import org.jetbrains.exposed.v1.core.Op
import org.jetbrains.exposed.v1.core.ResultRow
import org.jetbrains.exposed.v1.core.and
import org.jetbrains.exposed.v1.core.dao.id.EntityID
import org.jetbrains.exposed.v1.core.eq
import org.jetbrains.exposed.v1.core.isNull
import org.jetbrains.exposed.v1.datetime.CurrentDateTime
import org.jetbrains.exposed.v1.jdbc.insertAndGetId
import org.jetbrains.exposed.v1.jdbc.selectAll
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import org.jetbrains.exposed.v1.jdbc.update
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

private const val MAX_NAME_LENGTH = 100
private const val MAX_EXPO_PUSH_TOKEN_LENGTH = 255

class BoundDeviceRepository(
    private val personRepository: PersonRepository,
    private val userRepository: UserRepository,
) {
    fun bind(userId: Uuid, name: String): BoundDeviceBindingModel = transaction {
        if (name.isBlank() || name.length > MAX_NAME_LENGTH) {
            throw InvalidRequestException("The device name must have 1 to $MAX_NAME_LENGTH characters.")
        }
        val token = DeviceToken.generate()
        val insertedId = BoundDeviceTable.insertAndGetId {
            it[BoundDeviceTable.userId] = EntityID(userId, UserTable)
            it[tokenHash] = DeviceToken.hash(token)
            it[BoundDeviceTable.name] = name
            it[lastSeenAt] = CurrentDateTime
            it[isPushAllowed] = false
        }
        BoundDeviceBindingModel(deviceId = insertedId.value, deviceToken = token)
    }

    fun resolve(token: String): BoundDeviceOwner? = transaction {
        BoundDeviceTable.selectAll()
            .where { (BoundDeviceTable.tokenHash eq DeviceToken.hash(token)) and BoundDeviceTable.revokedAt.isNull() }
            .firstOrNull()
            ?.let { row ->
                val user = userRepository.findById(row[BoundDeviceTable.userId].value)
                    ?: error("User of a bound device not found.")
                BoundDeviceOwner(deviceId = row[BoundDeviceTable.id].value, user = user)
            }
    }

    fun reportPush(deviceId: Uuid, expoPushToken: String?, isPushAllowed: Boolean): BoundDeviceModel = transaction {
        if (expoPushToken != null && expoPushToken.length > MAX_EXPO_PUSH_TOKEN_LENGTH) {
            throw InvalidRequestException("The Expo push token has more than $MAX_EXPO_PUSH_TOKEN_LENGTH characters.")
        }
        val updatedRows = BoundDeviceTable.update(
            where = { (BoundDeviceTable.id eq deviceId) and BoundDeviceTable.revokedAt.isNull() },
        ) {
            it[BoundDeviceTable.expoPushToken] = expoPushToken
            it[BoundDeviceTable.isPushAllowed] = isPushAllowed
            it[lastSeenAt] = CurrentDateTime
        }
        if (updatedRows == 0) throw ProblemException(ProblemCode.GERAET_UNGUELTIG, "The device is revoked.")
        findById(deviceId) ?: error("Bound device not found after update.")
    }

    fun findValidByPersonId(personId: Uuid): List<BoundDeviceModel> = transaction {
        requirePersonExists(personId)
        (BoundDeviceTable innerJoin UserTable).selectAll()
            .where { (UserTable.personId eq personId) and BoundDeviceTable.revokedAt.isNull() }
            .orderBy(BoundDeviceTable.createdAt)
            .map { it.toBoundDevice() }
    }

    fun revoke(deviceId: Uuid): Boolean = transaction {
        revokeWhere { BoundDeviceTable.id eq deviceId } > 0
    }

    fun revokeOfPerson(personId: Uuid, deviceId: Uuid): Boolean = transaction {
        requirePersonExists(personId)
        val userId = userRepository.findByPersonId(personId)?.id
        userId != null && revokeWhere { (BoundDeviceTable.id eq deviceId) and (BoundDeviceTable.userId eq userId) } > 0
    }

    fun revokeAllOfUser(userId: Uuid): Int = transaction {
        revokeWhere { BoundDeviceTable.userId eq userId }
    }

    private fun revokeWhere(condition: () -> Op<Boolean>): Int =
        BoundDeviceTable.update(where = { condition() and BoundDeviceTable.revokedAt.isNull() }) {
            it[revokedAt] = CurrentDateTime
        }

    private fun findById(deviceId: Uuid): BoundDeviceModel? = BoundDeviceTable.selectAll()
        .where { BoundDeviceTable.id eq deviceId }
        .firstOrNull()
        ?.toBoundDevice()

    private fun requirePersonExists(personId: Uuid) {
        if (personRepository.findById(personId) == null) throw EntityNotFoundException("Person", personId)
    }

    private fun ResultRow.toBoundDevice(): BoundDeviceModel = BoundDeviceModel(
        id = this[BoundDeviceTable.id].value,
        name = this[BoundDeviceTable.name],
        createdAt = this[BoundDeviceTable.createdAt],
        lastSeenAt = this[BoundDeviceTable.lastSeenAt],
        isPushAllowed = this[BoundDeviceTable.isPushAllowed],
    )
}
