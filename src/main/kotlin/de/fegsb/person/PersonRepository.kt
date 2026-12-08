package de.fegsb.person

import org.jetbrains.exposed.v1.core.ResultRow
import org.jetbrains.exposed.v1.core.dao.id.EntityID
import org.jetbrains.exposed.v1.core.eq
import org.jetbrains.exposed.v1.core.statements.UpdateBuilder
import org.jetbrains.exposed.v1.jdbc.deleteWhere
import org.jetbrains.exposed.v1.jdbc.insertAndGetId
import org.jetbrains.exposed.v1.jdbc.selectAll
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import org.jetbrains.exposed.v1.jdbc.update
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

@OptIn(ExperimentalUuidApi::class)
class PersonRepository {
    fun findAll(): List<PersonModel> = transaction {
        PersonTable
            .innerJoin(AddressTable)
            .selectAll()
            .map { it.toPerson() }
    }

    fun findById(id: Uuid): PersonModel? = transaction {
        PersonTable
            .innerJoin(AddressTable)
            .selectAll()
            .where { PersonTable.id eq id }
            .map { it.toPerson() }
            .firstOrNull()
    }

    fun create(personRequest: PersonRequest): PersonModel = transaction {
        val addressId = personRequest.addressId
            ?: if (personRequest.address != null) {
                AddressTable.insertAndGetId { mapRequestToStatement(it, personRequest.address) }.value
            } else {
                throw RuntimeException("Either an addressId or a new address must be present.")
            }

        val insertedId = PersonTable.insertAndGetId { mapRequestToStatement(it, personRequest, addressId) }

        findById(insertedId.value) ?: throw RuntimeException("Not found.")
    }

    fun update(id: Uuid, personRequest: PersonRequest): PersonModel = transaction {
        val addressId = personRequest.addressId
            ?: if (personRequest.address != null) {
                AddressTable.insertAndGetId { mapRequestToStatement(it, personRequest.address) }.value
            } else {
                throw RuntimeException("Either an addressId or a new address must be present.")
            }

        PersonTable.update(
            where = { PersonTable.id eq id },
        ) { mapRequestToStatement(it, personRequest, addressId) }

        findById(id) ?: throw RuntimeException("Not found.")
    }

    fun deleteById(id: Uuid): Boolean = transaction {
        val deletedRows = PersonTable.deleteWhere { PersonTable.id eq id }
        deletedRows == 1
    }

    private fun PersonTable.mapRequestToStatement(
        statement: UpdateBuilder<*>,
        personRequest: PersonRequest,
        referenceAddressId: Uuid,
    ) {
        statement[status] = personRequest.status
        statement[isMember] = personRequest.isMember
        statement[gender] = personRequest.gender
        statement[title] = personRequest.title
        statement[firstName] = personRequest.firstName
        statement[lastName] = personRequest.lastName
        statement[birthdate] = personRequest.birthdate
        statement[emailAddresses] = personRequest.emailAddresses
        statement[phoneNumbers] = personRequest.phoneNumbers
        statement[attributes] = personRequest.attributes
        statement[addressId] = EntityID(referenceAddressId, AddressTable)
    }

    private fun AddressTable.mapRequestToStatement(
        statement: UpdateBuilder<*>,
        addressRequest: AddressRequest
    ) {
        statement[street] = addressRequest.street
        statement[streetNo] = addressRequest.streetNo
        statement[zipCode] = addressRequest.zipCode
        statement[city] = addressRequest.city
        statement[countryCode] = addressRequest.countryCode
    }

    private fun ResultRow.toPerson(): PersonModel = PersonModel(
        id = this[PersonTable.id].value,
        status = this[PersonTable.status],
        isMember = this[PersonTable.isMember],
        gender = this[PersonTable.gender],
        title = this[PersonTable.title],
        firstName = this[PersonTable.firstName],
        lastName = this[PersonTable.lastName],
        birthdate = this[PersonTable.birthdate],
        emailAddresses = this[PersonTable.emailAddresses],
        phoneNumbers = this[PersonTable.phoneNumbers],
        attributes = this[PersonTable.attributes],
        createdAt = this[PersonTable.createdAt],
        updatedAt = this[PersonTable.updatedAt],
        address = AddressModel(
            id = this[AddressTable.id].value,
            street = this[AddressTable.street],
            streetNo = this[AddressTable.streetNo],
            zipCode = this[AddressTable.zipCode],
            city = this[AddressTable.city],
            countryCode = this[AddressTable.countryCode],
        )
    )
}