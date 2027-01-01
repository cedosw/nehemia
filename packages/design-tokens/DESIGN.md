# Designsystem „Saarufer Pastell“

Gemeinsame Regeln für alle Oberflächen von Nehemia: Web-App (`apps/web`), native App (`apps/mobile`) und Anmeldeseite von
Keycloak (`apps/keycloak`). Gedeckte Farben vom Saarufer, runde Formen, ein Tor aus Steinen als Logo und eine Stadtmauer
als Schmuck, hell und dunkel.

**Gleich sind überall** Tokens, Bausteine, Namen, Schriftgrößen und Texte. **Verschieden sein dürfen** Aufbau und
Bedienung einer Ansicht, passend zum Gerät.

| Was | Wo |
| --- | --- |
| Werte der Tokens, einzige Quelle | `theme.css` in diesem Paket |
| Geometrie von Logo und Stadtmauer | `drawings.json` in diesem Paket |
| Regeln und Katalog der Bausteine | diese Datei |
| Umsetzung für Web-App und Anmeldeseite | `packages/ui` (`@repo/ui`) |
| Umsetzung für die App | `apps/mobile/src/components/` |
| Besonderheiten einer Plattform | `apps/web/DESIGN.md`, `apps/mobile/DESIGN.md` |
| Mockups und ihre Kennungen | `docs/ui/README.md` |
| Begründungen | ADR 0006 (Theme), ADR 0007 (Bausteine) |

Bei Widerspruch gilt: Ticket, dann diese Datei, dann Mockup.

Werte werden nie kopiert, nur in `theme.css` geändert. Einzige Ausnahme sind die Favicons der Web-App unter
`apps/web/src/app/`, die Tests mit den Tokens vergleichen: `icon.svg`, von Hand gepflegt, und `favicon.ico`, erzeugt mit
`pnpm --filter @repo/design-tokens favicon`.

## Regeln

- **Nur Tokens, keine festen Farben.** Klassen wie `bg-primary`, `text-muted-foreground`, `border-border`,
  `bg-verfuegbar-ja`, nie `bg-[#…]`, `text-blue-600` oder Ähnliches. Die Lint-Regel `design/nur-farb-tokens`
  (`@repo/eslint-config/design-tokens`) prüft das in den Apps und in `@repo/ui`, ausgenommen
  `src/components/ui/`.
- **Saar tief (`primary`) ist die einzige Aktionsfarbe**: Hauptbuttons, Links, Fokus. Pro Ansicht höchstens ein
  Hauptbutton, alles andere `outline`, `secondary` oder `ghost`.
- **Bausteine statt Eigenbau.** Was im Katalog unten steht, wird nie in einer Ansicht nachgebaut oder dort mit eigenen
  Farben, Größen oder Rundungen überschrieben. Fehlt etwas, kommt es zuerst in den Katalog.
- **Schrift:** Inter (`font-sans`) für alles, womit gearbeitet wird. Bricolage Grotesque (`font-heading`) für
  Überschriften: Gewicht 800 für `h1`, 600 für `h2` und Kartentitel, nie für Tabellen, Formulare oder Buttons.
- **Flächen:** Hintergrund `bg-background`, Inhalte auf Karten (`bg-card`) mit `border-border`, Seitenköpfe auf
  `bg-saarwasser`.
- **Formen:** Buttons, Chips und Auswahl-Pillen sind voll gerundet. Eingabefelder, Auswahlfelder, die Antworten „Ja“, „Wenn nötig“, „Nein“ und
  mehrzeilige Knöpfe haben `rounded-lg` (13 px), Karten `rounded-xl` (18 px).
- **Tippflächen** sind mindestens 44 px hoch (`h-11`). Kleiner nur in der Einteilungsübersicht.
- **Rückweg:** Jede Unterseite hat im Seitenkopf über dem Titel einen sichtbaren Rückweg, für Planer mit dem Namen der
  übergeordneten Seite („Personen“), für Mitarbeiter mit „Zurück“.
- **Kontrast** für Text mindestens 4,5:1 in beiden Themes, ein Test prüft die Paare aus Fläche und Text
  (`apps/web/src/test/themeTokens.test.ts`). Ein neues Paar wird dort ergänzt. Status nie nur über Farbe zeigen, immer
  mit Text.

## Schriftskala

| Klasse | Größe | Verwendung |
| --- | --- | --- |
| `text-3xl`, ab `lg` `text-4xl` | 30 px, 36 px | `h1`, einmal je Seite |
| `text-xl` | 20 px | `h2`, Titel von Karten und Rückfragen |
| `text-base` | 16 px | Text, Eingabefelder, Buttons |
| `text-sm` | 14 px | Nebentext, Feldbeschriftungen, Chips, Tabellen |
| `text-xs` | 12 px | nur in der Einteilungsübersicht und in den kleinen Größen von `Button` und `Chip` |

Andere Größen gibt es nicht, weder eigene (`text-[15px]`) noch weitere Stufen (`text-lg`). Das Logo hat eigene Tokens:
`text-logo` (28 px) und auf der Anmeldeseite `text-logo-lg` (48 px). Die Lint-Regel `design/schriftskala` prüft das in
der Web-App, in der App, der Anmeldeseite und in `@repo/ui`, auch unter `src/components/ui/`.
Lange Titel werden getrennt, nicht verkleinert.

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
| `saarwasser`, `accent` | `#D5E4E6` | `#213A40` | Seitenköpfe, Hover in Listen, Text darauf `primary`, `foreground` oder `muted-foreground` |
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
| `erfolg` | `#E3F0E4` / `#2E6B3F` | `#1F3B28` / `#A2DBAF` | gültig, aktiv, besetzt, alles beantwortet |
| `verfuegbar-ja` | `#E3F0E4` / `#2E6B3F` | `#1F3B28` / `#A2DBAF` | Verfügbarkeit „ja“ |
| `verfuegbar-wenn-noetig` | `#FCEFD8` / `#8A5100` | `#45341A` / `#F2C682` | Verfügbarkeit „wenn nötig“ |
| `verfuegbar-nein` | `#E9EAF0` / `#3C4050` | `#343744` / `#C9CDDB` | Verfügbarkeit „nein“ |
| `warnung` | `#FCEFD8` / `#8A5100` | `#45341A` / `#F2C682` | Warnungen, z. B. fehlende Pflichtrolle |

Fläche und Text gehören zusammen: `bg-verfuegbar-ja text-verfuegbar-ja-foreground`.

**`verfuegbar-*` steht nur für Verfügbarkeiten**, nie für einen anderen Status. `erfolg` hat zunächst dieselben Werte wie
`verfuegbar-ja`, bedeutet aber etwas anderes und kann sich unabhängig davon ändern.

### Farben der Veranstaltungsarten

Acht Farben zur Wahl je Veranstaltungsart, jede aus Fläche (`bg-veranstaltungsart-salbei`), Schrift darauf
(`text-veranstaltungsart-salbei-foreground`) und Punkt (`bg-veranstaltungsart-salbei-punkt`). Die API nennt nur den Schlüssel (`SALBEI`). Die Farbe trägt nie allein Bedeutung: Titel oder
Name der Art stehen als Text oder als zugänglicher Name dabei.

| Token | Name | Hell (Fläche / Schrift / Punkt) | Dunkel (Fläche / Schrift / Punkt) |
| --- | --- | --- | --- |
| `veranstaltungsart-salbei` | Salbei | `#DCE7D3` / `#2F4A2C` / `#5E8A52` | `#2E4030` / `#CBDDC2` / `#8FBF82` |
| `veranstaltungsart-himmel` | Himmel | `#CFE0F0` / `#1F4468` / `#3F78AD` | `#253F5A` / `#C3DBF2` / `#7FB2E0` |
| `veranstaltungsart-ton` | Ton | `#F0D9CF` / `#6E3120` / `#B85C3E` | `#4E362D` / `#F0CDBE` / `#E08F72` |
| `veranstaltungsart-honig` | Honig | `#F3E4C2` / `#5E4308` / `#A87A1E` | `#453A20` / `#EBD59B` / `#D9B24F` |
| `veranstaltungsart-flieder` | Flieder | `#E5E3EC` / `#403C55` / `#7A74A0` | `#3A3848` / `#D5D0E6` / `#A9A2D0` |
| `veranstaltungsart-rose` | Rose | `#F2D9E1` / `#6B2A40` / `#B5577A` | `#4A2F39` / `#F0C9D6` / `#D987A5` |
| `veranstaltungsart-lagune` | Lagune | `#CFE6E3` / `#1D4C47` / `#3D857C` | `#22403D` / `#BFE0DB` / `#6FB8AE` |
| `veranstaltungsart-stein` | Stein | `#E4E1DC` / `#3F3B36` / `#7D766C` | `#363431` / `#DDD8D0` / `#A69E92` |

## Bausteine

Der Code-Name ist in `@repo/ui` und in der App derselbe. Die App setzt nur um, was sie braucht.

### Grundbausteine

**Button** (`Button`): löst eine Aktion aus.
- `default` (`primary`) für die Hauptaktion, `outline` (Fläche `card`, Rand `input`) für weitere Aktionen, `secondary` und
  `ghost` für untergeordnete, `link` für eine Nebenaktion innerhalb einer Karte („＋ Anmerkung“, ohne seitlichen Abstand),
  `destructive` (gefüllt) nur zum Bestätigen in einer Rückfrage.
- 44 px hoch, 20 px seitlicher Abstand, 16 px. Kleinere Größen nur in der Einteilungsübersicht.
- Nicht für Wege zu anderen Seiten im Fließtext, dafür gibt es Links in `primary`.

**Eingabefeld** (`Field` mit `Input`, `Textarea` oder `Select`): Beschriftung, Feld und Fehlermeldung.
- Beschriftung 14 px darüber, nie nur als Platzhalter. Feld 44 px hoch auf `card`, Rand `input`, `rounded-lg`, 16 px.
- Fehlermeldung darunter in `destructive`, mit dem Feld verknüpft.
- Auch Suchfelder sehen so aus, mit Lupe im Feld (`SearchInput`).

**Karte** (`Card`): fasst Zusammengehöriges.
- `card` mit `border`, `rounded-xl`, innen 16 px, ab `md` 24 px. Titel als `h2`.
- `highlighted` hebt eine Karte hervor, die noch etwas verlangt, mit 2 px Rand in `primary`, z. B. ein offener Termin. Dazu
  immer ein Text wie „noch offen“.
- Keine Karte in einer Karte.

**Tabelle** (`Table`): vergleichbare Einträge mit mehreren Angaben, für Planer.
- In einer Karte ohne Innenabstand, Spaltenköpfe in `muted-foreground`, 14 px, Zeilen mindestens 44 px hoch. Der Name der
  Zeile ist der Link, auf Wunsch mit Initialen davor und einer Nebenzeile darunter.
- Am Handy bricht jede Zeile um, die Seite scrollt nie waagerecht.
- Nicht für Mitarbeiter am Handy, dafür gibt es die Listenkarte.

**Initialen** (`Initials`): Kreis mit den Anfangsbuchstaben vor dem Namen einer Person.
- 40 px, 14 px, Fläche `sandstein`, `ocker` oder `linde`, je Person fest.
- Nur Schmuck, für Screenreader verborgen. Der Name steht immer daneben.

**Rückfrage** (`ConfirmDialog`): vor allem, was sich nicht zurücknehmen lässt.
- Titel als Frage, ein Satz zur Folge, Button mit dem Namen der Aktion, daneben „Abbrechen“.
- Nicht für Meldungen ohne Entscheidung, dafür gibt es den Hinweis.
- Löschen mit Rückfrage ist `DeleteWithConfirm`, in Tabellenzeilen als Symbolknopf (`iconOnly`) mit zugänglichem Namen.
  Ausnahme ist das Ankerfeld: Dort steht `InlineDeleteConfirm`.
- Sperrt oder entfernt das Bestätigen den auslösenden Knopf, geht der Fokus auf den Abschnitt oder die Überschrift dazu.

### Einteilungsübersicht

Diese Bausteine stehen nur in der Einteilungsübersicht der Web-App.

**Kreuztabelle** (`MatrixTable`): Zeilen und Spalten sind beide Einträge, z. B. Mitarbeiter und Veranstaltungen.
- Karte ohne Innenabstand, `rounded-xl`. Anders als die Tabelle bricht sie am Handy nicht um: Nur sie scrollt
  waagerecht, die erste Spalte mit den Namen bleibt fest und deckend stehen. Braucht ein Eintrag dort mehr Höhe, wächst die
  Zeile.
- Der Spaltenkopf darf ein Knopf sein (`MatrixColumnButton`, `ghost`, `rounded-lg`).

**Verfügbarkeitsfeld** (`AvailabilityTile`): die Antwort einer Person zu einer Veranstaltung als gerundete Fläche in der
jeweiligen `verfuegbar-*`-Farbe, immer mit Text. „Offen“ ist ein gestrichelter Rahmen in `input` ohne Füllung.
`AvailabilityTag` ist die kleine Form für Überschriften, `WarningSign` das Warnzeichen im Feld mit Text für
Screenreader. Liegt der Tastaturfokus auf dem Knopf im Feld, bekommt das ganze Feld einen Rahmen in `ring`.

**Einteilungs-Pille** (`AssignmentPill`): eine eingeteilte Rolle, `primary`, voll gerundet, 12 px, auf Wunsch mit
`AssignmentRemoveButton`. Sie baut auf
dem kleinen `Chip` auf, anklickbar ist nur der Entfernen-Knopf darin. Die Pille ist symmetrisch: Mit Maus liegt der Knopf
beim Überfahren und bei Tastaturfokus deckend über ihrem rechten Rand, ohne Hover steht er dauerhaft daneben.

**Rollenknopf** (`RoleToggle`): Person in einer Rolle einteilen oder die Einteilung entfernen. Kleiner `Button`,
eingeteilt `default` (`rounded-lg`, weil lange Namen umbrechen), sonst `outline`, Rollen, die die Person nicht hat, mit Text in `muted-foreground`. Gedrückte
Rollenknöpfe zählen nicht als Hauptbutton.

### Status

**Chip** (`Chip`): kurzer Status oder Merkmal, 28 px hoch, 14 px, auf Wunsch mit Symbol. Nicht anklickbar.
Die kleine Größe (`sm`, 20 px hoch, 12 px) steht nur in der Einteilungsübersicht.

| Variante | Farbe | Beispiele |
| --- | --- | --- |
| `erfolg` | `erfolg` | Link „Gültig“, Nutzer „Aktiv“, Termin „besetzt“ |
| `neutral` | `muted`, Text `foreground` | „Kein Link“, „Unbekannt“, „eingeladen“, „archiviert“ |
| `warnung` | `warnung` | „pausiert bis …“, „ohne Leitung“, „gesperrt“ |
| `rolle` | `linde` | Rollen |
| `salbei` … `stein` | Farbe der Veranstaltungsart | Art in Listen und im Kalender |

**Fortschrittsbalken** (`ProgressBar`): Anteil erledigter Antworten.
- 84 px breit, 8 px hoch, `primary` auf `saarwasser`, immer mit Text daneben („4 von 6 beantwortet“), der bei Platzmangel
  umbricht. Der Balken ist Schmuck und für Screenreader verborgen.

**Statusfläche** (`StatusBanner`): der eine Stand der ganzen Ansicht, z. B. „Noch 2 Termine offen“.
- Offen in `primary`, erledigt in `erfolg`, `rounded-xl`, höchstens eine je Ansicht.

**Hinweis** (`Notice`): Erklärung oder Meldung im Inhalt, mit Symbol.
- `info` auf `ocker`, `warnung` auf `warnung`, `fehler` auf `card` mit Rand und Text in `destructive` und Rolle `alert`.

### Auswahl

**Auswahl-Pille** (`ChoicePill`): Kontrollkästchen (mehrere) oder Optionsfeld (eines) in einer Pille, z. B. Rollen oder
Berechtigungen.
- 44 px hoch, Rand `input` auf `card`, gewählt Fläche `linde` mit Rand `primary`. Kästchen oder Punkt bleibt sichtbar, die
  ganze Pille ist klickbar.
- Nicht zum Auslösen einer Aktion.

**Farbwahl** (`ColorChoice`): eines der acht Farbpaare der Veranstaltungsarten als Optionsfelder mit Namen.
- Je Farbe eine Fläche in `veranstaltungsart-*`, mindestens 44 px hoch, `rounded-lg`, gewählt mit 2 px Rand in der Schriftfarbe. Das
  Optionsfeld bleibt sichtbar.

**Farbvorschau** (`EventColorPreview`): eine Veranstaltungsart als Balken und Block, aus den Bausteinen des Kalenders
(`CalendarBar`, `CalendarBlock`), nicht bedienbar.

**Darstellungswahl** (`ThemeChoice`): „System“, „Hell“ oder „Dunkel“ als Auswahl-Pillen mit Optionsfeld unter der
Beschriftung „Darstellung“.
- Standard ist „System“. Die Wahl gilt sofort, je Browser bzw. Gerät.
- Planer im Web: hinter dem Knopf „Darstellung“ in der Kopfleiste, am Handy im Menü. Mitarbeiter: im Web unten auf der
  Übersicht, in der App in den Einstellungen.

**Antwortknöpfe** (`AnswerButtons`): „Ja“, „Wenn nötig“, „Nein“ zu einem Termin.
- Mindestens 44 px hoch, `rounded-lg`, ungewählt wie `outline` in normaler Stärke. Gewählt halbfett mit Haken, Fläche
  und 2 px Rand in der jeweiligen `verfuegbar-*`-Farbe, ohne dass die Knöpfe beim Wählen springen.
- Nur für Verfügbarkeiten.

### Kalender

Diese Bausteine zeigen Veranstaltungen in der Planung (ADR 0011). Sie kennen nur Kennung, Titel, Beginn, Ende, Ort, Farbe und
auf Wunsch den Namen der Art, jeweils in Ortszeit. Die Woche beginnt am Montag. Veranstaltungen ab 24 Stunden sind mehrtägig,
kürzere über Mitternacht teilt nur das Zeitraster auf zwei Tage.

Veranstaltungen und leere Zellen sind Buttons mit zugänglichem Namen. In den dichten Rastern für breite Fenster
(Monatsraster, Zeitraster, kleiner Monatskalender samt Blätterknöpfen) dürfen Buttons kleiner als 44 px sein, die Schrift
bleibt `text-sm`.

Abweichend von „Formen“ unter „Regeln“ sind in den Kalenderbausteinen nur die Buttons voll gerundet, die allein eine
Tageszahl als Kreis zeigen. Alle anderen füllen Zellen und Zeiten oder sind mehrzeilig, eine Pillenform würde Text
abschneiden und Lücken lassen: Balken und „+n weitere“ haben `rounded-sm`, Blöcke `rounded-md`, Listeneintrag,
Datumsknopf der Liste und Tageszelle im schmalen Fenster `rounded-lg`, Tageskopf und halbe Stunde im Zeitraster sind eckig.

Sichtbare Uhrzeiten stehen dort ohne „Uhr“ („10:00 bis 11:30“), die zugänglichen Namen nennen es.

**Kalenderbalken** (`CalendarBar`): eine Veranstaltung als Balken in seiner Farbe, für Monatsraster und Zeile „mehrtägig“.

**Kalenderblock** (`CalendarBlock`): eine Veranstaltung als Block in seiner Farbe, mit so viel von Titel, Zeit und Ort, wie
in die Dauer passt. Für das Zeitraster und die Farbvorschau.

**Monatsraster** (`CalendarMonth`): Karte mit 5 oder 6 Wochen. Tage außerhalb des Monats auf `background`, heute als Kreis
in `primary`, der 1. eines Monats mit Monatsnamen („1. Jan“). Veranstaltungen als Balken in ihrer Farbe mit Startzeit und Titel,
mehrtägige durchgehend und oben, am Ende „bis HH:MM“. Über den Wochenrand hinaus ist die Ecke gerade und die Zeit
entfällt. Bei 6 Wochen 3 Zeilen je Woche, sonst 4, die letzte dann „+n weitere“.

**Zeitraster** (`CalendarTimeGrid`): Tag oder Woche mit Stundenraster, Kalenderwoche, Zeile „mehrtägig“, Veranstaltungen als
Blöcken (Überschneidungen nebeneinander, mindestens 25 Minuten hoch) und einer Linie in `destructive` für „jetzt“. Die
Stelle beim Öffnen ist etwa 8:30 Uhr. Leere halbe Stunden sind mit den Pfeiltasten erreichbar, das Raster hat dafür
einen Tabstopp.

**Verschieben:** Mit `onMoveEvent` lassen sich im Monatsraster Balken mit Maus oder Stift auf einen anderen Tag ziehen, die
Uhrzeit bleibt. Im Zeitraster ziehen Blöcke auf einen anderen Tag und eine andere Uhrzeit, in Schritten von 15 Minuten, die
Zeile „mehrtägig“ nicht. Beim Ziehen tritt das Original zurück, die **Vorschau** (`CalendarMovePreview`) zeigt die neue
Lage mit gestricheltem Rahmen. Ohne `onMoveEvent` (schmales Fenster) und per Touch zieht nichts.

**Dauer ziehen:** Mit `onResizeEvent` tragen Blöcke im Zeitraster an Ober- und Unterkante **Griffe**
(`CalendarResizeHandle`), sichtbar beim Darüberfahren, mit senkrechtem Doppelpfeil als Mauszeiger. Sie ändern Beginn bzw.
Ende in Schritten von 15 Minuten, mindestens 15 Minuten und innerhalb des Tages der Spalte. Über Mitternacht trägt der erste
Teil den oberen, der letzte den unteren Griff. Die Vorschau nennt die neue Zeit, Loslassen neben dem Raster bricht ab wie beim
Verschieben. Griffe gibt es nur mit einem feinen Zeiger (Maus oder Stift, `any-pointer: fine`), per Touch zieht nichts.

**Kleiner Monatskalender** (`CalendarMiniMonth`): Monatsname, Blättern und Tage. Heute gefüllt in `primary`, der gewählte
Tag mit Ring.

**Kalenderliste** (`CalendarList`): Karte, nach Tagen gruppiert, Tag und Wochentag am Rand. Je Veranstaltung Farbpunkt, Zeit,
Titel, Art als Chip in ihrer Farbe und Ort, im schmalen Fenster zweizeilig ohne Chip. Ist der gezeigte Monat bekannt, steht
an Tagen außerhalb davon der Monat beim Tag („29. Jan.“).

**Monat im schmalen Fenster** (`CalendarMonthCompact`): Monatsraster mit bis zu drei Punkten je Tag, der gewählte Tag auf
`saarwasser`, darunter die Veranstaltungen dieses Tages.

**Ansichtswahl** (`SegmentedControl`): genau eine von wenigen Ansichten, z. B. „Tag“, „Woche“, „Monat“, „Liste“.
- Voll gerundete Leiste auf `card`, je Ansicht ein Knopf, 44 px hoch, gewählt `primary`. Der gewählte Knopf zählt nicht als
  Hauptbutton.

**Farbiges Kontrollkästchen** (`ColorCheckbox`): eine Veranstaltungsart im Filter.
- Angekreuzt in der Punktfarbe der Art, der Name steht daneben. Die ganze Zeile ist 44 px hoch und klickbar.

**Schwebender Knopf** (`FloatingButton`): die Hauptaktion im schmalen Fenster unten rechts.
- 56 px, rund, nur Symbol mit zugänglichem Namen. Zählt als Hauptbutton.

**Ankerfeld** (`AnchoredPanel`): Ansehen oder Bearbeiten eines Eintrags an seiner Stelle.
- Im breiten Fenster ein Popover neben dem Auslöser, im schmalen ein Blatt von unten. Escape schließt, der Fokus kehrt
  zum Auslöser zurück.
- Zum Löschen steht die Rückfrage direkt darin, ohne zweiten Dialog (`InlineDeleteConfirm`).

**Rückfrage im Ankerfeld** (`InlineDeleteConfirm`): Frage, Satz zur Folge, „Löschen“ (`destructive`) und „Abbrechen“.
- Der Fokus beginnt auf „Abbrechen“. Nur im Ankerfeld, sonst `DeleteWithConfirm`.

### Aufbau

**Seitenkopf** (`PageHeader`): beginnt jede Seite, auch Fehlerseiten, auf `saarwasser` mit Stadtmauer.
- Reihenfolge: Rückweg, Titel als einzige `h1`, Unterzeile, Aktionen.
- Mit `toolbar` stehen Knöpfe vor und hinter dem Titel in einer Zeile, ohne Rückweg und Unterzeile (Kalender). Im
  schmalen Fenster steht der Titel zuerst.
- `wide` für Planer unter der Kopfleiste. `compact` für Mitarbeiter in Web und App, mit Logo oben, unten 28 px gerundet.

**Mauerfläche** (`WallBackdrop`): `saarwasser` mit der Mauer über die ganze Seite.
- Nur als Grundlage von Torrahmen und Boxrahmen, damit beide dieselbe Mauer zeigen.

**Torrahmen** (`GateFrame`): der Rahmen der Seiten, mit denen man hineingeht, also Anmelden und Einmalcode.
- Mauerfläche, in der Mitte ein Torbogen aus Steinen mit Schlussstein, darin
  der Inhalt auf `card`. Die Fugen zwischen Karte und Steinen sind `saarwasser`.
- Nur für die Anmeldeseite, Seiten der Web-App beginnen mit dem Seitenkopf.

**Boxrahmen** (`BoxFrame`): der Rahmen aller anderen Seiten der Anmeldung.
- Mauerfläche, darauf eine Karte (`Card`), waagerecht und senkrecht mittig. Ist der Inhalt höher als das Fenster, wächst sie nach unten und die Seite scrollt.
- Der Inhalt ist höchstens so breit wie im Tor in voller Größe: 300 px, ab `sm` 336 px.
- Nur für die Anmeldeseite.

**Listenkarte** (`ListCard`): ein Eintrag, der zu einer Unterseite führt, für Mitarbeiter.
- Titel als `h2`, Nebentext, rechts ein Pfeil in `primary`. Die ganze Karte ist der Link.

**Leerer Zustand** (`EmptyState`): ein Satz, warum hier nichts steht, und wenn möglich die nächste Aktion.

**Ladezustand** (`LoadingState`): als Text für Screenreader vorhanden, ohne dass die Seite beim Laden springt.

**Fehlerzustand** (`ErrorState`): Hinweis `fehler` mit dem Grund, dazu „Erneut versuchen“, wenn das helfen kann.

## Logo und Stadtmauer

Die Geometrie steht einmal als Daten in `drawings.json` (`@repo/design-tokens/drawings`): `gate` (das Logo), `gateSmall`
(alleinstehende Icons von 16 bis 32 px, z. B. Favicon), `cityWall` sowie für die Anmeldeseite `wallStone` (Stein der
Mauer über die ganze Seite, in Tor- und Boxrahmen) und `gateArch` (Torbogen und Pfeiler um die Karte, breit und schmal). Im Schriftzug steht auch klein das neunteilige `gate`. Farben sind dort Token-Namen, keine Werte. Die Steine der Mauer werden
nach links unten durchsichtig, rechts oben sind sie deckend. In der Aussparung (`gateOpening`) steht das Tor, seine
Steine in `tor` statt `primary`, der Schlussstein bleibt `schlussstein`. Die Mauer ist Schmuck und für Screenreader
verborgen.

## Anmeldeseite

Die Anmeldeseite zeigt Keycloak (ADR 0004), sie gehört trotzdem zum Designsystem: Jede Seite steht auf der Mauer, darin
die Wortmarke in `text-logo-lg`, der Name der Gemeinde (Anzeigename des Realms, entfällt ohne Namen), der Titel als `h1`
und der Inhalt. Auf der Anmeldung steht unter dem Formular der Hinweis zum persönlichen Link. Sie folgt der
Geräteeinstellung, einen Schalter für das Theme gibt es nicht.

Das Tor ist das Eingangstor und steht nur für das Hineingehen: Anmelden (auch mit Fehler oder Passkeys) und der
Einmalcode beim Anmelden stehen im Torrahmen. Alle anderen Seiten, auch die von Keycloakify, stehen im Boxrahmen.

Wortmarke, Name der Gemeinde und Titel stehen zentriert, mehrzeilige Titel brechen ausgewogen um (`text-balance`).
Beschriftungen, Felder, Fehler am Feld und der Text in Hinweisen bleiben linksbündig. Das geht dem Mockup `G-Login` vor.

Das Login-Theme liegt in `apps/keycloak` und nutzt `@repo/ui`. Anmelden, Passwort vergessen, neues Passwort, Hinweis,
Fehler, Sitzung abgelaufen, Abmelden sowie zweiter Faktor, dessen Einrichtung und Entfernen sind eigene Seiten. Alle übrigen kommen
von Keycloakify und bekommen ihren Rahmen und die Klassen aus `src/login/classes.ts`. Das gilt auch für die
Anmeldung mit Passkeys (`enableWebAuthnConditionalUI`). Alle Texte mit „du“ stehen in
`src/login/i18n.ts`, die der E-Mails von Keycloak in `src/email/messages/`. Die Seite lädt nichts von fremden Servern.

## Texte

- **Anrede mit „du“**: „Trag deine Verfügbarkeit ein“, „Dafür fehlt dir die Berechtigung.“
- **Begriffe aus `CONTEXT.md`.** Für Mitarbeiter heißt eine Veranstaltung „Termin“ (Abfrageseite, App, E-Mails), in
  der Planung „Veranstaltung“.
- **Datum mit Wochentag**: „So., 3. Mai 2026“. Uhrzeiten als „10:00 Uhr“.
- **Buttons sagen, was passiert**: „Verfügbarkeit speichern“, „Abfrage starten“, nicht „OK“ oder „Absenden“.
- **Keine Gender-Sonderzeichen** (siehe `CLAUDE.md` im Repo-Root).

Die Regeln gelten für Web-App, App, Anmeldeseite und E-Mails.

## Dunkles Theme

Jeder Farb-Token hat einen hellen und einen dunklen Wert (`light-dark()` in `theme.css`). Ohne Wahl gilt die
Geräteeinstellung, mit der Darstellungswahl (`ThemeChoice`) das gewählte Theme. Oberflächen brauchen deshalb keine eigenen `dark:`-Klassen, sie nutzen nur Tokens. Eine Ausnahme ist
nötig, wo etwas in beiden Themes hell oder abgedunkelt bleiben muss, z. B. der QR-Code oder der Schleier hinter einem
Dialog der App. Wie die Wahl technisch wirkt, steht in ADR 0006.

## Was wie geprüft wird

| Regel | Prüfung |
| --- | --- |
| nur Farb-Tokens | Lint `design/nur-farb-tokens` |
| Schriftskala | Lint `design/schriftskala` |
| Kontrast der Paare aus Fläche und Text | Test `themeTokens.test.ts` |
| Bausteine sehen hell und dunkel richtig aus | Storybook von `@repo/ui`, für die App Bildschirmfotos im PR |
| Baustein nicht nachgebaut, richtige Variante, ein Hauptbutton, Texte | Review gegen diese Datei |
