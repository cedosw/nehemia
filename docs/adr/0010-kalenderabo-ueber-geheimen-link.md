# Kalenderabo über einen geheimen Link ohne Anmeldung

Veranstaltungen werden nur noch in Nehemia gepflegt, viele wollen sie aber weiter in Google Kalender oder auf dem Handy sehen. Kalenderprogramme rufen ein Abo regelmäßig im Hintergrund ab und können sich dabei nicht über Keycloak anmelden. Nehemia bietet deshalb pro Nutzer ein **Kalenderabo** an: einen iCal-Endpunkt ohne Anmeldung, den ein geheimer, zufälliger Link öffnet. Der Link gibt nur lesenden Zugriff auf die Veranstaltungen, ohne Diensteinteilungen. Er liefert nur etwas, solange sein Nutzer aktiv ist und Veranstaltungen sehen darf. Der Nutzer kann ihn unter „Mein Zugang“ jederzeit durch einen neuen ersetzen. Wird der Nutzer archiviert, wird sein Kalenderabo gelöscht.

## Considered Options

- **Synchronisation mit Google Kalender in beide Richtungen.** Verworfen: Sie bindet Nehemia an einen Anbieter, braucht OAuth und Regeln für Konflikte und macht Nehemia nicht mehr zur einzigen Quelle.
- **Ein gemeinsamer Link für die ganze Gemeinde.** Verworfen: Er lässt sich nicht für einzelne Personen widerrufen und gilt weiter, wenn jemand seine Berechtigungen verliert.
- **Feed mit Anmeldung (HTTP Basic oder Token im Header).** Verworfen: Google Kalender und die meisten Handys können ein Abo nur über eine URL abrufen.

## Consequences

- Wer den Link kennt, sieht alle Veranstaltungen. Er gehört deshalb nicht in Logs. Die Seite „Mein Zugang“ weist darauf hin, ihn nicht weiterzugeben.
- „Link kopieren“ soll den Link jederzeit wieder anzeigen. Gespeichert wird er deshalb wie der persönliche Link (ADR 0005): als Hash zum Finden und verschlüsselt zum erneuten Anzeigen.
- Google Kalender ruft Abos nur in großen Abständen ab, meist einmal am Tag oder seltener. Änderungen erscheinen dort verzögert, maßgeblich bleibt Nehemia.
