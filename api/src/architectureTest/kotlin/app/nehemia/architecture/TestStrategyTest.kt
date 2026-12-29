package app.nehemia.architecture

import com.lemonappdev.konsist.api.verify.assertFalse
import com.lemonappdev.konsist.api.verify.assertTrue
import kotlin.test.Test

private val FOREIGN_ASSERTION_PREFIXES = listOf(
    "kotlin.test.assert",
    "kotlin.test.fail",
    "kotlin.test.expect",
    "kotlin.test.*",
    "org.junit.Assert",
    "org.junit.jupiter.api.Assertions",
    "org.assertj",
    "com.willowtreeapps.assertk",
    "io.kotest.matchers",
)

private val STRIKT_CALL = Regex("""\bexpect\w*\s*[<({]""")

private val KONSIST_CALL = Regex("""\bassert(True|False)\s*[<({]""")

private val DATABASE_TEST_PREFIXES = listOf("org.testcontainers", "org.jetbrains.exposed", "app.nehemia.testclasses")

class TestStrategyTest {
    @Test
    fun `Assertions nur mit Strikt`(): Unit {
        allFiles.assertFalse(
            additionalMessage = "Regel „Assertions nur mit Strikt“: expectThat(…) statt kotlin.test.assert*, " +
                "org.junit.Assert, AssertJ, AssertK oder Kotest-Matchers. $TEST_ADR",
        ) { file -> file.imports.any { import -> FOREIGN_ASSERTION_PREFIXES.any { import.name.startsWith(it) } } }
    }

    @Test
    fun `jede Testfunktion ruft Strikt auf`(): Unit {
        testFunctions().assertTrue(
            additionalMessage = "Regel „Jeder Test prüft etwas“: Jede Testfunktion ruft Strikt auf (expectThat, " +
                "expect, expectCatching, expectThrows) oder eine Hilfsfunktion, deren Name mit `expect` beginnt. " +
                "In src/architectureTest zählen zusätzlich assertTrue/assertFalse von Konsist. $TEST_ADR",
        ) { function ->
            STRIKT_CALL.containsMatchIn(function.text) ||
                (
                    function.containingFile.sourceSetName == "architectureTest" &&
                        KONSIST_CALL.containsMatchIn(function.text)
                    )
        }
    }

    @Test
    fun `Unit-Tests kennen weder Testcontainers noch Exposed noch die Integrationstest-Helfer`(): Unit {
        sourceSetFiles("test").assertFalse(
            additionalMessage = "Regel „Unit-Tests ohne I/O“: src/test importiert weder org.testcontainers noch " +
                "org.jetbrains.exposed noch app.nehemia.testclasses. Tests mit Datenbank gehören nach " +
                "src/integrationTest und heißen …IntegrationTest. $TEST_ADR",
        ) { file -> file.imports.any { import -> DATABASE_TEST_PREFIXES.any { import.name.startsWith(it) } } }
    }

    @Test
    fun `Unit-Tests enden auf Test aber nicht auf IntegrationTest`(): Unit {
        sourceSetFiles("test").flatMap { it.testClasses() }.assertTrue(
            additionalMessage = "Regel „Unit-Test-Benennung“: Testklassen in src/test heißen …Test, nicht " +
                "…IntegrationTest. $TEST_ADR",
        ) { it.name.endsWith("Test") && !it.name.endsWith("IntegrationTest") }
    }

    @Test
    fun `Integrationstests enden auf IntegrationTest und erben von BaseTest`(): Unit {
        sourceSetFiles("integrationTest").flatMap { it.testClasses() }.assertTrue(
            additionalMessage = "Regel „Integrationstest“: Testklassen in src/integrationTest heißen " +
                "…IntegrationTest und erben von app.nehemia.testclasses.BaseTest. $TEST_ADR",
        ) { it.name.endsWith("IntegrationTest") && it.hasParentWithName("BaseTest") }
    }

    private fun testFunctions() = allFiles.flatMap { it.classes(includeNested = true) }
        .flatMap { it.functions() }
        .filter { function -> function.annotations.any { it.name == "Test" } }
}
