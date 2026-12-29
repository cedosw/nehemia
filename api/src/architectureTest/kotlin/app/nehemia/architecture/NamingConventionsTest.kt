package app.nehemia.architecture

import com.lemonappdev.konsist.api.verify.assertTrue
import strikt.api.expectThat
import strikt.assertions.isEmpty
import strikt.assertions.isNotEmpty
import java.io.File
import kotlin.test.Test

private val SNAKE_CASE = Regex("^[a-z][a-z0-9]*(_[a-z0-9]+)*$")

private val MIGRATION_FILE_NAME = Regex("""^V[0-9]+__[a-z][a-z0-9]*(_[a-z0-9]+)*\.sql$""")

private val TABLE_HEADER = Regex(""":\s*(?:Abstract)?Table\(\s*"([^"]*)"""")

class NamingConventionsTest {
    @Test
    fun `Tabellennamen sind snake_case`(): Unit {
        productionScope.objects().filter { it.name.endsWith("Table") }.assertTrue(
            additionalMessage = "Der Tabellenname in `object …Table : AbstractTable(\"…\")` ist snake_case im " +
                "Plural (z. B. `song_assets`). $ADR",
        ) { table -> TABLE_HEADER.find(table.text)?.groupValues?.get(1)?.let { SNAKE_CASE.matches(it) } == true }
    }

    @Test
    fun `Migrationsdateien heissen V n __ beschreibung_in_snake_case punkt sql und Nummern sind eindeutig`(): Unit {
        val migrations = File("src/main/resources/db/migration").listFiles().orEmpty().map { it.name }
        expectThat(migrations).describedAs("Migrationen unter src/main/resources/db/migration").isNotEmpty()

        expectThat(migrations.filterNot { MIGRATION_FILE_NAME.matches(it) })
            .describedAs("Migrationen heißen `V<n>__<beschreibung_in_snake_case>.sql`")
            .isEmpty()
        expectThat(migrations.groupBy { it.substringBefore("__") }.filterValues { it.size > 1 }.keys)
            .describedAs("Jede Migrationsnummer kommt nur einmal vor")
            .isEmpty()
    }
}
