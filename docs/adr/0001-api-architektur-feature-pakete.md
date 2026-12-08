# API-Architektur: Feature-Pakete mit Schichten über Namensendungen, automatisch geprüft

Die API (`api/`) ist nach fachlichen Features geschnitten (`de.fegsb.person`, `de.fegsb.event`, …). Die Schichten innerhalb eines Features stecken in den Namensendungen: `…Controller` → `…Repository` → `…Table`, dazu `…Request` (eingehend) und `…Model` (ausgehend, auch Rückgabe des Repositorys) sowie `@Resource`-Klassen für typsichere Pfade. Daneben gibt es nur `de.fegsb.core` (technische Grundlage und Verdrahtung). Die Regeln sind als Konsist-Tests in `api/src/architectureTest/` festgeschrieben und laufen in `./gradlew verify`. Sie sind die Quelle der Wahrheit, nicht diese Beschreibung.

Grund: Die API wird zu großen Teilen von Agenten weiterentwickelt. Kopplungen, die sich später teuer reparieren lassen, sollen nicht still entstehen, sondern im Gate fehlschlagen.

## Entscheidungen

- **Feature-Pakete, Schichten über Endungen.** Unterpakete sind erlaubt, wenn ein Feature zu groß wird (`song.omr`).
- **Andere Features nur entlang der Freigabeliste** `FEATURE_DEPENDENCIES` (`Codebase.kt`). Jede neue Kante ist eine sichtbare Änderung im Diff. Tabellen anderer Features dürfen für Fremdschlüssel und Joins genutzt werden, solange die Kante freigegeben ist.
- **`core` kennt keine Features**, außer in der Verdrahtung (`configureDependencyInjection.kt`, `MigrationGeneratorMain.kt`).
- **Controller** implementieren `de.fegsb.core.Controller` und `KoinComponent`, bekommen ihre Abhängigkeiten über den Konstruktor und greifen nie auf Tabellen zu.
- **Exposed nur in `…Repository`, `…Table` und `core.db`.** Jede öffentliche Repository-Methode läuft in `transaction { … }` und gibt keine Exposed-Typen heraus.
- **`@Serializable` nur an `…Request` und `…Model`.**
- **HTTP bleibt am Rand.** `io.ktor` nur in Controllern, `@Resource`-Klassen, `core` und `Application.kt`.
- **Eine Top-Level-Klasse pro Datei**, die Datei heißt wie die Klasse.

## Consequences

Die Regeln sind großteils Namens- und Textregeln (Konsist liest Quelltext). Wer eine Klasse bewusst anders benennt, kann einzelne Regeln umgehen. Das Review fängt diesen Rest ab. Bei Kotlin-Updates sind Konsist (0.17.3) und detekt (2.0 alpha) zu beobachten.

Altbefunde von detekt aus der Zeit vor seiner Einführung stehen in `api/config/detekt/baseline-main.xml` und werden per Ticket abgebaut, neuer Code muss die Regeln einhalten.
