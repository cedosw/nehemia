# Gemeinsame Bausteine für Web-App, Anmeldeseite und App

Nehemia hat drei Oberflächen: die Web-App, die Anmeldeseite von Keycloak und die native App. Gemeinsame Farben (ADR 0006)
reichen nicht für ein einheitliches Aussehen, wenn jede Oberfläche Chips, Karten oder Seitenköpfe selbst baut. Deshalb
gibt es einen Katalog der Bausteine in `packages/design-tokens/DESIGN.md` und so wenige Umsetzungen davon wie möglich:

- **Web-App und Anmeldeseite** nutzen dieselben React-Komponenten aus `packages/ui` (`@repo/ui`). Die Anmeldeseite
  entsteht mit Keycloakify in `apps/keycloak`, das daraus ein Login-Theme für Keycloak baut.
- **Die App** setzt die Bausteine mit React Native Reusables selbst um, unter denselben englischen Namen. Komponenten für
  den Browser laufen in React Native nicht, geteilt sind Tokens, Zeichnungen und der Katalog.

`@repo/ui` enthält nur Komponenten ohne fachliche Logik. Was Routen, API oder Fachbegriffe kennt, bleibt in `apps/web`.

Das Theme kommt als JAR in ein eigenes Keycloak-Image, gebaut in GitHub Actions wie die Images von API und Web-App. So
braucht der Server weder Java noch Maven, und Theme und Keycloak-Version passen immer zusammen.

## Considered Options

- **Login-Theme mit CSS auf Basis von `keycloak.v2`:** war fertig umgesetzt (PR #181). Verworfen, weil es eine dritte
  Umsetzung der Bausteine in CSS und Vorlagen gewesen wäre, die bei jeder Änderung von Hand nachgezogen werden muss.
- **Keycloakify auch für die Konto-Konsole:** verworfen, weil sie auf PatternFly beruht und weitgehend neu gebaut werden
  müsste. Stattdessen springt die Seite „Mein Zugang“ der Web-App für Passwort und zweiten Faktor über „Application
  Initiated Actions“ auf die Anmeldeseite und danach zurück. Die Konto-Konsole ist damit überflüssig und in Caddy
  gesperrt, der Client `account` bleibt aktiv, weil Keycloak ihn intern braucht.
- **CSS für Anmeldeseite und Konto-Konsole:** verworfen, weil die Konto-Konsole damit nur ähnlich aussähe.

## Consequences

- Keycloak zeigt Seiten ohne eigene Umsetzung in seinem alten Standardaussehen. Alle Seiten, die ein Nutzer sehen kann,
  müssen deshalb umgesetzt sein, auch seltene wie „Sitzung abgelaufen“.
- Vor einem Update von Keycloak wird geprüft, ob Keycloakify die neue Version unterstützt.
- Das Bauen des Themes braucht Java und Maven, in der CI und lokal übernimmt das der Docker-Build.
- Ein neuer Baustein kommt zuerst in den Katalog, dann in die Umsetzungen. Dass Web und App zusammenpassen, prüft das
  Review gegen den Katalog, ein Test kann es nicht.
