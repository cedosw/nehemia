package app.nehemia.availability

import app.nehemia.person.PersonTable
import app.nehemia.user.BoundDevicePushRepository
import app.nehemia.user.PersonalLinkRepository
import org.jetbrains.exposed.v1.core.inList
import org.jetbrains.exposed.v1.jdbc.selectAll
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import kotlin.uuid.Uuid

class ReachabilityRepository(
    private val personalLinkRepository: PersonalLinkRepository,
    private val boundDevicePushRepository: BoundDevicePushRepository,
) {
    fun findByPersonIds(personIds: Collection<Uuid>): Map<Uuid, Reachability> = transaction {
        val emailAddresses = PersonTable.selectAll().where { PersonTable.id inList personIds }
            .associate { row ->
                row[PersonTable.id].value to row[PersonTable.emailAddresses].firstOrNull { it.isNotBlank() }
            }
        val personalLinkUrls = personalLinkRepository.findValidForPersons(personIds).mapValues { it.value.url }
        val pushTargets = boundDevicePushRepository.findPushTargets(personIds)
        personIds.associateWith { personId ->
            val emailAddress = emailAddresses[personId]
            val personalLinkUrl = personalLinkUrls[personId]
            Reachability(
                emailContact = if (emailAddress != null && personalLinkUrl != null) {
                    EmailContact(emailAddress, personalLinkUrl)
                } else {
                    null
                },
                pushTargets = pushTargets[personId].orEmpty(),
            )
        }
    }
}
