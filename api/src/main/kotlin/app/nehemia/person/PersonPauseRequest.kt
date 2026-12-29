package app.nehemia.person

import app.nehemia.core.InvalidRequestException
import kotlinx.datetime.LocalDate
import kotlinx.serialization.Serializable

@Serializable
data class PersonPauseRequest(val until: LocalDate? = null) {
    fun validate() {
        if (until != null && until < PersonPauseModel.today()) {
            throw InvalidRequestException("The end of the pause must not be in the past.")
        }
    }
}
