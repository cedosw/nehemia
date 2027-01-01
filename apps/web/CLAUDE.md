@AGENTS.md

# apps/web

Next.js-App (App Router, React Compiler, Tailwind 4). Teststrategie: `docs/adr/0002-teststrategie.md`, Abschnitt Web-App.

## Befehle

- `pnpm turbo run check-types lint test --filter=web...`: prüft Web-App samt ihren Paketen (u. a. `@repo/ui`). CI prüft alles.
- `pnpm --filter web dev`: Entwicklungsserver auf Port 3000. Die API läuft lokal über `cd api && ./gradlew run`.

## Aufbau

- `src/app/`: Routen
- `src/test/`: Test-Setup (Vitest, React Testing Library, MSW). `server` aus `src/test/server.ts` ersetzt die API, Tests
  registrieren ihre Antworten mit `server.use(http.get(…))`. Ein Aufruf ohne Handler schlägt fehl.
- Tests liegen als `*.test.ts(x)` neben dem getesteten Code.

UI-Texte sind Deutsch.

## Design

Vor jeder Änderung an der Oberfläche `DESIGN.md` und `packages/design-tokens/DESIGN.md` lesen. Komponenten ohne fachliche Logik kommen aus `@repo/ui` (`packages/ui`): shadcn unter `src/components/ui/` (ergänzen im
Ordner `packages/ui` mit `pnpm dlx shadcn@latest add <name>`), eigene Bausteine wie `PageHeader`, `PageContent`, `Field`,
`ConfirmDialog` oder `DeleteWithConfirm` unter `src/components/`, je mit einer Story unter `stories/`
(`pnpm --filter @repo/ui storybook`). Import als `@repo/ui/components/PageHeader` bzw. `@repo/ui/components/ui/button`.
In `apps/web/src/components/` bleibt, was Routen, Sitzung, API oder Fachbegriffe kennt.

Farben nur über Tokens aus `packages/design-tokens/theme.css` (eingebunden in `packages/ui/src/styles/globals.css`, das `src/app/globals.css` importiert und das keine eigenen Farbwerte enthält), nie als feste Werte. `pnpm turbo run lint` prüft das (Regel `design/nur-farb-tokens` aus `@repo/eslint-config/design-tokens`, `packages/ui/src/components/ui/` ausgenommen): jedes String-Literal und jeder Template-String ist geprüft, auch Konstanten und Objekte. Zusammengesetzte Klassen wie `bg-${farbe}-500` sind nicht erkennbar und verboten. Feste Farbwerte (`bg-[#…]`), Farbklassen der
Tailwind-Standardpalette (`text-blue-600`) und Farbeigenschaften in `style` schlagen fehl.

Schriftgrößen nur aus der Skala in `packages/design-tokens/DESIGN.md`. Das prüft die Regel `design/schriftskala`, auch in
`packages/ui/src/components/ui/`. Nach `shadcn add` dort fremde Größen (`text-lg`, `text-[0.8rem]`, `text-xs`) ersetzen.

## API-Client

Die API wird über `@repo/api-client` (`packages/api-client`) aufgerufen, nicht über handgeschriebene Typen oder `fetch`.
Der Client ist aus `api/openapi.json` generiert (`pnpm turbo run generate`, Ausgabe unter `src/generated/`, nicht
eingecheckt) und validiert Antworten mit zod. Die Funktionen heißen wie die `operationId` der API (`listPersons`), die
Basis-URL übergibst du als Option (`listPersons({ baseUrl })`).

## Anmeldung und API-Aufrufe

- Anmeldung über Auth.js mit Keycloak (`src/auth.ts`, öffentlicher Client mit PKCE, Sitzung als verschlüsseltes Cookie).
  `src/proxy.ts` verlangt sie für alle Routen außer `/anmelden`, `/anmeldung-wiederholen`, `/anmeldung-fehlgeschlagen`, `/api/auth/`, `/l/`, `/.well-known/` und statische Dateien (`/_next/static`, `/_next/image`, `favicon.ico`, ausgenommen über Präfix, nicht über die
  Endung) und das Favicon `/icon.svg`. `favicon.ico` braucht es neben `icon.svg` als Datei, weil Healthcheck und
  Prüfungen unter `betrieb/` es abrufen. Es wird aus Tokens und Zeichnung erzeugt (`packages/design-tokens/favicon.mjs`). Das Layout von `(planer)` leitet ohne Sitzung selbst zur Anmeldung.
  `/api/auth/session` ist gesperrt, weil die Sitzung das Access-Token enthält. Abmelden beendet auch die Keycloak-Sitzung.
- Scheitert die Anmeldung, zeigt `pages.error` nicht auf die Seite von Auth.js, sondern auf `/anmeldung-wiederholen`. Meist fehlt
  beim Rücksprung nur das PKCE-Cookie (Anmeldeseite zu lange offen, Callback-Adresse erneut aufgerufen), während die
  Sitzung bei Keycloak schon besteht. Deshalb beginnt die Route einmal selbst eine neue Anmeldung und zeigt erst nach
  einem weiteren Fehlschlag `/anmeldung-fehlgeschlagen`, sonst entstünde bei einem Konfigurationsfehler eine Schleife.
  Damit die Check-Cookies so lange gelten wie die Anmeldeseite (30 Minuten), ist `@auth/core` gepatcht
  (`patches/`): Ohne Patch läuft ihr Inhalt fest nach 15 Minuten ab. Vor einem Update von Auth.js den Patch prüfen.
- Umleitungen des Proxys und der Auth-Callback nutzen den `Host` der Anfrage (`src/auth/requestOrigin.ts`), nicht den Host, an den Next gebunden ist. So läuft die App auch unter `devbox` statt `localhost`. `proxy.ts` exportiert eine benannte Funktion `proxy`, die das Promise von `auth(…)` (Lazy-Konfiguration) abwartet.
- Umgebungsvariablen: `API_URL`, `KEYCLOAK_ISSUER`, `KEYCLOAK_CLIENT_ID`, `AUTH_SECRET` (siehe `.env.example`). Optional `APPLE_TEAM_ID` und `ANDROID_CERT_SHA256_FINGERPRINTS` für die App Links (siehe unten).
- Serverseitige API-Aufrufe: `listPersons(await apiOptions())` (`src/api/apiOptions.ts`, setzt Basis-URL und Token),
  eingepackt in `callApi(...)` (`src/api/callApi.ts`). `callApi` leitet bei 401 auf `/anmelden?erneut=1` (Keycloak zeigt dann das Anmeldeformular, damit ein dauerhaft abgelehntes
  Token keine Schleife erzeugt) und liefert sonst
  `{ ok, data }` oder `{ ok: false, failure }`. Bei einem Fehler rendert die Seite `<ApiFailureView failure={…} />`
  (403 `KEINE_BERECHTIGUNG` als Seite „Keine Berechtigung“, sonst der Text aus `src/api/errorMessages.ts`, ohne
  eigenen Text eine allgemeine Meldung). Neue Fehlercodes mit eigenem Text kommen in `errorMessages.ts`. Server Actions zeigen den Text aus `errorMessages.ts` auch bei `KEINE_BERECHTIGUNG` („Dafür fehlt dir die Berechtigung.“), weil die Seite selbst geladen ist.
- Unter `/l/[token]` kommen die Fehlertexte nicht aus `errorMessages.ts`, sondern aus `employeeErrorMessage`
  (`@repo/availability`), damit Web und App gleich lauten.
- Sperrt oder entfernt das Bestätigen einer Rückfrage den auslösenden Knopf, bekommt `ConfirmDialog` bzw.
  `DeleteWithConfirm` mit `focusAfterConfirm` den Abschnitt oder die Überschrift (`tabIndex={-1}`), bei einem eigenen
  `AlertDialog` über `useFocusAfterConfirm` (`@repo/ui/hooks/useFocusAfterConfirm`).
- Das Access-Token wird im Proxy und in Server Components erneuert. Das setzt nicht rotierende Refresh-Tokens voraus:
  Im Keycloak-Realm ist `revokeRefreshToken` aus.
- Seiten der Planer liegen in `src/app/(planer)/` und bekommen die Navigation. Die meisten liegen in der Untergruppe `(schmal)`, deren Layout sie mit `data-narrow-page` markiert. Das Layout von `(planer)` setzt dann die Seitenbreite `--page-width` für Kopfleiste, Seitenkopf und Inhalt. Seiten mit breiten Tabellen (`abfragen/[id]`) und der Kalender (`veranstaltungen`) liegen direkt in `(planer)`, ohne `--page-width`, und nutzen die volle Fensterbreite. Sonst liegen direkt unter `(planer)/` nur `layout.tsx` und `signOutEverywhere.ts`, neue Seiten gehören nach `(schmal)`.
- Die Abfrageseite für Mitarbeiter liegt unter `src/app/l/[token]/` (persönlicher Link, ohne Anmeldung). Sie reicht den Token als `auth` an
  den Client (`linkOptions`, `callApiWithoutSignIn`, kein Redirect bei 401) und speichert über Server Actions. Optional `APP_STORE_URL`
  und `PLAY_STORE_URL` für den App-Hinweis.

## Kalender

`/veranstaltungen` hält seinen Zustand in der Adresse (`ansicht`, `datum`, `veranstaltung`). Ansicht und Datum laden über
`router.push` neu vom Server, der nur den sichtbaren Zeitraum holt. Popover und Blatt ändern die Adresse nur mit der
History-API, ohne neu zu laden, und haben dabei einen eigenen Eintrag im Verlauf, damit „Zurück“ sie schließt
(`useCalendarHistory`). `history.back()` wirkt erst später, was danach Adresse oder Panel ändert, läuft deshalb über
`whenSettled`. Die Fensterbreite kennt erst der Browser, deshalb zeigt der Server den Kalender noch als Ladezustand.

Verschieben und Ziehen der Dauer speichern sofort (`useChangePeriod`) und zeigen den neuen Stand, bis der Server ihn
liefert. Die Bausteine in `@repo/ui` melden nur den neuen Zeitraum (`onMoveEvent`, `onResizeEvent`), ohne diesen Rückruf,
etwa im schmalen Fenster, lässt sich nichts ziehen und es gibt keine Griffe. Tests ziehen mit `dragTestHelpers.ts`, das
das Layout ersetzt, weil jsdom keines berechnet. `dragTestSetup.ts` stellt dafür das breite Fenster und eine
gespeicherte Veranstaltung, die sich ändern lässt.

## Mein Zugang

`/mein-zugang` ändert Passwort und zweiten Faktor nicht selbst, sondern springt über `/anmelden?aktion=…` mit
`kc_action` zu Keycloak (`src/auth/accountActions.ts`, feste Liste). Auth.js verwirft `kc_action_status`, deshalb reicht
`src/auth/passOnActionStatus.ts` ihn im Callback an `/mein-zugang` weiter. Die Konto-Konsole von Keycloak ist gesperrt.
Lädt die Liste der zweiten Faktoren nicht, zeigt nur ihr Abschnitt den Fehler (`ErrorState` statt `ApiFailureView`), damit „Passwort ändern“
nutzbar bleibt.
Das Kalenderabo (`CalendarSubscriptionSection.tsx`) zeigt die Adresse, die die API liefert, 404 heißt „noch kein Abo“. Die Adresse zeigt
auf `/api/v1` unter `NEHEMIA_WEB_URL`, das im Betrieb Caddy an die API reicht. Lokal gibt es diese Weiterleitung nicht,
dort ruft man sie auf Port 8000 ab.

## Universal Links und App Links

`/.well-known/apple-app-site-association` und `/.well-known/assetlinks.json` (Route Handler unter `src/app/.well-known/`,
Werte aus `src/appLinks/appLinksConfig.ts`) melden die App `app.nehemia` für Links unter `/l/*`. Ohne
`APPLE_TEAM_ID` bzw. `ANDROID_CERT_SHA256_FINGERPRINTS` antworten sie mit 404.
