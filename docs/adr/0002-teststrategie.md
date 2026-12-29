# Teststrategie: Integrationstests über HTTP als Standard, Unit-Tests nur für reine Logik

Die API wird zu großen Teilen von Agenten gebaut. Die Tests sollen deshalb belegen, dass sich das System so verhält, wie es ein Client sieht.

- **Integrationstests** (`src/integrationTest`, Endung `…IntegrationTest`, erben von `app.nehemia.testclasses.BaseTest`) sind der Standard für jedes Akzeptanzkriterium. Sie schicken echte HTTP-Requests über `testApp { … }` mit dem `httpClient` und typisierten Resources an die echt verdrahtete App mit echter Postgres (Testcontainers). Testdaten entstehen über die API, zufällig mit dem `faker` aus `BaseTest` (z. B. `randomPersonRequest()`).
- **Unit-Tests** (`src/test`, Endung `…Test`) gibt es nur für reine Logik ohne I/O. Sie laufen ohne Docker in `./gradlew verify`.
- **Assertions nur mit Strikt**, zuerst den HTTP-Status, dann den Body.

Die Regeln sind als Konsist-Tests festgeschrieben (`TestStrategyTest`) und laufen in `./gradlew verify`. `./gradlew check` (CI) umfasst zusätzlich die Integrationstests.

## Web-App

- **Vitest mit jsdom und React Testing Library.** Seiten und Komponenten werden über das gerendert und abgefragt, was eine Person sieht (Text, Rolle, Label).
- **Die API wird nur auf Höhe von `fetch` ersetzt, mit MSW.** Keine Mocks eigener Module, `vi.mock` nur für Module, die in jsdom nicht laufen.
- **Kein E2E.** Was nur im Browser prüfbar ist, steht im PR als Checkliste „Im Browser prüfen“.

Die Web-App prüft sich samt ihren Paketen (u. a. `@repo/ui`) mit `pnpm turbo run check-types lint test --filter=web...`, in CI über `.github/workflows/ts.yml`.

## Consequences

Integrationstests brauchen Docker und sind langsamer. `verify` bleibt schnell, `check` umfasst beides.

## App

Die App (`apps/mobile`) testet mit Jest (`jest-expo`) und React Native Testing Library, Abläufe über `renderRouter` von
Expo Router. Die API wird wie im Web nur auf Höhe von `fetch` ersetzt, aber nicht mit MSW, das unter Jest nicht läuft
(ESM), sondern mit `src/test/fakeApi.ts`. Als Fremdmodule werden nur `expo-secure-store`, `expo-notifications` und das native Modul hinter `Appearance` gemockt, weil alle drei ein Gerät brauchen.
