package app.nehemia.person

import app.nehemia.core.db.AbstractTable

object AddressTable : AbstractTable("addresses") {
    val street = varchar("street", 255)
    val streetNo = varchar("street_no", 20)
    val zipCode = varchar("zip_code", 20)
    val city = varchar("city", 100)
    val countryCode = varchar("country_code", 10)
}
