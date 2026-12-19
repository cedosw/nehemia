# Persönlicher Link verschlüsselt gespeichert, damit jede Benachrichtigung ihn enthält

Musiker ohne App kommen über die E-Mail zum Start einer Verfügbarkeitsabfrage und über die Erinnerungen zur Abfrageseite. Dafür muss jede dieser Mails den **persönlichen Link** enthalten. Nehemia speichert deshalb zu jedem persönlichen Link zwei Dinge: einen Hash, über den ein eingehender Link gefunden wird, und den Link selbst, verschlüsselt mit einem Schlüssel aus der Serverkonfiguration. Wer nur die Datenbank erbeutet, kann mit dem verschlüsselten Link nichts anfangen. Der Link erlaubt ohnehin nur, die eigenen Verfügbarkeiten zu sehen und anzugeben. Für **gebundene Geräte** bleibt es beim reinen Hash, denn sie müssen nie erneut verschickt werden.

## Considered Options

- **Nur Hash, Mail ohne Link** („Öffne deinen persönlichen Link oder die App“), wie in der Recherche zur Anmeldung ohne Passwort empfohlen. Verworfen: Der Musiker müsste eine alte Mail oder ein Lesezeichen suchen, für wenig technikaffine Musiker eine echte Hürde.
- **Nur Hash, jede Mail mit neuem Link.** Verworfen: Jede Mail macht ältere Mails und Lesezeichen ungültig, das verwirrt mehr, als es schützt.

## Consequences

Der Schlüssel gehört zur Serverkonfiguration und nicht in die Datenbank oder deren Backups. Geht er verloren, lassen sich gespeicherte Links nicht mehr verschicken, sie bleiben aber über den Hash gültig. Dann erzeugt der Planer für die betroffenen Personen neue Links. Wird der Schlüssel gewechselt, müssen die gespeicherten Links neu verschlüsselt werden.
