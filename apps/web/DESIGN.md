# Designsystem „Klar und herzlich“

Die Web-App baut auf [shadcn/ui](https://ui.shadcn.com) (Stil `base-nova`, Base UI, Icons von Lucide). Das Theme
verbindet die Klarheit eines Arbeitswerkzeugs mit der Wärme der Gemeinde-Webseite feg-sb.de: Aufbau und Dichte sachlich,
Flächen und Akzentfarben warm. Alle Werte stehen in `src/app/globals.css`, Entscheidung in
`docs/adr/0006-designsystem-shadcn.md`. Die native App (`apps/mobile`, noch nicht angelegt) folgt denselben Regeln und
Token-Namen.

## Regeln

- **Komponenten kommen aus shadcn.** Fehlt eine, wird sie mit `pnpm dlx shadcn@latest add <name>` (im Ordner
  `apps/web`) unter `src/components/ui/` ergänzt, nicht nachgebaut. Fachliche Komponenten liegen in
  `src/components/` und setzen sich aus diesen zusammen.
- **Nur Tokens, keine festen Farben.** Klassen wie `bg-primary`, `text-muted-foreground`, `border-border`,
  `bg-verfuegbar-ja`, nie `bg-[#…]`, `text-blue-600` oder Ähnliches. Außerhalb von `src/components/ui/` prüft das
  `pnpm turbo run lint`.
- **FeG-Blau (`primary`) ist die einzige Aktionsfarbe**: Hauptbuttons, Links, Fokus. Pro Ansicht höchstens ein
  Hauptbutton, alles andere `outline`, `secondary` oder `ghost`.
- **Schrift:** Inter (`font-sans`) für alles, womit gearbeitet wird. Source Serif 4 (`font-heading`) nur für
  Seitentitel (`h1`) und Begrüßungen, nie für Tabellen, Formulare oder Buttons.
- **Flächen:** Hintergrund warmes Papierweiß (`bg-background`), Inhalte auf weißen Karten (`bg-card`) mit
  `border-border`.
- **Tippflächen** auf Ansichten, die Mitarbeiter am Handy nutzen (Verfügbarkeiten angeben), sind mindestens 44 px hoch
  (`h-11`).
- **Kontrast** für Text mindestens 4,5:1. Status nie nur über Farbe zeigen, immer mit Text („Ja“, „Wenn nötig“,
  „Nein“).

## Farben

| Token | Wert | Verwendung |
| --- | --- | --- |
| `primary` | `#0069B4` | FeG-Blau, Aktionen, Links, Fokus |
| `background` | `#F7F5F1` | Papierweiß, Seitenhintergrund |
| `card` | `#FFFFFF` | Karten, Tabellen, Dialoge |
| `foreground` | `#1E2328` | Text |
| `muted-foreground` | `#55585C` | Nebentext |
| `border` / `input` | `#E6E1D8` / `#8E8A83` | Linien / Ränder von Eingabefeldern |
| `accent` | `#E3ECEE` auf `#2F5F68` | Rollen-Chips, Hover in Listen |
| `destructive` | `#9C3A25` | Löschen, Fehler |
| `saarwasser`, `linde`, `sandstein`, `ocker` | `#2F5F68`, `#3F6B3A`, `#9C4A32`, `#C9A15B` | Markenpalette, Diagramme |

### Fachliche Farben

| Token | Fläche / Text | Verwendung |
| --- | --- | --- |
| `verfuegbar-ja` | `#E5EEDF` / `#3F6B3A` | Verfügbarkeit „ja“ |
| `verfuegbar-wenn-noetig` | `#F7EBD3` / `#805400` | Verfügbarkeit „wenn nötig“ |
| `verfuegbar-nein` | `#F6E1DC` / `#9C3A25` | Verfügbarkeit „nein“ |
| `warnung` | `#F7EBD3` / `#805400` | Warnungen, z. B. fehlende Pflichtrolle |

Fläche und Text gehören zusammen: `bg-verfuegbar-ja text-verfuegbar-ja-foreground`.

## Texte

- **Anrede mit „du“**: „Trag deine Verfügbarkeit ein“, „Dafür fehlt dir die Berechtigung.“
- **Begriffe aus `CONTEXT.md`.** Für Mitarbeiter heißt eine Veranstaltung „Termin“ (Abfrageseite, App, E-Mails), in
  der Planung „Veranstaltung“.
- **Datum mit Wochentag**: „So., 3. Mai 2026“. Uhrzeiten als „10:00 Uhr“.
- **Buttons sagen, was passiert**: „Verfügbarkeit speichern“, „Abfrage starten“, nicht „OK“ oder „Absenden“.
- **Keine Gender-Sonderzeichen** (siehe `CLAUDE.md` im Repo-Root).

Die Regeln gelten auch für E-Mails und die App.

## Dunkles Theme

Ein dunkles Theme ist bewusst nicht vorgesehen, weder im Web noch in der App. Weil alle Farben über Tokens laufen,
bräuchte es später nur neue Werte.
