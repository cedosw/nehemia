# Mockups „Saarufer Pastell“

Bilder der gewählten Variante G unter `screens/`, je Ansicht hell und dunkel (`G-Personen-hell.png`,
`G-Personen-dunkel.png`). Tickets nennen nur die Kennung ohne Endung, z. B. `G-Personen`. Die gezeigten Personen sind
erfunden. Die Kalender-Ansichten, Veranstaltungsarten und Mein Zugang stammen aus einem interaktiven Prototyp:
[Nehemia Mockups G und I](https://claude.ai/artifact/V1XNJ6Co99ZcMAB8h4rHdT), Abschnitt „Kalender für Veranstaltungen“.

Mockups, Logo und App-Icons sind im Projekt entstanden, mit KI-Unterstützung (Claude), und stehen unter der Lizenz des
Projekts. Logo und Icons werden aus `packages/design-tokens/drawings.json` erzeugt. Fremde Bilder enthalten sie nicht.
Die Schriften Inter und Bricolage Grotesque stehen unter der SIL Open Font License und kommen als Pakete, nicht im Repo.

**Rangfolge bei Widerspruch:** Ticket, dann `packages/design-tokens/DESIGN.md`, dann Mockup. Das Mockup zeigt Inhalt,
Aufbau und Reihenfolge einer Ansicht. Farben, Schriftgrößen, Maße und Bausteine kommen aus `DESIGN.md`, nie aus dem Bild
abgemessen. Begriffe richten sich nach `CONTEXT.md`.

| Kennung | Ansicht | Route | Breite |
| --- | --- | --- | --- |
| `G-Abfragen` | Verfügbarkeitsabfragen | `/abfragen` | 1280 |
| `G-Einteilung` | Einteilungsübersicht | `/abfragen/[id]` | 1440 |
| `G-Kalender-Monat`, `G-Kalender-Woche`, `G-Kalender-Liste` | Kalender der Veranstaltungen in Monat, Woche und Liste | `/veranstaltungen` | 1440 |
| `G-Kalender-Ansehen`, `G-Kalender-Anlegen` | Veranstaltung im Kalender ansehen und anlegen | `/veranstaltungen` | 1440 |
| `G-Kalender-Handy-Monat`, `G-Kalender-Handy-Liste` | Kalender im schmalen Fenster | `/veranstaltungen` | 390 |
| `G-Veranstaltungsarten`, `G-Veranstaltungsart-Bearbeiten` | Veranstaltungsarten pflegen | `/veranstaltungsarten` | 1280 |
| `G-Mein-Zugang` | Mein Zugang mit Kalenderabo | `/mein-zugang` | 1280 |
| `G-Farben-Veranstaltungsarten` | Farbpaare der Veranstaltungsarten, hell und dunkel auf einem Bild | – | 1440 |
| `G-Personen` | Personen | `/personen` | 1280 |
| `G-Person` | Person bearbeiten | `/personen/[id]` | 1280 |
| `G-Handy-Start` | Übersicht für Mitarbeiter | `/l/[token]`, Start der App | 390 |
| `G-Handy-Abfrage` | Verfügbarkeit angeben | `/l/[token]/abfrage/[id]`, Abfrage der App | 390 |
| `G-Login`, `G-Login-Handy` | Anmeldeseite von Keycloak | `/auth/realms/nehemia/…` | 1280, 390 |

## Wo die Bilder bewusst nicht gelten

- Schriftgrößen von 13 und 15 px und weitere Zwischengrößen: Es gilt die Schriftskala.
- „Gültig“, „Kein Link“, „Aktiv“ und „besetzt“ in Verfügbarkeitsfarben: Es gelten die Chips `erfolg` und `neutral`.
- Rundes Suchfeld in `G-Personen`: Eingabefelder haben `rounded-lg`.
- Fehlender Rücklink in `G-Einteilung` und `G-Handy-Abfrage`: Jede Unterseite hat einen.

Die Bilder halten den Entwurf fest und werden nicht nachgeführt, wenn sich die Oberfläche ändert.
