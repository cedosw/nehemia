plugins {
    alias(libs.plugins.kotlin.jvm)
    alias(libs.plugins.kotlin.serialization)
    alias(libs.plugins.ktor)
    alias(libs.plugins.detekt)
    alias(libs.plugins.spotless)
}

group = "app.nehemia"
version = "0.1.0"

application {
    mainClass = "app.nehemia.ApplicationKt"
}

kotlin {
    jvmToolchain(21)
    compilerOptions {
        optIn.add("kotlin.RequiresOptIn")
        optIn.add("kotlin.uuid.ExperimentalUuidApi")
    }
}

ktor {
    openApi {
        enabled = true
        codeInferenceEnabled = true
        onlyCommented = false
    }
}

repositories {
    mavenCentral()
}

dependencies {
    implementation(libs.ktor.server.core)
    implementation(libs.ktor.server.core.jvm)
    implementation(libs.ktor.server.netty)
    implementation(libs.ktor.server.config.yaml)
    implementation(libs.ktor.server.content.negotiation)
    implementation(libs.ktor.serialization.kotlinx.json)
    implementation(libs.ktor.server.resources)
    implementation(libs.ktor.server.auth)
    implementation(libs.ktor.server.auth.jwt)
    implementation(libs.ktor.server.status.pages)
    implementation(libs.ktor.server.routing.openapi)

    implementation(libs.koin.ktor)
    implementation(libs.koin.logger.slf4j)

    implementation(libs.exposed.core)
    implementation(libs.exposed.jdbc)
    implementation(libs.exposed.dao)
    implementation(libs.exposed.json)
    implementation(libs.exposed.kotlin.datetime)
    implementation(libs.exposed.migration)
    implementation(libs.exposed.migration.jdbc)
    implementation(libs.postgres)
    implementation(libs.flyway.core)
    implementation(libs.flyway.postgres)

    implementation(libs.angus.mail)
    implementation(libs.logback)
    implementation(libs.kotlinx.datetime)

    testImplementation(libs.kotlin.test.junit)
    testImplementation(libs.strikt.core)
    testImplementation(libs.datafaker)
}

testing {
    suites {
        val test by getting(JvmTestSuite::class) {
            useJUnit()
            targets.all {
                testTask.configure {
                    inputs.file("../betrieb/caddy/Caddyfile").withPropertyName("productionProxy")
                }
            }
        }

        register<JvmTestSuite>("integrationTest") {
            useJUnit()
            dependencies {
                implementation(project())
                implementation(libs.kotlin.test.junit)
                implementation(libs.ktor.server.test.host)
                implementation(libs.ktor.server.test.host.jvm)
                implementation(libs.ktor.client.content.negotiation)
                implementation(libs.ktor.client.resources)
                implementation(libs.test.containers)
                implementation(libs.test.containers.postgres)
                implementation(libs.mockk)
                implementation(libs.greenmail)
                implementation(libs.ical4j)
                implementation(libs.strikt.core)
                implementation(libs.strikt.mockk)
                implementation(libs.datafaker)
            }
            targets.all {
                testTask.configure {
                    shouldRunAfter(test)
                    inputs.file("openapi.json").withPropertyName("checkedInOpenApiSpec")
                    inputs.file("../betrieb/compose.yml").withPropertyName("productionStack")
                }
            }
        }

        register<JvmTestSuite>("architectureTest") {
            useJUnit()
            dependencies {
                implementation(libs.kotlin.test.junit)
                implementation(libs.konsist)
                implementation(libs.strikt.core)
            }
            targets.all {
                testTask.configure {
                    // Konsist liest den Quelltext aller Source-Sets, Gradle muss ihn als Input kennen (sonst UP-TO-DATE).
                    inputs.files(fileTree("src")).withPropertyName("allSources")
                }
            }
        }
    }
}

configurations["integrationTestImplementation"].extendsFrom(configurations.implementation.get())

detekt {
    buildUponDefaultConfig = true
    config.setFrom(file("config/detekt/detekt.yml"))
    parallel = true
}

spotless {
    kotlin {
        target("src/**/*.kt")
        ktlint(libs.versions.ktlint.get())
            .editorConfigOverride(
                mapOf(
                    "ktlint_standard_no-unit-return" to "disabled",
                    "ktlint_standard_no-wildcard-imports" to "disabled",
                    "ktlint_standard_filename" to "disabled",
                ),
            )
    }
    kotlinGradle {
        target("*.gradle.kts")
        ktlint(libs.versions.ktlint.get())
    }
}

// Das Plugin hängt `detekt` (ohne Typauflösung) an `check`. Geprüft wird über detektMain in verify.
tasks.named("detekt") {
    enabled = false
}

val verify by tasks.registering {
    group = "verification"
    description =
        "Prüft Format (Spotless), Code-Qualität (detekt), Architektur-Regeln (Konsist) und Unit-Tests, ohne Docker."
    dependsOn("spotlessCheck", "detektMain", "architectureTest", "test")
}

tasks.check {
    dependsOn(verify, "integrationTest")
}

tasks.register<JavaExec>("exportOpenApi") {
    group = "documentation"
    description = "Schreibt die OpenAPI-Spec der API nach openapi.json. Nach jeder Routenänderung ausführen."
    classpath = sourceSets.main.get().runtimeClasspath
    mainClass = "app.nehemia.OpenApiExportMainKt"
    args(layout.projectDirectory.file("openapi.json").asFile.path)
}
