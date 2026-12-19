@AGENTS.md

# apps/web

Next.js-App (App Router, React Compiler, Tailwind 4). Teststrategie: `docs/adr/0002-teststrategie.md`, Abschnitt Web-App.

## Befehle

- `pnpm turbo run check-types lint test --filter=web`: Prüfung wie in CI.
- `pnpm --filter web dev`: Entwicklungsserver auf Port 3000. Die API läuft lokal über `cd api && ./gradlew run`.

## Aufbau

- `src/app/`: Routen
- `src/test/`: Test-Setup (Vitest, React Testing Library, MSW). `server` aus `src/test/server.ts` ersetzt die API, Tests
  registrieren ihre Antworten mit `server.use(http.get(…))`. Ein Aufruf ohne Handler schlägt fehl.
- Tests liegen als `*.test.ts(x)` neben dem getesteten Code.

UI-Texte sind Deutsch.

## Design

Vor jeder Änderung an der Oberfläche `DESIGN.md` lesen. Komponenten kommen aus shadcn (`src/components/ui/`, ergänzen mit
`pnpm dlx shadcn@latest add <name>`), Farben nur über Tokens aus `src/app/globals.css`, nie als feste Werte.

## API-Client

Die API wird über `@repo/api-client` (`packages/api-client`) aufgerufen, nicht über handgeschriebene Typen oder `fetch`.
Der Client ist aus `api/openapi.json` generiert (`pnpm turbo run generate`, Ausgabe unter `src/generated/`, nicht
eingecheckt) und validiert Antworten mit zod. Die Funktionen heißen wie die `operationId` der API (`listPersons`), die
Basis-URL übergibst du als Option (`listPersons({ baseUrl })`).
