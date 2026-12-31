package app.nehemia.person

import app.nehemia.core.CHURCH_TIME_ZONE_ID
import kotlinx.datetime.LocalDate
import kotlinx.datetime.TimeZone
import kotlinx.datetime.todayIn
import kotlinx.serialization.Serializable
import kotlin.time.Clock

@Serializable
data class PersonPauseModel(val until: LocalDate?) {
    companion object {
        private val zone = TimeZone.of(CHURCH_TIME_ZONE_ID)

        fun today(): LocalDate = Clock.System.todayIn(zone)

        fun of(isPaused: Boolean, until: LocalDate?): PersonPauseModel? =
            if (isPaused && (until == null || until >= today())) PersonPauseModel(until) else null
    }
}
