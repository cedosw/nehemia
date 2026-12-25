@file:OptIn(ExperimentalUuidApi::class)

package de.fegsb.user

import de.fegsb.core.EntityNotFoundException
import de.fegsb.core.InvalidRequestException
import de.fegsb.core.ProblemCode
import de.fegsb.core.ProblemException
import de.fegsb.ministry.MinistryTable
import de.fegsb.person.PersonModel
import de.fegsb.person.PersonRepository
import de.fegsb.person.PersonTable
import org.jetbrains.exposed.v1.core.dao.id.EntityID
import org.jetbrains.exposed.v1.core.eq
import org.jetbrains.exposed.v1.core.inList
import org.jetbrains.exposed.v1.core.lowerCase
import org.jetbrains.exposed.v1.jdbc.insertAndGetId
import org.jetbrains.exposed.v1.jdbc.selectAll
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import org.jetbrains.exposed.v1.jdbc.update
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

class PersonPermissionRepository(
    private val personRepository: PersonRepository,
    private val userRepository: UserRepository,
    private val planningPermissionRepository: PlanningPermissionRepository,
    private val administrationPermissionRepository: AdministrationPermissionRepository,
    private val setupAdmin: SetupAdmin,
) {
    fun findByPersonId(personId: Uuid, requestingUserId: Uuid): PersonPermissionsModel = transaction {
        val person = personRepository.findById(personId) ?: throw EntityNotFoundException("Person", personId)
        permissionsOf(person, requestingUserId)
    }

    fun replace(personId: Uuid, request: PersonPermissionsRequest, requestingUserId: Uuid): PersonPermissionsModel =
        transaction {
            lockPerson(personId)
            val person = personRepository.findById(personId) ?: throw EntityNotFoundException("Person", personId)
            val current = permissionsOf(person, requestingUserId)
            val ministryIds = request.plannableMinistryIds.toSet()
            requireMinistriesExist(ministryIds)
            if (current.isOwnUser && current.managesNehemia && !request.managesNehemia) {
                throw ProblemException(
                    ProblemCode.EIGENE_VERWALTUNG_NICHT_ENTZIEHBAR,
                    "Admins may not revoke their own administration permission.",
                )
            }

            val grantsAdditionalPermission = (request.managesNehemia && !current.managesNehemia) ||
                !current.plannableMinistryIds.containsAll(ministryIds)
            val keepsAnyPermission = request.managesNehemia || ministryIds.isNotEmpty()
            val userId = if (keepsAnyPermission && current.user?.keycloakId == null) {
                prepareForBinding(person, current.user, grantsAdditionalPermission)
            } else {
                current.user?.id
            }
            userId?.let {
                administrationPermissionRepository.replace(it, request.managesNehemia)
                planningPermissionRepository.replace(it, ministryIds)
            }
            permissionsOf(person, requestingUserId)
        }

    private fun prepareForBinding(person: PersonModel, user: UserModel?, isGranting: Boolean): Uuid? {
        val emailAddress = person.firstEmailAddress()
        val isUsedByOtherUser = emailAddress != null && isEmailOfOtherUser(emailAddress, user?.id)
        if (isGranting && emailAddress == null) {
            throw ProblemException(ProblemCode.EMAIL_ADRESSE_FEHLT, "The person has no email address.")
        }
        if (isGranting && isUsedByOtherUser) {
            throw ProblemException(ProblemCode.EMAIL_ADRESSE_VERGEBEN, "Another user has this email address.")
        }
        return when {
            emailAddress == null || isUsedByOtherUser -> user?.id
            user == null -> createInvitedUser(person.id, emailAddress)
            else -> user.id.also { updateEmail(it, emailAddress) }
        }
    }

    private fun isEmailOfOtherUser(emailAddress: String, userId: Uuid?): Boolean = UserTable.selectAll()
        .where { UserTable.email.lowerCase() eq emailAddress.lowercase() }
        .any { it[UserTable.id].value != userId }

    private fun createInvitedUser(personId: Uuid, emailAddress: String): Uuid = UserTable.insertAndGetId {
        it[UserTable.personId] = EntityID(personId, PersonTable)
        it[email] = emailAddress
        it[status] = UserStatus.INVITED
    }.value

    private fun updateEmail(userId: Uuid, emailAddress: String) {
        UserTable.update(where = { UserTable.id eq userId }) { it[email] = emailAddress }
    }

    private fun permissionsOf(person: PersonModel, requestingUserId: Uuid): PersonPermissionsModel {
        val user = userRepository.findByPersonId(person.id)
        val signInEmail = if (user?.keycloakId != null) user.email else person.firstEmailAddress()
        return PersonPermissionsModel(
            managesNehemia = user != null && administrationPermissionRepository.isGrantedTo(user.id),
            plannableMinistryIds = user?.let { planningPermissionRepository.findPlannableMinistryIds(it.id) }
                .orEmpty()
                .toList(),
            isAdminBySetup = signInEmail != null && setupAdmin.hasEmail(signInEmail),
            isOwnUser = user?.id == requestingUserId,
            user = user,
        )
    }

    private fun PersonModel.firstEmailAddress(): String? = emailAddresses.firstOrNull { it.isNotBlank() }

    private fun lockPerson(personId: Uuid) {
        PersonTable.selectAll().where { PersonTable.id eq personId }.forUpdate().toList()
    }

    private fun requireMinistriesExist(ministryIds: Set<Uuid>) {
        val existingCount = MinistryTable.selectAll().where { MinistryTable.id inList ministryIds }.count()
        if (existingCount != ministryIds.size.toLong()) {
            throw InvalidRequestException("At least one ministry does not exist.")
        }
    }
}
