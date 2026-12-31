package app.nehemia.core

import org.junit.Test
import strikt.api.expectThat
import strikt.assertions.contains
import java.io.File

class CaddySecretFilterTest {
    @Test
    fun shouldFilterThePathOfCalendarSubscriptionsFromTheProxyLog() {
        val caddyfile = File("../betrieb/caddy/Caddyfile").readText()
        val secretPath = "$API_PATH$CALENDAR_FEED_PATH/"

        expectThat(caddyfile).contains("request>uri regexp $secretPath[^?]+ ${secretPath}gekuerzt")
    }
}
