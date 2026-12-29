package app.nehemia.user

import strikt.api.expectThat
import strikt.assertions.all
import strikt.assertions.hasSize
import strikt.assertions.isEqualTo
import strikt.assertions.isGreaterThanOrEqualTo
import kotlin.test.Test

class TemporaryPasswordGeneratorTest {
    @Test
    fun `erzeugt verschiedene Passwörter ohne leicht verwechselbare Zeichen`() {
        val passwords = List(200) { TemporaryPasswordGenerator.generate() }

        expectThat(passwords.toSet()).hasSize(passwords.size)
        expectThat(passwords).all {
            get { length }.isGreaterThanOrEqualTo(16)
            get { none { it in "0O1lI" } }.isEqualTo(true)
        }
    }
}
