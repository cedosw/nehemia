package app.nehemia.person

import app.nehemia.core.EntityNotFoundException
import org.jetbrains.exposed.v1.core.JoinType
import org.jetbrains.exposed.v1.core.ResultRow
import org.jetbrains.exposed.v1.core.dao.id.EntityID
import org.jetbrains.exposed.v1.core.eq
import org.jetbrains.exposed.v1.core.inList
import org.jetbrains.exposed.v1.core.statements.UpdateBuilder
import org.jetbrains.exposed.v1.jdbc.Query
import org.jetbrains.exposed.v1.jdbc.deleteWhere
import org.jetbrains.exposed.v1.jdbc.insertAndGetId
import org.jetbrains.exposed.v1.jdbc.select
import org.jetbrains.exposed.v1.jdbc.selectAll
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import org.jetbrains.exposed.v1.jdbc.update
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

@OptIn(ExperimentalUuidApi::class)
class PersonRepository(
    private val personRoleRepository: PersonRoleRepository,
    private val addressRepository: AddressRepository,
) {
    fun findAll(): List<PersonModel> = transaction { personsWithAddress().toPersons() }

    fun findByIds(ids: Collection<Uuid>): List<PersonModel> = transaction {
        personsWithAddress().where { PersonTable.id inList ids }.toPersons()
    }

    fun findById(id: Uuid): PersonModel? = transaction {
        personsWithAddress().where { PersonTable.id eq id }.toPersons().firstOrNull()
    }

    fun create(personRequest: PersonRequest): PersonModel = transaction {
        val addressId = addressRepository.resolveId(personRequest.addressId, personRequest.address)

        val insertedId = PersonTable.insertAndGetId { mapRequestToStatement(it, personRequest, addressId) }

        findById(insertedId.value) ?: error("Person not found after insert.")
    }

    fun update(id: Uuid, personRequest: PersonRequest): PersonModel = transaction {
        val previousAddressId = findAddressId(id)
        val addressId = addressRepository.resolveId(personRequest.addressId, personRequest.address)

        val updatedRows = PersonTable.update(
            where = { PersonTable.id eq id },
        ) { mapRequestToStatement(it, personRequest, addressId) }
        if (updatedRows == 0) throw EntityNotFoundException("Person", id)
        if (previousAddressId != addressId) addressRepository.deleteIfUnused(previousAddressId)

        findById(id) ?: error("Person not found after update.")
    }

    fun deleteById(id: Uuid): Boolean = transaction {
        val previousAddressId = findAddressId(id)
        val deletedRows = PersonTable.deleteWhere { PersonTable.id eq id }
        addressRepository.deleteIfUnused(previousAddressId)
        deletedRows == 1
    }

    private fun findAddressId(personId: Uuid): Uuid? = PersonTable
        .select(PersonTable.addressId)
        .where { PersonTable.id eq personId }
        .firstOrNull()
        ?.get(PersonTable.addressId)
        ?.value

    private fun PersonTable.mapRequestToStatement(
        statement: UpdateBuilder<*>,
        personRequest: PersonRequest,
        referenceAddressId: Uuid?,
    ) {
        statement[isMember] = personRequest.isMember
        statement[gender] = personRequest.gender
        statement[title] = personRequest.title
        statement[firstName] = personRequest.firstName
        statement[lastName] = personRequest.lastName
        statement[birthdate] = personRequest.birthdate
        statement[emailAddresses] = personRequest.emailAddresses
        statement[phoneNumbers] = personRequest.phoneNumbers
        statement[attributes] = personRequest.attributes
        statement[addressId] = referenceAddressId?.let { EntityID(it, AddressTable) }
    }

    private fun personsWithAddress(): Query =
        PersonTable.join(AddressTable, JoinType.LEFT, PersonTable.addressId, AddressTable.id).selectAll()

    private fun Query.toPersons(): List<PersonModel> = toList().let { rows ->
        val rolesByPersonId = personRoleRepository.findByPersonIds(rows.map { it[PersonTable.id].value })
        rows.map { it.toPerson(rolesByPersonId[it[PersonTable.id].value].orEmpty()) }
    }

    private fun ResultRow.toPerson(roles: List<PersonRoleModel>): PersonModel = PersonModel(
        id = this[PersonTable.id].value,
        pause = PersonPauseModel.of(this[PersonTable.isPaused], this[PersonTable.pausedUntil]),
        isMember = this[PersonTable.isMember],
        gender = this[PersonTable.gender],
        title = this[PersonTable.title],
        firstName = this[PersonTable.firstName],
        lastName = this[PersonTable.lastName],
        birthdate = this[PersonTable.birthdate],
        emailAddresses = this[PersonTable.emailAddresses],
        phoneNumbers = this[PersonTable.phoneNumbers],
        attributes = this[PersonTable.attributes],
        roles = roles,
        createdAt = this[PersonTable.createdAt],
        updatedAt = this[PersonTable.updatedAt],
        address = this[PersonTable.addressId]?.let {
            AddressModel(
                id = it.value,
                street = this[AddressTable.street],
                streetNo = this[AddressTable.streetNo],
                zipCode = this[AddressTable.zipCode],
                city = this[AddressTable.city],
                countryCode = this[AddressTable.countryCode],
            )
        },
    )
}
