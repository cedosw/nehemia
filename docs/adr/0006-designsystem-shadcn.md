# Designsystem: shadcn/ui mit eigenem Theme „Klar und herzlich“

Die Web-App braucht ein einheitliches Aussehen, das auch Agenten zuverlässig umsetzen. Wir nutzen shadcn/ui (Stil
`base-nova` auf Base UI), weil die Komponenten als Quellcode im Repo liegen und sich über CSS-Variablen thematisieren
lassen.

Das Theme ist aus einem Moodboard mit vier Richtungen entstanden. Gewählt ist „Klar und herzlich“: Aufbau, Dichte und
Inter als Schrift eines sachlichen Werkzeugs, dazu warmes Papierweiß, Source Serif 4 für Seitentitel und Farben vom
Saarufer aus dem Willkommensbild von feg-sb.de. Das FeG-Blau `#0069B4` der Webseite bleibt die einzige Aktionsfarbe.

Die Tokens stehen in `packages/design-tokens/theme.css`, die gemeinsamen Regeln in `packages/design-tokens/DESIGN.md`, Besonderheiten der Web-App in `apps/web/DESIGN.md`.

## Consequences

Neue Oberflächen nutzen nur shadcn-Komponenten und Tokens, keine festen Farben. Fachliche Zustände wie die
Verfügbarkeit haben eigene Tokens (`verfuegbar-ja` usw.).

Damit Agenten sich daran halten, prüft eine ESLint-Regel (`@repo/eslint-config/design-tokens`, in Web-App und App) feste Farbwerte, Farbklassen der
Tailwind-Standardpalette und Farben in `style`, ausgenommen `src/components/ui/`. Weiche Regeln wie ein Hauptbutton pro
Ansicht bleiben bei `DESIGN.md` und Review.

Ein dunkles Theme ist bewusst nicht vorgesehen.

## Native App

Die App (`apps/mobile`, Expo) nutzt React Native Reusables mit NativeWind, die Portierung von shadcn: Komponenten als
Quellcode im Repo, Tailwind-Klassen und dieselben Token-Namen wie im Web. Agenten arbeiten so in Web und App nach
demselben Modell. Bibliotheken mit eigenem Theming (Tamagui, React Native Paper) hätten ein zweites Designsystem
bedeutet.

Die Tokens liegen in `packages/design-tokens/theme.css` (Tailwind 4, `:root` mit den Werten und `@theme inline` mit den
Zuordnungen zu Farbnamen). Web-App (`globals.css`) und App (`global.css`) binden die Datei ein, Werte werden nie kopiert.
Das setzt NativeWind 5 mit Tailwind 4 voraus, weil NativeWind 4 an Tailwind 3 gebunden ist und die Datei dort nicht lesen
könnte. NativeWind 5 ist zum Zeitpunkt der Entscheidung ein Release Candidate (`5.0.0-rc.2`), die Version ist fest
eingetragen und wird beim Update geprüft. `apps/mobile/DESIGN.md` nennt die Besonderheiten der App.
