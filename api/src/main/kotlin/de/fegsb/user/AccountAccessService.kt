@file:OptIn(ExperimentalUuidApi::class)

package de.fegsb.user

import de.fegsb.core.EntityNotFoundException
import de.fegsb.core.ProblemCode
import de.fegsb.core.ProblemException
import de.fegsb.person.PersonModel
import de.fegsb.person.PersonRepository
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

/**
 * Richtet den Kontozugang in Keycloak ein. Die Aufrufe an Keycloak laufen außerhalb von Transaktionen. Gebunden wird
 * erst als letzter Schritt: Scheitert etwas davor, führt ein erneuter Aufruf zum richtigen Ergebnis.
 */
class AccountAccessService(
    private val personRepository: PersonRepository,
    private val userRepository: UserRepository,
    private val accountAccessRepository: AccountAccessRepository,
    private val setupAdmin: SetupAdmin,
    private val keycloakClient: KeycloakClient,
) {
    fun setUp(personId: Uuid): AccountAccessPasswordModel {
        val person = findPerson(personId)
        val user = findEligibleUser(person)
        if (user.keycloakId != null) {
            throw ProblemException(ProblemCode.KONTOZUGANG_VORHANDEN, "The user already has an account access.")
        }

        val keycloak = keycloakClient.signIn()
        val existingAccount = keycloak.findByEmail(user.email)
        val createdAccountId = if (existingAccount == null) {
            keycloak.create(user.email, person.firstName, person.lastName)
        } else {
            null
        }
        val accountId = createdAccountId ?: takeOver(keycloak, existingAccount ?: keycloak.findByEmail(user.email))
        val password = TemporaryPasswordGenerator.generate()
        keycloak.setTemporaryPassword(accountId, password)
        if (createdAccountId == null) keycloak.endSessions(accountId)
        accountAccessRepository.bind(user.id, accountId)
        return AccountAccessPasswordModel(user.email, password)
    }

    fun replacePassword(personId: Uuid, requestingUserId: Uuid): AccountAccessPasswordModel {
        val user = findEligibleUser(findPerson(personId))
        requireOtherUser(user, requestingUserId)
        val accountId = user.keycloakId ?: throw missingAccountAccess()

        val keycloak = keycloakClient.signIn()
        val account = keycloak.findById(accountId) ?: throw missingAccountAccess()
        val password = TemporaryPasswordGenerator.generate()
        keycloak.setTemporaryPassword(accountId, password)
        keycloak.endSessions(accountId)
        return AccountAccessPasswordModel(account.email, password)
    }

    private fun requireOtherUser(user: UserModel, requestingUserId: Uuid) {
        if (user.id == requestingUserId) {
            throw ProblemException(
                ProblemCode.EIGENES_PASSWORT_NICHT_ERSETZBAR,
                "Admins may not replace their own password.",
            )
        }
    }

    private fun takeOver(keycloak: KeycloakSession, account: KeycloakAccount?): Uuid {
        if (account == null) {
            throw ProblemException(
                ProblemCode.KONTOZUGANG_ABGELEHNT,
                "The sign-in service has an account with this user name but another email address.",
            )
        }
        if (accountAccessRepository.isBound(account.id)) {
            throw ProblemException(
                ProblemCode.KONTOZUGANG_ANDERWEITIG_VERGEBEN,
                "The account with this email address belongs to another user.",
            )
        }
        keycloak.confirmEmail(account)
        return account.id
    }

    private fun findPerson(personId: Uuid): PersonModel =
        personRepository.findById(personId) ?: throw EntityNotFoundException("Person", personId)

    private fun findEligibleUser(person: PersonModel): UserModel {
        val user = userRepository.findByPersonId(person.id)
        if (user == null || user.status.isBlocked || !hasPermission(user)) {
            throw ProblemException(
                ProblemCode.KONTOZUGANG_NICHT_MOEGLICH,
                "An account access needs a user with a permission who is neither locked nor archived.",
            )
        }
        return user
    }

    private fun hasPermission(user: UserModel): Boolean =
        setupAdmin.hasEmail(user.email) || accountAccessRepository.hasStoredPermission(user.id)

    private fun missingAccountAccess() =
        ProblemException(ProblemCode.KONTOZUGANG_FEHLT, "The user has no account access.")
}
