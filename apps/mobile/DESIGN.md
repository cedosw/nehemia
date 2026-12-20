# Designsystem App

Die allgemeinen Regeln (Farben, Schrift, Texte, Kontrast) und alle Token-Werte stehen in
`packages/design-tokens/DESIGN.md` und `packages/design-tokens/theme.css`, hier nur die Besonderheiten der App.
`global.css` bindet `theme.css` ein und enthält keine eigenen Farbwerte.
`app.config.ts` (Splash, Adaptive Icon) liest `--background` und `--primary` beim Build über `tokenColor`
aus `@repo/design-tokens` aus `theme.css`, ein Test (`src/test/appConfigColors.test.ts`) sichert das ab.
Die beiden Tokens müssen deshalb Hex-Werte bleiben.

Die App baut auf [React Native Reusables](https://reactnativereusables.com) mit NativeWind (Tailwind-Klassen in React
Native), der Portierung von shadcn. Entscheidung in `docs/adr/0006-designsystem-shadcn.md`.

## Regeln

- **Komponenten kommen aus Reusables** und liegen als Quellcode unter `src/components/ui/`. Fehlt eine, wird sie
  mit `pnpm dlx @react-native-reusables/cli@latest add <name>` (im Ordner `apps/mobile`) ergänzt, nicht nachgebaut.
  Fachliche Komponenten liegen in `src/components/` und setzen sich aus diesen zusammen.
- **Farben nur über Tokens**, geprüft von `pnpm turbo run lint` (Regel `design/nur-farb-tokens`, Ausnahme
  `src/components/ui/`). Farben, die nur als Prop statt als Klasse gesetzt werden können (z. B. Header-Farben), gehören
  in eine Komponente unter `src/components/ui/`.
- **Schrift:** Gewichte sind eigene Schriftfamilien, weil React Native sie nicht aus `font-weight` wählt:
  `font-sans` (Inter Regular), `font-sans-medium`, `font-sans-semibold` und `font-heading` (Source Serif 4). Sie
  stammen aus `global.css` und werden in `src/app/_layout.tsx` geladen.
- **Tippflächen** sind mindestens 44 px hoch (`h-11`), das gilt für die ganze App.
- **Navigation** ohne native Kopfzeile (`headerShown: false`), jede Ansicht bringt ihren Titel und bei Bedarf einen
  „Zurück“-Button selbst mit, damit Farben nur aus Tokens kommen.
