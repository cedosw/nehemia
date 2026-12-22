package de.fegsb.user

import de.fegsb.core.EntityNotFoundException
import de.fegsb.person.PersonRepository
import de.fegsb.person.PersonTable
import org.jetbrains.exposed.v1.core.ResultRow
import org.jetbrains.exposed.v1.core.and
import org.jetbrains.exposed.v1.core.dao.id.EntityID
import org.jetbrains.exposed.v1.core.eq
import org.jetbrains.exposed.v1.core.inList
import org.jetbrains.exposed.v1.core.isNull
import org.jetbrains.exposed.v1.datetime.CurrentDateTime
import org.jetbrains.exposed.v1.jdbc.insertAndGetId
import org.jetbrains.exposed.v1.jdbc.selectAll
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import org.jetbrains.exposed.v1.jdbc.update
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

@OptIn(ExperimentalUuidApi::class)
class PersonalLinkRepository(
    private val personRepository: PersonRepository,
    private val userRepository: UserRepository,
    private val boundDeviceRepository: BoundDeviceRepository,
    private val cipher: PersonalLinkCipher,
    private val webUrl: String,
) {
    fun replaceForPerson(personId: Uuid, signOutDevices: Boolean): PersonalLinkModel = transaction {
        val person = personRepository.findById(personId) ?: throw EntityNotFoundException("Person", personId)
        lockPerson(personId)

        val userId = findUserId(personId)
            ?: UserTable.insertAndGetId {
                it[UserTable.personId] = EntityID(personId, PersonTable)
                it[email] = person.emailAddresses.firstOrNull().orEmpty()
                it[status] = UserStatus.INVITED
            }.value

        revokeValidLinks(userId)
        if (signOutDevices) boundDeviceRepository.revokeAllOfUser(userId)

        val token = PersonalLinkToken.generate()
        val url = "${webUrl.trimEnd('/')}/l/$token"
        val insertedId = PersonalLinkTable.insertAndGetId {
            it[PersonalLinkTable.userId] = EntityID(userId, UserTable)
            it[tokenHash] = PersonalLinkToken.hash(token)
            it[encryptedLink] = cipher.encrypt(url)
        }
        val createdAt = PersonalLinkTable.selectAll().where { PersonalLinkTable.id eq insertedId.value }
            .first()[PersonalLinkTable.createdAt]
        PersonalLinkModel(url = url, createdAt = createdAt)
    }

    fun findValidForPerson(personId: Uuid): PersonalLinkModel? = transaction {
        (PersonalLinkTable innerJoin UserTable).selectAll()
            .where { (UserTable.personId eq personId) and PersonalLinkTable.revokedAt.isNull() }
            .firstOrNull()
            ?.toPersonalLinkOrNull()
    }

    fun findValidForPersons(personIds: Collection<Uuid>): Map<Uuid, PersonalLinkModel> = transaction {
        (PersonalLinkTable innerJoin UserTable).selectAll()
            .where { (UserTable.personId inList personIds) and PersonalLinkTable.revokedAt.isNull() }
            .mapNotNull { row -> row.toPersonalLinkOrNull()?.let { row[UserTable.personId].value to it } }
            .toMap()
    }

    fun revokeForPerson(personId: Uuid): Boolean = transaction {
        if (personRepository.findById(personId) == null) throw EntityNotFoundException("Person", personId)
        val userId = findUserId(personId)
        userId != null && revokeValidLinks(userId) > 0
    }

    fun resolveAndActivate(token: String): UserModel? = transaction {
        val userId = (PersonalLinkTable innerJoin UserTable).selectAll()
            .where { isValidTokenCondition(token) }
            .firstOrNull()
            ?.get(UserTable.id)?.value
        userId?.let { id ->
            UserTable.update(where = { (UserTable.id eq id) and (UserTable.status eq UserStatus.INVITED) }) {
                it[status] = UserStatus.ACTIVE
            }
            userRepository.findById(id) ?: error("User not found after link sign-in.")
        }
    }

    fun isValidToken(token: String): Boolean = transaction {
        PersonalLinkTable.selectAll().where { isValidTokenCondition(token) }.any()
    }

    private fun isValidTokenCondition(token: String) =
        (PersonalLinkTable.tokenHash eq PersonalLinkToken.hash(token)) and PersonalLinkTable.revokedAt.isNull()

    private fun findUserId(personId: Uuid): Uuid? =
        UserTable.selectAll().where { UserTable.personId eq personId }.firstOrNull()?.get(UserTable.id)?.value

    private fun lockPerson(personId: Uuid) {
        PersonTable.selectAll().where { PersonTable.id eq personId }.forUpdate().toList()
    }

    private fun revokeValidLinks(userId: Uuid): Int = PersonalLinkTable.update(where = {
        (PersonalLinkTable.userId eq userId) and PersonalLinkTable.revokedAt.isNull()
    }) {
        it[revokedAt] = CurrentDateTime
    }

    private fun ResultRow.toPersonalLinkOrNull(): PersonalLinkModel? =
        cipher.decryptOrNull(this[PersonalLinkTable.encryptedLink])?.let {
            PersonalLinkModel(url = it, createdAt = this[PersonalLinkTable.createdAt])
        }
}
