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
- **Jede Seite beginnt mit ihrem Seitenkopf** (`Seitenkopf`, unter `/l/` `LinkSeitenkopf`). Er enthält die einzige `h1`
  der Seite, auf Unterseiten den Rücklink (unter `/l/` „Zurück“, das Logo führt dort ebenfalls zur Übersicht), dazu Unterzeile und Aktionen der Seite. Der Inhalt darunter liegt in
  `Seiteninhalt`. Beide richten ihre Breite wie die Kopfleiste nach `--page-width`, das Layouts setzen. Das gilt auch für Fehlerseiten, mit
  Rückweg auf Unterseiten (außer der persönliche Link selbst wird abgewiesen).
- **Logo und Stadtmauer** kommen als `Logo` und `Stadtmauer` aus `src/components/`. `src/app/icon.svg` enthält die
  Werte aus `drawings.json` und `theme.css` als Kopie, `icon.test.ts` prüft, dass sie übereinstimmen.
- **Farben nur über Tokens**, geprüft von `pnpm turbo run lint` (Regel `design/nur-farb-tokens`, Ausnahme
  `src/components/ui/`).
- **Schrift:** `font-sans` und `font-heading` kommen aus `src/app/layout.tsx` (Inter, Bricolage Grotesque über
  `next/font`). `h1` und `h2` bekommen Schrift und Gewicht über `globals.css`.
- **Keine `dark:`-Klassen in `src/components/ui/`.** Die Tokens schalten selbst um. Die `dark:`-Klassen, die shadcn
  mitbringt, überschreiben z. B. die Fläche einer gewählten Antwort und werden nach `shadcn add` entfernt.
- **Theme:** `data-theme="light"` oder `"dark"` am `html`-Element legt es gegen die Geräteeinstellung fest. `theme-color`
  kommt je Theme beim Build aus `theme.css` (`next.config.ts`).
- **Größen:** Buttons und Felder sind 44 px hoch (Standardgröße). `sm` und `xs` nur in der Einteilungsübersicht.
- **Gemeinsame Komponenten** ziehen mit #183 nach `packages/ui` (`@repo/ui`) um und bekommen dabei die Code-Namen aus dem
  Katalog in `packages/design-tokens/DESIGN.md`. Hier bleibt, was Routen, Sitzung, API oder Fachbegriffe kennt.
