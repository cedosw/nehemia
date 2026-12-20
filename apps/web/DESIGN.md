# Designsystem Web

Die allgemeinen Regeln (Farben, Schrift, Texte, Kontrast) und alle Token-Werte stehen in
`packages/design-tokens/DESIGN.md` und `packages/design-tokens/theme.css`, hier nur die Besonderheiten der Web-App.
`src/app/globals.css` bindet `theme.css` ein und enthält keine eigenen Farbwerte.

Die Web-App baut auf [shadcn/ui](https://ui.shadcn.com) (Stil `base-nova`, Base UI, Icons von Lucide). Entscheidung in
`docs/adr/0006-designsystem-shadcn.md`.

## Regeln

- **Komponenten kommen aus shadcn.** Fehlt eine, wird sie mit `pnpm dlx shadcn@latest add <name>` (im Ordner
  `apps/web`) unter `src/components/ui/` ergänzt, nicht nachgebaut. Fachliche Komponenten liegen in
  `src/components/` und setzen sich aus diesen zusammen.
- **Farben nur über Tokens**, geprüft von `pnpm turbo run lint` (Regel `design/nur-farb-tokens`, Ausnahme
  `src/components/ui/`).
- **Schrift:** `font-sans` und `font-heading` kommen aus `src/app/layout.tsx` (Inter, Source Serif 4 über
  `next/font`).
