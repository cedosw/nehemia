# Designsystem: shadcn/ui mit eigenem Theme „Saarufer Pastell“

Die Web-App braucht ein einheitliches Aussehen, das auch Agenten zuverlässig umsetzen. Wir nutzen shadcn/ui (Stil
`base-nova` auf Base UI), weil die Komponenten als Quellcode im Repo liegen und sich über CSS-Variablen thematisieren
lassen.

Das Theme heißt „Saarufer Pastell“: gedeckte Farben vom Saarufer mit Saar tief als Aktionsfarbe, Bricolage Grotesque
für Überschriften, Inter für alles andere, runde Formen, dazu ein eigenes Logo (ein Tor aus Steinen) und eine
Stadtmauer als Schmuck. Es hat einen hellen und einen dunklen Satz Werte.

Es löst „Klar und herzlich“ ab, das sich eng an die Webseite der Gemeinde anlehnte (das Blau dieser Webseite, `#0069B4`
als Aktionsfarbe, Source Serif 4 für Seitentitel). Nehemia bekommt mit Logo und Mauer mehr eigenen Charakter, das Blau
dieser Webseite ist deshalb nicht mehr die Aktionsfarbe.

Die Tokens stehen in `packages/design-tokens/theme.css`, die gemeinsamen Regeln in `packages/design-tokens/DESIGN.md`, Besonderheiten der Web-App in `apps/web/DESIGN.md`.

Wie Web-App, Anmeldeseite und App dieselben Bausteine bekommen, entscheidet ADR 0007.

## Helles und dunkles Theme

Jeder Farb-Token steht in `theme.css` einmal als `light-dark(hell, dunkel)`. Welcher Wert gilt, bestimmt das
`color-scheme`: ohne Wahl die Geräteeinstellung. Im Web legt das Attribut `data-theme` (`light` oder `dark`) am
`html`-Element das Theme gegen die Geräteeinstellung fest, `color-scheme` und die Tailwind-Variante `dark:` folgen ihm
(`packages/ui/src/styles/globals.css`). In der App übersetzt `react-native-css` `light-dark()` in
`@media (prefers-color-scheme: dark)`, eine Wahl geschieht dort über `Appearance.setColorScheme()`. Die Werte werden für keinen der Wege wiederholt.

Die Wahl trifft man mit dem Baustein `ThemeChoice` („System“, „Hell“, „Dunkel“). Sie gilt je Browser bzw. Gerät und
wird nicht in der API gespeichert. Im Web liegt sie im Cookie `theme`, damit der Server `data-theme` und `theme-color`
schon mit dem ersten HTML ausliefert und nichts aufblitzt. Deshalb rendert jede Seite je Anfrage. In der App liegt sie
im SecureStore und wird beim Start gesetzt, bevor die erste Ansicht erscheint. Der Startbildschirm (Splash) davor folgt
der Geräteeinstellung, ebenso die Anmeldeseite von Keycloak.

Next.js übersetzt `light-dark()` beim Build für ältere Browser in eigene Variablen, die nur dort umschalten, wo
`color-scheme` in einem Stylesheet steht. Das Theme wird deshalb über das Attribut gewählt, nicht über
`style="color-scheme: …"`.

## Consequences

Neue Oberflächen nutzen nur shadcn-Komponenten und Tokens, keine festen Farben. Fachliche Zustände wie die
Verfügbarkeit haben eigene Tokens (`verfuegbar-ja` usw.).

Damit Agenten sich daran halten, prüft eine ESLint-Regel (`@repo/eslint-config/design-tokens`, in Web-App, `@repo/ui` und App) feste Farbwerte,
Farbklassen der Tailwind-Standardpalette und Farben in `style`, ausgenommen `src/components/ui/`. Weiche Regeln wie ein Hauptbutton pro
Ansicht bleiben bei `DESIGN.md` und Review.

## Native App

Die App (`apps/mobile`, Expo) nutzt React Native Reusables mit NativeWind, die Portierung von shadcn: Komponenten als
Quellcode im Repo, Tailwind-Klassen und dieselben Token-Namen wie im Web. Agenten arbeiten so in Web und App nach
demselben Modell. Bibliotheken mit eigenem Theming (Tamagui, React Native Paper) hätten ein zweites Designsystem
bedeutet.

Die Tokens liegen in `packages/design-tokens/theme.css` (Tailwind 4, `:root` mit den Werten und `@theme inline` mit den
Zuordnungen zu Farbnamen). `@repo/ui` (`src/styles/globals.css`, das die Web-App importiert) und App (`global.css`) binden die Datei ein,
Werte werden nie kopiert.
Einzige Ausnahme ist das Favicon `apps/web/src/app/icon.svg`: Eine statische Datei kann keine Tokens lesen, sie enthält
die Werte als Kopie, und `icon.test.ts` prüft, dass sie übereinstimmen.
Das setzt NativeWind 5 mit Tailwind 4 voraus, weil NativeWind 4 an Tailwind 3 gebunden ist und die Datei dort nicht lesen
könnte. NativeWind 5 ist zum Zeitpunkt der Entscheidung ein Release Candidate (`5.0.0-rc.2`), die Version ist fest
eingetragen und wird beim Update geprüft. `apps/mobile/DESIGN.md` nennt die Besonderheiten der App.
