package app.nehemia.architecture

import com.lemonappdev.konsist.api.verify.assertFalse
import com.lemonappdev.konsist.api.verify.assertTrue
import strikt.api.expectThat
import strikt.assertions.isEmpty
import strikt.assertions.isNotEmpty
import kotlin.test.Test

class ArchitectureTest {
    private val files = productionScope.files
    private val featureFiles = files.filter { it.feature != null }

    @Test
    fun `die Regeln sehen den Produktionscode`(): Unit {
        expectThat(files).describedAs("Konsist findet keine Produktionsdateien.").isNotEmpty()
        expectThat(featureFiles).describedAs("Konsist findet keine Feature-Pakete.").isNotEmpty()
    }

    @Test
    fun `Pakete sind core oder ein Feature`(): Unit {
        files.assertTrue(
            additionalMessage = "Erlaubt sind nur app.nehemia (Application.kt), app.nehemia.core(.*) und " +
                "app.nehemia.<feature>(.*) (englisch, Singular, kleingeschrieben). $ADR",
        ) { it.isRoot || it.isCore || it.feature != null }
    }

    @Test
    fun `jedes Feature steht in der Freigabeliste`(): Unit {
        featureFiles.assertTrue(
            additionalMessage = "Neues Feature? In FEATURE_DEPENDENCIES (Codebase.kt) eintragen. $ADR",
        ) { it.feature in FEATURE_DEPENDENCIES }
    }

    @Test
    fun `die Freigabeliste hat keine Zyklen`(): Unit {
        fun reaches(from: String, target: String, seen: Set<String> = emptySet()): Boolean =
            FEATURE_DEPENDENCIES[from].orEmpty().any { it == target || (it !in seen && reaches(it, target, seen + it)) }

        val cyclic = FEATURE_DEPENDENCIES.keys.filter { reaches(it, it) }
        expectThat(cyclic).describedAs("Zyklische Feature-Abhängigkeiten in FEATURE_DEPENDENCIES. $ADR").isEmpty()
    }

    @Test
    fun `core kennt Features nur in der Verdrahtung`(): Unit {
        files.filter { it.isCore && it.name !in CORE_WIRING_FILES }.assertFalse(
            additionalMessage = "core ist die technische Grundlage. Nur ${CORE_WIRING_FILES.joinToString()} " +
                "dürfen Features importieren (Koin-Modul, Migrationsgenerator). $ADR",
        ) { file -> file.imports.any { featureOfImport(it.name) != null } }
    }

    @Test
    fun `andere Features nur entlang der Freigabeliste`(): Unit {
        featureFiles.assertTrue(
            additionalMessage = "Ein Feature darf ein anderes nur nutzen, wenn die Kante in FEATURE_DEPENDENCIES " +
                "steht. Neue Kanten sind eine bewusste Entscheidung im Diff. $ADR",
        ) { file ->
            val own = file.feature
            file.imports
                .mapNotNull { featureOfImport(it.name) }
                .filter { it != own }
                .all { it in FEATURE_DEPENDENCIES[own].orEmpty() }
        }
    }

    @Test
    fun `Controller implementieren Controller und KoinComponent`(): Unit {
        productionScope.classes().filter { it.name.endsWith("Controller") }.assertTrue(
            additionalMessage = "Controller implementieren app.nehemia.core.Controller und KoinComponent und " +
                "registrieren ihre Routen in registerRoutes(route). $ADR",
        ) { it.hasParentWithName("Controller") && it.hasParentWithName("KoinComponent") }
    }

    @Test
    fun `Controller greifen nie auf Table zu`(): Unit {
        files.filter { it.hasSuffix("Controller") }.assertFalse(
            additionalMessage = "Controller nutzen Repositories, nie …Table oder Exposed direkt. $ADR",
        ) { wordRegex("""[A-Z]\w*Table""").containsMatchIn(it.text) }
    }

    @Test
    fun `Exposed nur in Repository und Table eines Features und in core-db`(): Unit {
        files.filter { it.importsStartingWith("org.jetbrains.exposed").isNotEmpty() }.assertTrue(
            additionalMessage = "org.jetbrains.exposed darf nur in …Repository und …Table eines Features und in " +
                "app.nehemia.core.db importiert werden. $ADR",
        ) { it.isCoreDb || (it.feature != null && it.hasSuffix("Repository", "Table")) }
    }

    @Test
    fun `Transaktionen nur im Repository und in core-db`(): Unit {
        files.filter { it.importsStartingWith("org.jetbrains.exposed.v1.jdbc.transactions").isNotEmpty() }
            .assertTrue(
                additionalMessage = "transaction { … } steht nur in …Repository (jede öffentliche Methode) und in " +
                    "app.nehemia.core.db. $ADR",
            ) { it.isCoreDb || it.hasSuffix("Repository") }
    }

    @Test
    fun `Tabellen sind Objekte`(): Unit {
        productionScope.classes().filter { it.name.endsWith("Table") && !it.hasAbstractModifier }.assertTrue(
            additionalMessage = "…Table ist ein `object`, das von AbstractTable erbt (Table nur für Tabellen mit " +
                "zusammengesetztem Primärschlüssel). $ADR",
        ) { false }
    }

    @Test
    fun `Exposed-Typen verlassen das Repository nicht`(): Unit {
        productionScope.classes().filter { it.name.endsWith("Repository") }
            .flatMap { repository -> repository.functions().filter { !it.hasPrivateModifier } }
            .assertFalse(
                additionalMessage = "Öffentliche Repository-Funktionen nehmen …Request oder einfache Typen und " +
                    "liefern …Model oder einfache Typen, nie ResultRow, Query, Op, Column oder Table. $ADR",
            ) { function ->
                val signature = function.parameters.joinToString(" ") { it.type.text } + " " +
                    function.returnType?.text.orEmpty()
                wordRegex("""(ResultRow|Query|Op|Column|Table|[A-Z]\w*Table)""").containsMatchIn(signature)
            }
    }

    @Test
    fun `Serializable nur an Request und Model`(): Unit {
        productionScope.classes().filter { it.hasAnnotationWithName("Serializable") }.assertTrue(
            additionalMessage = "@Serializable nur an …Request (eingehend) und …Model (ausgehend). $ADR",
        ) { it.name.endsWith("Request") || it.name.endsWith("Model") }
    }

    @Test
    fun `Ktor nur in Controller, Resource, core und Application`(): Unit {
        files.filter { it.importsStartingWith("io.ktor").isNotEmpty() }.assertTrue(
            additionalMessage = "io.ktor darf nur in …Controller, @Resource-Klassen, app.nehemia.core und " +
                "Application.kt importiert werden. $ADR",
        ) { file ->
            file.isRoot || file.isCore || file.hasSuffix("Controller") ||
                file.classes().any { it.hasAnnotationWithName("Resource") }
        }
    }

    @Test
    fun `Controller antworten Fehler nicht selbst`(): Unit {
        files.filter { it.hasSuffix("Controller") }.assertFalse(
            additionalMessage = "Fehlerantworten entstehen zentral als Problem Details: fachliche Exception aus core " +
                "werfen statt einen Fehlerstatus in einem Controller zu verwenden (erlaubt nur als Argument von " +
                "describeJson). $ADR",
        ) { file -> errorStatusReferences(file.text).isNotEmpty() }
    }
}
