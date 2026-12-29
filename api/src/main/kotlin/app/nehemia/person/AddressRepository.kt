package app.nehemia.person

import org.jetbrains.exposed.v1.core.eq
import org.jetbrains.exposed.v1.core.statements.UpdateBuilder
import org.jetbrains.exposed.v1.jdbc.deleteWhere
import org.jetbrains.exposed.v1.jdbc.insertAndGetId
import org.jetbrains.exposed.v1.jdbc.select
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

@OptIn(ExperimentalUuidApi::class)
class AddressRepository {
    fun resolveId(existingAddressId: Uuid?, newAddress: AddressRequest?): Uuid? = transaction {
        existingAddressId
            ?: newAddress?.let { address -> AddressTable.insertAndGetId { mapRequestToStatement(it, address) }.value }
    }

    fun deleteIfUnused(addressId: Uuid?) {
        if (addressId == null) return
        transaction {
            val isStillReferenced = PersonTable.select(PersonTable.id).where {
                PersonTable.addressId eq addressId
            }.any()
            if (!isStillReferenced) AddressTable.deleteWhere { AddressTable.id eq addressId }
        }
    }

    private fun AddressTable.mapRequestToStatement(statement: UpdateBuilder<*>, addressRequest: AddressRequest) {
        statement[street] = addressRequest.street
        statement[streetNo] = addressRequest.streetNo
        statement[zipCode] = addressRequest.zipCode
        statement[city] = addressRequest.city
        statement[countryCode] = addressRequest.countryCode
    }
}
