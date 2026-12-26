# Mockups „Saarufer Pastell“

Bilder der gewählten Variante G unter `screens/`, je Ansicht hell und dunkel (`G-Personen-hell.png`,
`G-Personen-dunkel.png`). Tickets nennen nur die Kennung ohne Endung, z. B. `G-Personen`. Die gezeigten Personen sind
erfunden.

**Rangfolge bei Widerspruch:** Ticket, dann `packages/design-tokens/DESIGN.md`, dann Mockup. Das Mockup zeigt Inhalt,
Aufbau und Reihenfolge einer Ansicht. Farben, Schriftgrößen, Maße und Bausteine kommen aus `DESIGN.md`, nie aus dem Bild
abgemessen. Begriffe richten sich nach `CONTEXT.md`.

| Kennung | Ansicht | Route | Breite |
| --- | --- | --- | --- |
| `G-Abfragen` | Verfügbarkeitsabfragen | `/abfragen` | 1280 |
| `G-Einteilung` | Einteilungsübersicht | `/abfragen/[id]` | 1440 |
| `G-Veranstaltungen` | Kommende Veranstaltungen | `/veranstaltungen` | 1280 |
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
