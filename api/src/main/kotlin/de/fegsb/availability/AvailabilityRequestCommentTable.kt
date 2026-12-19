package de.fegsb.availability

import de.fegsb.person.PersonTable
import org.jetbrains.exposed.v1.core.ReferenceOption
import org.jetbrains.exposed.v1.core.Table

object AvailabilityRequestCommentTable : Table("availability_request_comments") {
    val requestId = reference(
        "request_id",
        AvailabilityRequestTable,
        onDelete = ReferenceOption.CASCADE,
        onUpdate = ReferenceOption.RESTRICT,
    )
    val personId =
        reference("person_id", PersonTable, onDelete = ReferenceOption.CASCADE, onUpdate = ReferenceOption.RESTRICT)
    val comment = text("comment")

    override val primaryKey = PrimaryKey(requestId, personId)
}
