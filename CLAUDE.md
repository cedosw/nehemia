## Projekt

Nehemia ist eine Open-Source-Gemeindeverwaltung (Paketpräfix `app.nehemia`). Sie führt Personen und ihre Nutzerkonten
mit Rollen, plant Veranstaltungen samt Diensteinteilung, verwaltet Lieder mit Noten und Akkorden (inklusive
Notenerkennung) und Mediendateien. Backend in Kotlin/Ktor unter `api/`, Web-App in Next.js unter `apps/web/`, native App
für Mitarbeiter in Expo unter `apps/mobile/`.

Verbindliche Begriffe: `CONTEXT.md`. Entscheidungen: `docs/adr/`.
Bei Widerspruch zwischen Code-Kommentaren, Tickets und CONTEXT.md gewinnt CONTEXT.md.
Vor Änderungen an `api/` zuerst `api/CLAUDE.md` lesen, vor Änderungen an `apps/web/` zuerst `apps/web/CLAUDE.md`, vor
Änderungen an `apps/mobile/` zuerst `apps/mobile/CLAUDE.md`. Designregeln, Bausteine und Tokens für alle
Oberflächen: `packages/design-tokens/DESIGN.md`, Mockups: `docs/ui/README.md`.

**Bis zum Livegang gibt es keine Bestandsdaten.** Es existiert keine Produktivdatenbank, lokale Daten sind Testdaten.
Deshalb gibt es keine Datenmigration oder Zuordnung vorhandener Daten, keine Logik, die vorhandene Einträge nachträglich
korrigiert, und keine Abwärtskompatibilität für alte API-Parameter. Migrationen dürfen leere Tabellen voraussetzen, die
lokale DB wird bei Bedarf zurückgesetzt. Ab dem Livegang gilt das Gegenteil: Bestandsdaten werden migriert, und
API-Änderungen bleiben abwärtskompatibel.

## Monorepo

- `api/`: Ktor-Backend, Gradle (`./gradlew verify`, `./gradlew check`)
- `apps/web/`: Next.js-Web-App
- `apps/mobile/`: Expo-App (React Native) für Mitarbeiter
- `apps/keycloak/`: Anmeldeseite als Login-Theme für Keycloak (Keycloakify, Vite), aus den Bausteinen von `@repo/ui`.
  Sein Dockerfile baut das Keycloak-Image für lokal und Betrieb. Vor einem Update von Keycloak `README.md`, Abschnitt
  „Keycloak anheben“ lesen.
- `packages/`: geteilte TypeScript-Konfiguration (`typescript-config`, `eslint-config` mit der Lint-Regel für
  Designtokens), `design-tokens` (Farben und Designregeln für Web und App) und `api-client`, der TypeScript-Client, der
  aus `api/openapi.json` generiert wird, `availability` (UI-freie Logik der Verfügbarkeitsabfrage für Web und App) und `ui`
  (`@repo/ui`, die Web-Komponenten ohne fachliche Logik mit Storybook, ADR 0007)
- `docker-compose.yml`: Postgres, Keycloak und Mailpit für die lokale Entwicklung
- TypeScript-Teil: pnpm-Workspace mit Turborepo, `pnpm turbo run check-types lint test`

## Code

Namen statt Kommentare: Variablen, Funktionen und Klassen werden so benannt, dass sie sich selbst erklären. Ein Kommentar steht nur dort, wo etwas ohne ihn nicht zu verstehen wäre und ein Name dafür unzumutbar lang würde, z. B. ein nicht offensichtlicher Grund. Kommentare, die den Code nacherzählen, gibt es nicht.

Code-Namen sind Englisch: Variablen, Funktionen, Klassen, Komponenten, Hooks, Dateien und Pakete, in allen Teilen des
Repos einschließlich `betrieb/`. Für Fachbegriffe gilt der Name unter _Im Code_ in `CONTEXT.md`. Deutsch bleiben Texte
für Nutzer, Ausgaben im Log, Doku, Commits, Issues und die Routen der Web-App.

## Sprache

Keine Gender-Sonderzeichen im gesamten Projekt, weder in Code, UI-Texten und Fehlermeldungen noch in Dokumentation,
ADRs und Issues, weil sie die Lesbarkeit verschlechtern. Ausgeschlossen sind Formen mit Doppelpunkt, Sternchen,
Unterstrich, Schrägstrich oder Binnen-I („Nutzer:innen", „Nutzer*innen", „Nutzer_innen", „Nutzer/-innen",
„NutzerInnen"). Standard ist das generische Maskulinum („Nutzer", „Mitarbeiter"). Doppelnennungen („Nutzerinnen und
Nutzer") und Partizipformen („Mitarbeitende") sind erlaubt.

## Agent skills

### Issue tracker

Issues leben als GitHub Issues in `cedosw/nehemia`, verwaltet über die `gh` CLI. Siehe `docs/agents/issue-tracker.md`.

Ein Ticket wird immer mit dem Skill `/ticket <nr>` umgesetzt, fortgesetzt oder abgegeben, nie nach eigenem Ablauf.
Der Skill startet selbst einen Sonnet-Subagenten mit eigenem Worktree. Mehrere Tickets parallel aus einem Chat
laufen über den Subagenten `ticket` (`.claude/agents/ticket.md`), pro Ticket eine Instanz. Er folgt demselben Skill.
Siehe `docs/agents/issue-tracker.md`, Abschnitt „Ablauf“.

### Domain docs

Single-context: ein `CONTEXT.md` + `docs/adr/` im Repo-Root für die gesamte Nehemia-Domäne. Siehe
`docs/agents/domain.md`.
