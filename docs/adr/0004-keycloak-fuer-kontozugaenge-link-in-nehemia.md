# Keycloak für Kontozugänge, persönlicher Link und Gerätebindung in Nehemia

Nehemia hat zwei Arten der Anmeldung. **Kontozugänge** (E-Mail und Passwort, optional zweiter Faktor oder Passkey) für Nutzer mit Berechtigungen laufen über Keycloak, weil dahinter später sensible Daten wie Gemeindeliste oder Spenden liegen sollen und Passwortregeln, Schutz gegen Durchprobieren, Passwort-Reset und zweiter Faktor dort geprüft und fertig sind. **Persönlicher Link** und **gebundenes Gerät** für Musiker verwaltet Nehemia selbst: Sie erlauben nur das Angeben der eigenen Verfügbarkeit, sind dauerhaft gültig bis zum Widerruf und passen nicht in das Modell von Keycloak. Die API akzeptiert beides, Berechtigungen wirken nur mit einem Keycloak-Token.

## Considered Options

- **Alles in Keycloak**, Links über ein eigenes Authenticator-Plugin oder die Community-Erweiterung „magic link“, Geräte über Offline-Sessions. Verworfen: Keycloak kennt nur kurzlebige Einmal-Links, ein dauerhafter Schlüssel und die Gerätebindung wären Sonderlogik an der Stelle, die am schwersten zu testen und zu aktualisieren ist.
- **Ohne Keycloak**, Passwort-Anmeldung selbst in Ktor. Verworfen: Sicherheitskritischer Eigenbau, obwohl die einzige Hürde der Speicher war (Keycloak braucht etwa 1250 MB RAM, ein Pi Zero 2 W hat 512 MB). Betrieben wird auf einem VPS oder größeren Pi.

## Consequences

`users.keycloak_id` wird optional: Musiker ohne Berechtigung haben kein Keycloak-Konto. Konten legt ein Administrator an, die Selbstregistrierung in Keycloak ist aus. Ob ein zweiter Faktor Pflicht ist, ist Keycloak-Konfiguration und keine Codeänderung.
