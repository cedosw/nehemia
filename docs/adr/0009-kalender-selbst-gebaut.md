# Kalender selbst gebaut, Drag & Drop mit dnd-kit

Die Kalenderseite für Veranstaltungen (Ansichten Tag, Woche, Monat und Liste) folgt der Bedienung von Google Kalender, hat aber nach den Mockups ein eigenes Aussehen aus den Tokens von `packages/design-tokens`. Monatsraster, Zeitraster und kleiner Monatskalender sind deshalb eigene Komponenten ohne Fachlogik in `@repo/ui` (ADR 0007). Für das Verschieben und das Ziehen der Dauer nutzen sie **dnd-kit**. Es bringt Pointer- und Tastatursteuerung, Ansagen für Screenreader und Modifier zum Einrasten im 15-Minuten-Raster mit.

## Considered Options

- **Kalenderbibliothek wie FullCalendar oder Schedule-X.** Verworfen: Ihr Aussehen gegen unsere Tokens und den Dunkelmodus zu stylen kostet mehr, als die Ansichten selbst zu bauen. Barrierefreiheit und Bedienung am Handy hingen an der Bibliothek.
- **react-dnd.** Verworfen: Es wird seit Jahren kaum gepflegt. Das HTML5-Backend kennt weder Touch noch Tastatur.
- **Natives HTML5 Drag & Drop oder pragmatic-drag-and-drop.** Verworfen: Einrasten im Raster, Ziehen an Ober- und Unterkante und Tastatursteuerung müssten wir selbst bauen.

## Consequences

- Die Algorithmen für die Anordnung liegen bei uns und brauchen eigene Tests: mehrtägige Balken mit „+n weitere“ und Spalten bei Überschneidungen. Dazu gehört die Regel, dass Veranstaltungen unter 24 Stunden über Mitternacht im Zeitraster bleiben.
- Am Handy gibt es kein Drag & Drop. Dort und für die Tastatur ist das Formular der Weg, Zeiten zu ändern.
