# Designsystem Web

Die allgemeinen Regeln (Farben, Schrift, Texte, Kontrast) und alle Token-Werte stehen in
`packages/design-tokens/DESIGN.md` und `packages/design-tokens/theme.css`, hier nur die Besonderheiten der Web-App.
`src/app/globals.css` importiert `@repo/ui/styles/globals.css`, das `theme.css` einbindet und keine eigenen Farbwerte
enthält.

Die Web-App baut auf [shadcn/ui](https://ui.shadcn.com) (Stil `base-nova`, Base UI, Icons von Lucide). Entscheidung in
`docs/adr/0006-designsystem-shadcn.md`.

## Regeln

- **Komponenten kommen aus shadcn.** Fehlt eine, wird sie mit `pnpm dlx shadcn@latest add <name>` (im Ordner
  `packages/ui`) unter `packages/ui/src/components/ui/` ergänzt, nicht nachgebaut. Eigene Bausteine ohne fachliche Logik
  liegen in `packages/ui/src/components/`, jeder mit einer Story. Was Routen, Sitzung, API oder Fachbegriffe kennt, liegt
  in `src/components/` und setzt sich aus diesen zusammen. `@repo/ui` kennt kein Next.js, Links bekommt ein Baustein als
  Element übergeben (`<Link href="…" />`).
- **Jede Seite beginnt mit ihrem Seitenkopf** (`PageHeader`, unter `/l/` und auf Seiten vor der Anmeldung ohne Kopfleiste `PageHeader variant="compact"`). Er enthält die einzige `h1`
  der Seite, auf Unterseiten den Rücklink (unter `/l/` „Zurück“, das Logo führt dort ebenfalls zur Übersicht), dazu Unterzeile und Aktionen der Seite. Der Inhalt darunter liegt in
  `PageContent`. Beide richten ihre Breite wie die Kopfleiste nach `--page-width`, das Layouts setzen. Das gilt auch für Fehlerseiten, mit
  Rückweg auf Unterseiten (außer der persönliche Link selbst wird abgewiesen).
- **Logo und Stadtmauer** kommen als `Logo` und `CityWall` aus `@repo/ui`. `src/app/icon.svg` enthält die
  Werte aus `drawings.json` und `theme.css` als Kopie, `icon.test.ts` prüft, dass sie übereinstimmen.
- **Farben nur über Tokens**, geprüft von `pnpm turbo run lint` (Regel `design/nur-farb-tokens`, Ausnahme
  `packages/ui/src/components/ui/`).
- **Schrift:** `font-sans` und `font-heading` kommen aus `src/app/layout.tsx` (Inter, Bricolage Grotesque über
  `next/font`). `h1` und `h2` bekommen Schrift und Gewicht über `@repo/ui/styles/globals.css`.
- **Keine `dark:`-Klassen in `packages/ui/src/components/ui/`.** Die Tokens schalten selbst um. Die `dark:`-Klassen, die shadcn
  mitbringt, überschreiben z. B. die Fläche einer gewählten Antwort und werden nach `shadcn add` entfernt.
- **Theme:** `data-theme="light"` oder `"dark"` am `html`-Element legt es gegen die Geräteeinstellung fest. Die Werte
  für `theme-color` kommen beim Build aus `theme.css` (`next.config.ts`). Die Wahl (`src/components/Darstellungswahl.tsx`)
  liegt im Cookie `theme` (`src/theme/theme.ts`), den zusätzlich eine Server Action setzt, weil Safari im Browser gesetzte
  Cookies nach 7 Tagen löscht. Das Root-Layout liest ihn für `data-theme` und `theme-color`.
- **Größen:** Buttons und Felder sind 44 px hoch (Standardgröße). `sm` und `xs` nur in der Einteilungsübersicht.
