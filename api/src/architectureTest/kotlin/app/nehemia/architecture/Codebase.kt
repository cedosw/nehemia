package app.nehemia.architecture

import com.lemonappdev.konsist.api.Konsist
import com.lemonappdev.konsist.api.declaration.KoClassDeclaration
import com.lemonappdev.konsist.api.declaration.KoFileDeclaration
import com.lemonappdev.konsist.api.declaration.KoInterfaceDeclaration
import com.lemonappdev.konsist.api.declaration.KoObjectDeclaration
import com.lemonappdev.konsist.api.declaration.KoTypeAliasDeclaration
import com.lemonappdev.konsist.api.provider.KoNameProvider

const val ADR = "Siehe docs/adr/0001-api-architektur-feature-pakete.md."
const val TEST_ADR = "Siehe docs/adr/0002-teststrategie.md."

val FEATURE_DEPENDENCIES: Map<String, Set<String>> = mapOf(
    "ministry" to emptySet(),
    "person" to setOf("ministry"),
    "user" to setOf("person", "ministry"),
    "event" to setOf("person", "ministry"),
    "availability" to setOf("ministry", "event", "person", "user"),
    "notification" to setOf("availability", "person", "user"),
    "song" to emptySet(),
    "media" to emptySet(),
    "calendar" to setOf("event", "user"),
)

val CORE_WIRING_FILES = setOf("configureDependencyInjection", "MigrationGeneratorMain")

private const val ROOT = "app.nehemia"
private const val CORE = "$ROOT.core"
private const val CORE_DB = "$CORE.db"
private val FEATURE_PACKAGE = Regex("""^app\.nehemia\.([a-z][a-z0-9]*)(\.[a-z][a-z0-9]*)*$""")

val productionScope = Konsist.scopeFromProduction()

val allFiles: List<KoFileDeclaration> by lazy { Konsist.scopeFromProject().files }

fun sourceSetFiles(sourceSetName: String): List<KoFileDeclaration> = allFiles.filter {
    it.sourceSetName == sourceSetName
}

private val TEST_ANNOTATIONS = setOf("Test")

fun KoFileDeclaration.testClasses(): List<KoClassDeclaration> = classes().filter { it.isTestClass }

val KoClassDeclaration.isTestClass: Boolean
    get() = functions().any { function -> function.annotations.any { it.name in TEST_ANNOTATIONS } }

fun KoFileDeclaration.topLevelTypes(): List<KoNameProvider> = declarations(includeNested = false, includeLocal = false)
    .filter {
        it is KoClassDeclaration || it is KoInterfaceDeclaration || it is KoObjectDeclaration ||
            it is KoTypeAliasDeclaration
    }.filterIsInstance<KoNameProvider>()

val KoFileDeclaration.packageName: String get() = packagee?.name.orEmpty()

val KoFileDeclaration.isRoot: Boolean get() = packageName == ROOT

val KoFileDeclaration.isCore: Boolean
    get() = packageName == CORE || packageName.startsWith("$CORE.")

val KoFileDeclaration.isCoreDb: Boolean
    get() = packageName == CORE_DB || packageName.startsWith("$CORE_DB.")

val KoFileDeclaration.feature: String? get() = featureOf(packageName)

fun featureOf(packageName: String): String? =
    FEATURE_PACKAGE.find(packageName)?.groupValues?.get(1)?.takeUnless { it == "core" }

fun featureOfImport(importName: String): String? = featureOf(importName.substringBeforeLast('.'))

fun KoFileDeclaration.hasSuffix(vararg suffixes: String): Boolean = suffixes.any { name.endsWith(it) }

fun KoFileDeclaration.importsStartingWith(prefix: String) = imports.filter { it.name.startsWith(prefix) }

fun wordRegex(pattern: String) = Regex("""\b$pattern\b""")
