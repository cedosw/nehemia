package app.nehemia.event

import app.nehemia.core.InvalidRequestException
import kotlinx.serialization.Serializable

@Serializable
data class EventTypeRequest(
    val name: String,
    val color: EventTypeColor,
    val isDefault: Boolean = false,
    val isArchived: Boolean = false,
) {
    fun validatedName(): String {
        val trimmedName = name.trim()
        if (trimmedName.isEmpty() || trimmedName.length > MAX_NAME_LENGTH) {
            throw InvalidRequestException("The name must have between 1 and $MAX_NAME_LENGTH characters.")
        }
        return trimmedName
    }

    companion object {
        const val MAX_NAME_LENGTH = 50
    }
}
