plugins {
    kotlin("jvm") version "2.3.10"
    application
}

kotlin {
    jvmToolchain(21)
}

dependencies {
    testImplementation(kotlin("test-junit"))
}

application {
    mainClass = "MainKt"
}
