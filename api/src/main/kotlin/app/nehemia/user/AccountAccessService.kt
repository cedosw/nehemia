@file:OptIn(ExperimentalUuidApi::class)

package app.nehemia.user

import app.nehemia.core.EntityNotFoundException
import app.nehemia.core.ProblemCode
import app.nehemia.core.ProblemException
import app.nehemia.person.PersonModel
import app.nehemia.person.PersonRepository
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
    private val accountAccessLock: AccountAccessLock,
) {
    suspend fun setUp(personId: Uuid): AccountAccessPasswordModel =
        accountAccessLock.exclusively { setUpExclusively(personId) }

    suspend fun replacePassword(personId: Uuid, requestingUserId: Uuid): AccountAccessPasswordModel =
        accountAccessLock.exclusively { replacePasswordExclusively(personId, requestingUserId) }

    private fun setUpExclusively(personId: Uuid): AccountAccessPasswordModel {
        val person = findPerson(personId)
        val user = findEligibleUser(person)
        val keycloak = keycloakClient.signIn()
        val replacedAccountId = user.keycloakId
        if (replacedAccountId != null && keycloak.findById(replacedAccountId) != null) {
            throw ProblemException(ProblemCode.KONTOZUGANG_VORHANDEN, "The user already has an account access.")
        }

        val createdAccountId = createUnlessExisting(keycloak, person, user.email)
        val accountId = createdAccountId ?: takeOverExisting(keycloak, user.email)
        val password = TemporaryPasswordGenerator.generate()
        keycloak.setTemporaryPassword(accountId, password)
        if (createdAccountId == null) keycloak.endSessions(accountId)
        accountAccessRepository.bind(user.id, accountId, replacedAccountId)
        return AccountAccessPasswordModel(user.email, password)
    }

    private fun replacePasswordExclusively(personId: Uuid, requestingUserId: Uuid): AccountAccessPasswordModel {
        val user = findEligibleUser(findPerson(personId))
        requireOtherUser(user, requestingUserId)
        val accountId = user.keycloakId ?: throw missingAccountAccess()

        val keycloak = keycloakClient.signIn()
        val account = keycloak.findById(accountId) ?: throw missingAccountAccess()
        account.requireEnabled()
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

    private fun createUnlessExisting(keycloak: KeycloakSession, person: PersonModel, email: String): Uuid? =
        if (keycloak.findByEmail(email) == null) {
            keycloak.create(email, person.firstName, person.lastName)
        } else {
            null
        }

    private fun takeOverExisting(keycloak: KeycloakSession, email: String): Uuid {
        // Ohne Treffer hat ein Konto mit anderer Adresse diese Adresse als Benutzernamen.
        val account = keycloak.findByEmail(email) ?: throw ProblemException(
            ProblemCode.KONTOZUGANG_ABGELEHNT,
            "The sign-in service has an account with this user name but another email address.",
        )
        if (accountAccessRepository.isBound(account.id)) {
            throw ProblemException(
                ProblemCode.KONTOZUGANG_ANDERWEITIG_VERGEBEN,
                "The account with this email address belongs to another user.",
            )
        }
        account.requireEnabled()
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
        setupAdmin.hasEmail(user.email) || accountAccessRepository.hasPermissionStored(user.id)

    private fun missingAccountAccess() =
        ProblemException(ProblemCode.KONTOZUGANG_FEHLT, "The user has no account access.")
}
