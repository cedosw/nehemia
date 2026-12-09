# Rollen an der Person, Berechtigungen am Nutzer, Diensteinteilung ohne Status

Für die Musikplanung werden Musiker eingeteilt, die Nehemia nie selbst nutzen, oder erst später per persönlichem Link oder App. Rollen wie Leitung, Piano oder Gesang hängen deshalb an der **Person** und nicht mehr am **Nutzer**, und eine **Diensteinteilung** verbindet Person, Rolle und Veranstaltung. Was ein Nutzer in Nehemia darf, z. B. einen Bereich planen, ist eine eigene **Berechtigung** und folgt nicht aus seinen Rollen.

Einladung und Zusage bleiben vorerst in Worshiptools (Map „Musikplanung“, #6). Die Diensteinteilung ist deshalb reine Planung und hat keinen Status (bisher unbestätigt, angefragt, zugesagt, abgelehnt). Ein Status kommt erst zurück, wenn Nehemia Einladung und Zusage selbst übernimmt.

## Considered Options

- **Jeder Musiker bekommt einen Nutzer, Rollen bleiben am Nutzer.** Verworfen: Personen, die nur eingetragen werden, bräuchten ein Konto, das sie nie benutzen, und Rollen müssten weiter zwei Dinge bedeuten, Aufgabe bei einer Veranstaltung und Recht in Nehemia.

## Consequences

`user_roles` (Rollen am Nutzer), `event_assignements.user_id` und `EventAssignmentStatus` entsprechen nicht mehr dem Fachmodell und werden beim Umbau ersetzt. Die bisherige Kategorie einer Rolle heißt **Bereich**.
