# Designsystem „Saarufer Pastell“

Gemeinsame Regeln für Web-App (`apps/web`) und native App (`apps/mobile`): gedeckte Farben vom Saarufer, runde Formen,
ein Tor aus Steinen als Logo und eine Stadtmauer als Schmuck, hell und dunkel. Entscheidung in
`docs/adr/0006-designsystem-shadcn.md`.

Die Werte stehen in `theme.css` in diesem Paket, **einzige Quelle** für beide Apps (Tailwind 4, in der App über
NativeWind). Werte werden nie von Hand kopiert, nur hier geändert. Ausnahmen sind Stellen, die `theme.css` nicht
einbinden können, jede davon vergleicht ein Test mit den Tokens: die Favicons der Web-App (`apps/web/src/app/icon.svg`,
von Hand gepflegt, und `favicon.ico`, erzeugt) und die erzeugte Kopie im Login-Theme von Keycloak (Abschnitt
„Anmeldeseite“). Was nur eine Plattform betrifft (Komponenten, Abstände,
Bedienung), steht in `apps/web/DESIGN.md` bzw. `apps/mobile/DESIGN.md`.

## Regeln

- **Nur Tokens, keine festen Farben.** Klassen wie `bg-primary`, `text-muted-foreground`, `border-border`,
  `bg-verfuegbar-ja`, nie `bg-[#…]`, `text-blue-600` oder Ähnliches. Die Lint-Regel `design/nur-farb-tokens`
  (`@repo/eslint-config/design-tokens`) prüft das in beiden Apps, ausgenommen `src/components/ui/`.
- **Saar tief (`primary`) ist die einzige Aktionsfarbe**: Hauptbuttons, Links, Fokus. Pro Ansicht höchstens ein
  Hauptbutton, alles andere `outline`, `secondary` oder `ghost`.
- **Schrift:** Inter (`font-sans`) für alles, womit gearbeitet wird. Bricolage Grotesque (`font-heading`) für
  Überschriften: Gewicht 800 für `h1`, 600 für `h2` und Kartentitel, nie für Tabellen, Formulare oder Buttons.
- **Flächen:** Hintergrund `bg-background`, Inhalte auf Karten (`bg-card`) mit `border-border`, Seitenköpfe auf
  `bg-saarwasser`.
- **Formen:** Buttons sind voll gerundet. Eingabefelder, Auswahlfelder, die Antworten „Ja“, „Wenn nötig“, „Nein“ und
  mehrzeilige Knöpfe haben `rounded-lg` (13 px), Karten `rounded-xl` (18 px).
- **Tippflächen** auf Ansichten, die Mitarbeiter am Handy nutzen (Verfügbarkeiten angeben, die ganze App), sind
  mindestens 44 px hoch (`h-11`).
- **Kontrast** für Text mindestens 4,5:1 in beiden Themes, ein Test prüft die Paare aus Fläche und Text
  (`apps/web/src/test/themeTokens.test.ts`). Ein neues Paar wird dort ergänzt. Status nie nur über Farbe zeigen, immer
  mit Text.

## Farben

| Token | Hell | Dunkel | Verwendung |
| --- | --- | --- | --- |
| `primary`, `ring` | `#2F5F68` | `#8FC1C9` | Saar tief: Aktionen, Links, Fokus |
| `primary-foreground` | `#FFFFFF` | `#10262A` | Text auf `primary` und auf `destructive` |
| `background` | `#F7F4EE` | `#151B1D` | Seitenhintergrund |
| `card`, `popover`, `sidebar` | `#FFFFFF` | `#1F2729` | Karten, Tabellen, Dialoge |
| `foreground` | `#2B2A27` | `#F0EDE6` | Text |
| `secondary`, `muted` | `#EFEAE0` | `#2A3437` | ruhige Flächen |
| `muted-foreground` | `#5C5750` | `#AAB4B4` | Nebentext |
| `border` | `#E6DFD3` | `#334043` | Linien |
| `input` | `#948B7D` | `#7F8D90` | Ränder von Eingabefeldern |
| `saarwasser`, `accent` | `#D5E4E6` | `#213A40` | Seitenköpfe, Hover in Listen, Text darauf `primary` oder `foreground` |
| `destructive` | `#9C3A25` | `#F0A08C` | Löschen, Fehler |
| `linde` / `linde-foreground` | `#DCE7D3` / `#2F4A2C` | `#2E4030` / `#CBDDC2` | Chips für Rollen und Art |
| `sandstein` | `#F0D9CF` | `#4E362D` | Fläche, Text darauf `foreground` |
| `ocker` | `#F3E4C2` | `#453A20` | Fläche, Text darauf `foreground` |
| `akzent` | `#9C4A32` | `#E89E85` | Text „noch offen“, „unvollständig“ |
| `schlussstein` | `#9C4A32` | `#D07A5C` | Schlussstein in Logo und Mauer |
| `bogenstein` / `bogenstein-wechsel` | `#86ABB1` / `#A3C1C5` | `#54808A` / `#406770` | Torsteine der Anmeldeseite, im Wechsel |
| `mauer` / `tor` | `#FFFFFF` | `#365860` / `#5C8891` | Steine der Stadtmauer und des Tors darin |

Von diesen abgeleitet sind `accent-foreground` (`primary`), `chart-1` bis `chart-5` (`primary`, `linde-foreground`,
`schlussstein`, `muted-foreground`, `input`) und `sidebar-*` (die gleichnamigen Tokens ohne Präfix, die Fläche aus `card`).

### Fachliche Farben

| Token | Hell (Fläche / Text) | Dunkel (Fläche / Text) | Verwendung |
| --- | --- | --- | --- |
| `verfuegbar-ja` | `#E3F0E4` / `#2E6B3F` | `#1F3B28` / `#A2DBAF` | Verfügbarkeit „ja“ |
| `verfuegbar-wenn-noetig` | `#FCEFD8` / `#8A5100` | `#45341A` / `#F2C682` | Verfügbarkeit „wenn nötig“ |
| `verfuegbar-nein` | `#E9EAF0` / `#3C4050` | `#343744` / `#C9CDDB` | Verfügbarkeit „nein“ |
| `warnung` | `#FCEFD8` / `#8A5100` | `#45341A` / `#F2C682` | Warnungen, z. B. fehlende Pflichtrolle |

Fläche und Text gehören zusammen: `bg-verfuegbar-ja text-verfuegbar-ja-foreground`.

## Logo und Stadtmauer

Die Geometrie steht einmal als Daten in `drawings.json` (`@repo/design-tokens/drawings`): `gate` (das Logo), `gateSmall`
(16 bis 32 px, z. B. Favicon), `cityWall` sowie für die Anmeldeseite `wallStone` (Stein der Mauer über die ganze
Seite) und `gateArch` (Torbogen und Pfeiler um die Karte, breit und schmal). Farben sind dort Token-Namen, keine Werte. Die Steine der Mauer werden
nach links unten durchsichtig, rechts oben sind sie deckend. In der Aussparung (`gateOpening`) steht das Tor, seine
Steine in `tor` statt `primary`, der Schlussstein bleibt `schlussstein`. Die Mauer ist Schmuck und für Screenreader
verborgen.

## Anmeldeseite

Die Anmeldeseite zeigt Keycloak (ADR 0004), sie gehört trotzdem zum Designsystem: Hintergrund `saarwasser` mit Mauer
über die ganze Seite, in der Mitte ein Torbogen aus Steinen mit Schlussstein, darin auf `card` die Wortmarke, darunter
„FeG Saarbrücken“ und das Formular. Alle Seiten des Realms stehen in diesem Rahmen.

Das Login-Theme liegt unter `betrieb/keycloak/themes/nehemia/` und baut auf `keycloak.v2` auf. Keycloak kann `theme.css`
und `drawings.json` nicht einbinden, deshalb erzeugt `keycloakTheme.mjs` in diesem Paket daraus die Kopie unter
`login/resources/erzeugt/`. Sie wird nie von Hand geändert. Nach jeder Änderung an Tokens, Zeichnungen oder am Theme:

```bash
pnpm --filter @repo/design-tokens keycloak-theme
```

Das Skript schreibt außerdem `apps/web/src/app/favicon.ico` (`favicon.mjs`), das auch das Theme nutzt, und den Stand des
Themes in `betrieb/compose.yml`, damit Keycloak im Betrieb neu startet. Ein Test
im Paket (`pnpm turbo run test`, in der CI außerdem in `betrieb/ci/stack-pruefen.sh`) schlägt fehl, wenn etwas abweicht.

Das Theme löst möglichst viel über CSS und Texte (`messages/messages_de.properties`, alle Texte mit „du“). Die einzige
eigene Vorlage ist `login.ftl`. Schriften liegen im Theme, die Seite lädt nichts von fremden Servern. Beim Anheben der
Keycloak-Version `login.ftl` mit dem Original vergleichen, neue Texte mit „Sie“ überschreiben und die Seiten ansehen.

## Texte

- **Anrede mit „du“**: „Trag deine Verfügbarkeit ein“, „Dafür fehlt dir die Berechtigung.“
- **Begriffe aus `CONTEXT.md`.** Für Mitarbeiter heißt eine Veranstaltung „Termin“ (Abfrageseite, App, E-Mails), in
  der Planung „Veranstaltung“.
- **Datum mit Wochentag**: „So., 3. Mai 2026“. Uhrzeiten als „10:00 Uhr“.
- **Buttons sagen, was passiert**: „Verfügbarkeit speichern“, „Abfrage starten“, nicht „OK“ oder „Absenden“.
- **Keine Gender-Sonderzeichen** (siehe `CLAUDE.md` im Repo-Root).

Die Regeln gelten für Web, App, E-Mails und die Anmeldeseite.

## Dunkles Theme

Jeder Farb-Token hat einen hellen und einen dunklen Wert (`light-dark()` in `theme.css`). Ohne Wahl gilt die
Geräteeinstellung. Oberflächen brauchen deshalb keine eigenen `dark:`-Klassen, sie nutzen nur Tokens. Eine Ausnahme ist
nötig, wo etwas in beiden Themes hell oder abgedunkelt bleiben muss, z. B. der QR-Code oder der Schleier hinter einem
Dialog der App. Wie die Wahl technisch wirkt, steht in ADR 0006.
