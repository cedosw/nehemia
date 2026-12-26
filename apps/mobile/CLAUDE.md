# apps/mobile

Expo-App (React Native, Expo Router, TypeScript) für Mitarbeiter, Name in der Oberfläche und im Store „Nehemia“.
Teststrategie: `docs/adr/0002-teststrategie.md`. Entscheidungen zur Technik: Recherche „App-Technik und Store-Weg“ (#19).

## Befehle

- `pnpm turbo run check-types lint test --filter=mobile`: Prüfung wie in CI.
- `pnpm --filter mobile start`: Entwicklungsserver. Wegen der Kamera und der Links ist ein Development Build nötig
  (`eas build --profile development`), Expo Go reicht dafür nicht.
- Builds laufen über EAS (`eas.json`), nicht über Turborepo.

## Aufbau

- `src/app/`: Routen (Expo Router), nur dünne Hüllen. `l/[token]` ist das Ziel der Universal und App Links
  `{NEHEMIA_WEB_URL}/l/<token>` und bindet das Gerät.
- `src/components/`: fachliche Komponenten, `src/components/ui/`: Reusables.
- `src/binding/`: Gerätebindung. `BindingProvider` hält den Zustand (`loading`, `unbound`, `bound`), der Gerätetoken liegt
  im SecureStore (`storedDevice.ts`). Beim Start und beim Zurückkehren in die App prüft ein Aufruf von `GET /me`, ob das
  Gerät noch gilt. `GERAET_UNGUELTIG` löscht den Token und zeigt den Startbildschirm mit Hinweis.
- `src/appearance/`: gewähltes Theme („System“, „Hell“, „Dunkel“). Es liegt im SecureStore und übersteht das Abmelden.
- `src/api/`: Aufrufe über `@repo/api-client` (`deviceApi.ts`). Den Bearer-Token der Endpunkte unter `/me`
  (Gerätetoken, bei der Bindung der persönliche Link) übergibt der Aufrufer als `auth`, den Header setzt der Client.
- `src/notifications/`: Push. `PushNotifications` (im Root-Layout) meldet beim Start und beim Zurückkehren in die App
  Expo-Push-Token und Erlaubnis per `PUT /me/devices/current` und öffnet beim Tippen auf eine Benachrichtigung die Abfrage
  (`data.type = availabilityRequest`, `data.requestId`). Ist die Erlaubnis erteilt, aber kein Token zu bekommen, entfällt
  die Meldung, weil sie den gespeicherten Token löschen würde. Nach dem Binden erklärt die Route `benachrichtigungen`,
  wozu die App fragt, die Einstellungen zeigen ohne Erlaubnis einen Hinweis.
- `src/availability/`: UI-freie Logik der Verfügbarkeitsabfrage (`useAutosave` mit Warteschlange je Termin und
  verzögertem Speichern von Anmerkungen). Datumsformat, Zählen offener Termine und wartender Abfragen, Fehlertexte für Mitarbeiter und die zugänglichen
  Namen der Veranstaltungen liegen im Paket `@repo/availability`,
  das auch die Web-Abfrageseite nutzt. Die Texte zu `GERAET_UNGUELTIG` und zur fehlenden Verbindung gibt es nur in der
  App, sie stehen in `src/api/errorMessages.ts`.
  Die Startansicht (`HomeScreen`) lädt die Abfragen bei jedem Fokus und per Ziehen, der Bildschirm `abfrage/[id]` speichert
  jede Antwort sofort.
- `src/test/`: Test-Setup. `fakeApi.ts` ersetzt `fetch` (`respondTo('GET', '/api/v1/me', …)`), ein Aufruf ohne Antwort
  schlägt fehl. SecureStore ist in `setup.ts` durch einen Speicher ersetzt, `expo-notifications` durch
  `fakeNotifications.ts` (Erlaubnis standardmäßig erteilt, `tapNotification` spielt den Tipp) und das native Modul hinter
  `Appearance` durch `fakeAppearance.ts` (`setDeviceScheme` stellt das Gerät um). Tests der Abläufe nutzen
  `renderRouter('./src/app', { initialUrl })` aus `expo-router/testing-library`, Tests liegen als `*.test.ts(x)` neben dem
  Code. MSW läuft unter Jest nicht (ESM), deshalb `fakeApi`.

## Konfiguration

- `EXPO_PUBLIC_API_URL`: Basis-URL der API (`src/config.ts`), `EXPO_PUBLIC_WEB_URL`: Adresse der Web-App für die Links
  (`app.config.ts`). Für Builds stehen beide in `eas.json`. Die Werte dort sind Platzhalter, bis die Adressen feststehen.
- Push braucht Einrichtung außerhalb des Repos: ein EAS-Projekt (`eas init`), dessen ID als `EAS_PROJECT_ID` beim Build
  gesetzt ist (ohne sie gibt es keinen Expo-Push-Token), für Android FCM (`google-services.json`, Pfad in
  `GOOGLE_SERVICES_JSON`, dazu der FCM-Schlüssel in den EAS-Credentials), für iOS ein APNs-Schlüssel in den
  EAS-Credentials.
- Bundle-ID und Paketname `de.fegsb.nehemia`. Die Web-App liefert dazu `/.well-known/apple-app-site-association` und
  `/.well-known/assetlinks.json`, ihre Werte (Team-ID, Fingerabdruck) kommen aus Umgebungsvariablen der Web-App.
- Icons und Splash unter `assets/` erzeugt `pnpm --filter mobile icons` (`scripts/generate-icons.cjs`) aus
  `@repo/design-tokens/drawings` und `theme.css`. Die PNG-Dateien sind eingecheckt und werden nicht von Hand bearbeitet.

## Design

Vor jeder Änderung an der Oberfläche `DESIGN.md` und `packages/design-tokens/DESIGN.md` lesen. Farben nur über Tokens,
`pnpm turbo run lint` prüft das wie in der Web-App.

## Versionen

Expo SDK 58, React 19.3 und React Native 0.88 (die Web-App nutzt React 19.2, das ist getrennt installiert und stört
nicht). NativeWind 5 (Release Candidate) mit Tailwind 4 und `react-native-css`, weil nur diese Kombination die
gemeinsame `theme.css` lesen kann (ADR 0006). `lightningcss` ist über `overrides` in `pnpm-workspace.yaml` auf 1.30.1
festgelegt: 1.30.2 verweigert `react-native-css`, 1.33 bricht die Kompilierung ab.
