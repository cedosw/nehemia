package app.nehemia.person

import app.nehemia.core.EntityNotFoundException
import kotlinx.datetime.LocalDate
import org.jetbrains.exposed.v1.core.eq
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import org.jetbrains.exposed.v1.jdbc.update
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

@OptIn(ExperimentalUuidApi::class)
class PersonPauseRepository(private val personRepository: PersonRepository) {
    fun pause(id: Uuid, until: LocalDate?): PersonModel = setPause(id, isPaused = true, until = until)

    fun resume(id: Uuid): PersonModel = setPause(id, isPaused = false, until = null)

    private fun setPause(id: Uuid, isPaused: Boolean, until: LocalDate?): PersonModel = transaction {
        val updatedRows = PersonTable.update(where = { PersonTable.id eq id }) {
            it[PersonTable.isPaused] = isPaused
            it[pausedUntil] = until
        }
        if (updatedRows == 0) throw EntityNotFoundException("Person", id)
        personRepository.findById(id) ?: error("Person not found after pause change.")
    }
}
