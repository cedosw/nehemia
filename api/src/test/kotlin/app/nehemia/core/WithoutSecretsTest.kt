package app.nehemia.core

import org.junit.Test
import strikt.api.expectThat
import strikt.assertions.isEqualTo

class WithoutSecretsTest {
    @Test
    fun shouldShortenPathOfCalendarSubscription() {
        expectThat("/api/v1/calendar/geheim.ics?x=1".withoutSecrets()).isEqualTo("/api/v1/calendar/[gekuerzt]?x=1")
    }

    @Test
    fun shouldKeepOtherPaths() {
        val path = "/api/v1/users/current/calendar-subscription"

        expectThat(path.withoutSecrets()).isEqualTo(path)
    }
}
