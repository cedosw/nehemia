package de.fegsb.person

import de.fegsb.core.EntityNotFoundException
import org.jetbrains.exposed.v1.core.JoinType
import org.jetbrains.exposed.v1.core.ResultRow
import org.jetbrains.exposed.v1.core.dao.id.EntityID
import org.jetbrains.exposed.v1.core.eq
import org.jetbrains.exposed.v1.core.inList
import org.jetbrains.exposed.v1.core.statements.UpdateBuilder
import org.jetbrains.exposed.v1.jdbc.deleteWhere
import org.jetbrains.exposed.v1.jdbc.insertAndGetId
import org.jetbrains.exposed.v1.jdbc.select
import org.jetbrains.exposed.v1.jdbc.selectAll
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import org.jetbrains.exposed.v1.jdbc.update
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

@OptIn(ExperimentalUuidApi::class)
class PersonRepository(private val personRoleRepository: PersonRoleRepository) {
    fun findAll(onlyIds: Collection<Uuid>? = null): List<PersonModel> = transaction {
        PersonTable
            .join(AddressTable, JoinType.LEFT, PersonTable.addressId, AddressTable.id)
            .selectAll()
            .let { query -> onlyIds?.let { ids -> query.where { PersonTable.id inList ids } } ?: query }
            .toList()
            .let { rows ->
                val rolesByPersonId = personRoleRepository.findByPersonIds(rows.map { it[PersonTable.id].value })
                rows.map { it.toPerson(rolesByPersonId[it[PersonTable.id].value].orEmpty()) }
            }
    }

    fun findById(id: Uuid): PersonModel? = transaction {
        PersonTable
            .join(AddressTable, JoinType.LEFT, PersonTable.addressId, AddressTable.id)
            .selectAll()
            .where { PersonTable.id eq id }
            .firstOrNull()
            ?.let { it.toPerson(personRoleRepository.findByPersonIds(listOf(id))[id].orEmpty()) }
    }

    fun create(personRequest: PersonRequest): PersonModel = transaction {
        val addressId = existingOrNewAddressId(personRequest)

        val insertedId = PersonTable.insertAndGetId { mapRequestToStatement(it, personRequest, addressId) }

        findById(insertedId.value) ?: error("Person not found after insert.")
    }

    fun update(id: Uuid, personRequest: PersonRequest): PersonModel = transaction {
        val previousAddressId = findAddressId(id)
        val addressId = existingOrNewAddressId(personRequest)

        val updatedRows = PersonTable.update(
            where = { PersonTable.id eq id },
        ) { mapRequestToStatement(it, personRequest, addressId) }
        if (updatedRows == 0) throw EntityNotFoundException("Person", id)
        if (previousAddressId != addressId) deleteAddressIfUnused(previousAddressId)

        findById(id) ?: error("Person not found after update.")
    }

    fun deleteById(id: Uuid): Boolean = transaction {
        val previousAddressId = findAddressId(id)
        val deletedRows = PersonTable.deleteWhere { PersonTable.id eq id }
        deleteAddressIfUnused(previousAddressId)
        deletedRows == 1
    }

    private fun findAddressId(personId: Uuid): Uuid? = PersonTable
        .select(PersonTable.addressId)
        .where { PersonTable.id eq personId }
        .firstOrNull()
        ?.get(PersonTable.addressId)
        ?.value

    private fun deleteAddressIfUnused(addressId: Uuid?) {
        if (addressId == null) return
        val isStillReferenced = PersonTable.select(PersonTable.id).where { PersonTable.addressId eq addressId }.any()
        if (!isStillReferenced) AddressTable.deleteWhere { AddressTable.id eq addressId }
    }

    private fun existingOrNewAddressId(personRequest: PersonRequest): Uuid? = personRequest.addressId
        ?: personRequest.address?.let { address ->
            AddressTable.insertAndGetId { mapRequestToStatement(it, address) }.value
        }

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

    private fun AddressTable.mapRequestToStatement(statement: UpdateBuilder<*>, addressRequest: AddressRequest) {
        statement[street] = addressRequest.street
        statement[streetNo] = addressRequest.streetNo
        statement[zipCode] = addressRequest.zipCode
        statement[city] = addressRequest.city
        statement[countryCode] = addressRequest.countryCode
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
