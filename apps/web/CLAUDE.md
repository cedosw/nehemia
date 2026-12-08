@AGENTS.md

# apps/web

Next.js-App (App Router, React Compiler, Tailwind 4). Teststrategie: `docs/adr/0002-teststrategie.md`, Abschnitt Web-App.

## Befehle

- `pnpm turbo run check-types lint test --filter=web`: Prüfung wie in CI.
- `pnpm --filter web dev`: Entwicklungsserver auf Port 3000. Die API läuft lokal über `cd api && ./gradlew run`.

## Aufbau

- `src/app/`: Routen
- `src/test/`: Test-Setup (Vitest, React Testing Library, MSW)
- Tests liegen als `*.test.ts(x)` neben dem getesteten Code.

UI-Texte sind Deutsch.
