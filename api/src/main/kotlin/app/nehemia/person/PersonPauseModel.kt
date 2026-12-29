package app.nehemia.person

import kotlinx.datetime.LocalDate
import kotlinx.datetime.TimeZone
import kotlinx.datetime.todayIn
import kotlinx.serialization.Serializable
import kotlin.time.Clock

@Serializable
data class PersonPauseModel(val until: LocalDate?) {
    companion object {
        private val zone = TimeZone.of("Europe/Berlin")

        fun today(): LocalDate = Clock.System.todayIn(zone)

        fun of(isPaused: Boolean, until: LocalDate?): PersonPauseModel? =
            if (isPaused && (until == null || until >= today())) PersonPauseModel(until) else null
    }
}
