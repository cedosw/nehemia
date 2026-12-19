# Designsystem: shadcn/ui mit eigenem Theme „Klar und herzlich“

Die Web-App braucht ein einheitliches Aussehen, das auch Agenten zuverlässig umsetzen. Wir nutzen shadcn/ui (Stil
`base-nova` auf Base UI), weil die Komponenten als Quellcode im Repo liegen und sich über CSS-Variablen thematisieren
lassen.

Das Theme ist aus einem Moodboard mit vier Richtungen entstanden. Gewählt ist „Klar und herzlich“: Aufbau, Dichte und
Inter als Schrift eines sachlichen Werkzeugs, dazu warmes Papierweiß, Source Serif 4 für Seitentitel und Farben vom
Saarufer aus dem Willkommensbild von feg-sb.de. Das FeG-Blau `#0069B4` der Webseite bleibt die einzige Aktionsfarbe.

Tokens stehen in `apps/web/src/app/globals.css`, die Regeln in `apps/web/DESIGN.md`.

## Consequences

Neue Oberflächen nutzen nur shadcn-Komponenten und Tokens, keine festen Farben. Fachliche Zustände wie die
Verfügbarkeit haben eigene Tokens (`verfuegbar-ja` usw.). Ein dunkles Theme ist noch offen.
