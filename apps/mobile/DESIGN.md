# Designsystem App

Die allgemeinen Regeln (Farben, Schrift, Texte, Kontrast) und alle Token-Werte stehen in
`packages/design-tokens/DESIGN.md` und `packages/design-tokens/theme.css`, hier nur die Besonderheiten der App.
`global.css` bindet `theme.css` ein und enthält keine eigenen Farbwerte.
`app.config.ts` (Splash, Fensterhintergrund, Adaptive Icon) liest `--background` und `--saarwasser` beim Build über `tokenColor`
aus `@repo/design-tokens` aus `theme.css`, ein Test (`src/test/appConfigColors.test.ts`) sichert das ab. Das Icon-Skript
(`scripts/generate-icons.cjs`) liest so `primary`, `schlussstein`, `saarwasser`, `linde`, `sandstein` und `ocker`.
Alle diese Tokens müssen deshalb Hex-Werte in `light-dark()` bleiben. Fenster und Navigation bekommen den Hintergrund
zum Theme über `components/ui/appBackground.tsx`, die `StatusBar` folgt ihm. `src/test/darkTheme.test.ts` weist nach,
dass `react-native-css` die dunklen Werte übernimmt.

Die App baut auf [React Native Reusables](https://reactnativereusables.com) mit NativeWind (Tailwind-Klassen in React
Native), der Portierung von shadcn. Entscheidung in `docs/adr/0006-designsystem-shadcn.md`.

## Regeln

- **Komponenten kommen aus Reusables** und liegen als Quellcode unter `src/components/ui/`. Fehlt eine, wird sie
  mit `pnpm dlx @react-native-reusables/cli@latest add <name>` (im Ordner `apps/mobile`) ergänzt, nicht nachgebaut.
  Fachliche Komponenten liegen in `src/components/` und setzen sich aus diesen zusammen.
- **Gemeinsame Bausteine** heißen wie im Katalog in `packages/design-tokens/DESIGN.md` und halten sich an dessen Varianten,
  Tokens und Maße. Komponenten aus `@repo/ui` laufen hier nicht, sie sind für den Browser (ADR 0007). Die App hat
  `Button`, `Input` und `Card` unter `src/components/ui/` und `PageHeader` (in `Page`), `ConfirmDialog`, `ListCard`,
  `ProgressBar`, `StatusBanner`, `AnswerButtons`, `ChoicePill` (nur als Optionsfeld), `ThemeChoice`, `Notice`, `EmptyState`, `LoadingState` und `ErrorState` unter
  `src/components/`.
- **Darstellung:** `src/appearance/AppearanceProvider.tsx` setzt die gemerkte Wahl mit `Appearance.setColorScheme()`.
  Klassen und `useColorScheme` folgen von selbst.
- **Fehlermeldungen** sagt `ErrorState` selbst an (`AccessibilityInfo.announceForAccessibility`, Android und iOS).
  Ansichten setzen dafür weder eigene Ansagen noch Live-Regionen, sonst ist die Meldung doppelt zu hören.
- **Schriftgrößen** nur aus der Schriftskala, geprüft von `pnpm turbo run lint` (Regel `design/schriftskala`, auch unter
  `src/components/ui/`). Eine neue eigene Größe wie `text-logo` wird auch in `src/lib/utils.ts` eingetragen.
- **Farben nur über Tokens**, geprüft von `pnpm turbo run lint` (Regel `design/nur-farb-tokens`, Ausnahme
  `src/components/ui/`). Farben, die nur als Prop statt als Klasse gesetzt werden können (z. B. Header-Farben), gehören
  in eine Komponente unter `src/components/ui/`.
- **Schrift:** Gewichte sind eigene Schriftfamilien, weil React Native sie nicht aus `font-weight` wählt:
  `font-sans` (Inter Regular), `font-sans-medium`, `font-sans-semibold`, `font-heading` (Bricolage Grotesque 600) und
  `font-heading-extrabold` (800, `h1`). Sie
  stammen aus `global.css` und werden in `src/app/_layout.tsx` geladen.
- **Tippflächen** sind mindestens 44 px hoch (`h-11`), das gilt für die ganze App.
- **Maße:** Ein `rem` ist wie im Web 16 px (`inlineRem` in `metro.config.js`), `h-11` sind also 44 px und `text-base`
  16 px.
- **Navigation** ohne native Kopfzeile (`headerShown: false`), damit Farben nur aus Tokens kommen. Die Ansichten bauen auf
  `components/Page` auf: Seitenkopf auf `saarwasser` mit Logo, Stadtmauer, Titel und auf Unterseiten dem „Zurück“-Button
  über dem Titel. Zwei Ausnahmen ohne Rückweg: „Gerät verbinden“, während das Verbinden läuft, weil das Binden trotzdem
  weiterliefe, und `/benachrichtigungen`, ein einmaliger Schritt nach dem Verbinden und keine Unterseite. Die Fläche
  reicht bis unter die Statusleiste, deren Streifen beim Scrollen stehen bleibt.
- **Zeichnungen** (Logo, Mauer, Symbole) entstehen mit `react-native-svg`. Ihre Farben kommen über Klassen wie
  `fill-primary` und `stroke-primary` aus `components/ui/tokenSvg.tsx`.
