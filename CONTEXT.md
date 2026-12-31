# Nehemia

Open-Source-Gemeindeverwaltung: Personen und Nutzerkonten, Veranstaltungen mit Diensteinteilung, Lieder und Mediendateien.

Jeder Begriff nennt unter _Im Code_ seinen Namen im Code und unter _Avoid_ Wörter, die in Gesprächen, Tickets und Oberfläche dafür nicht verwendet werden.

## Language

### Personen und Zugriff

**Person**:
Ein Mensch, den die Gemeinde führt. Pflicht ist nur der Name; Anrede, Geschlecht, Geburtsdatum, Kontaktdaten und höchstens eine Adresse sind optional. Ob die Person Mitglied ist, ist ein eigenes Merkmal. Eine Person bleibt Person, auch wenn sie nicht mehr mitarbeitet oder wegzieht.
_Im Code_: `Person`
_Avoid_: Kontakt, Mitglied (nur für Personen mit Mitgliedschaft)

**Mitglied**:
Eine Person, die Mitglied der Gemeinde ist.
_Im Code_: `Person.isMember`

**Mitarbeiter**:
Eine Person mit mindestens einer Rolle in einem Bereich, z. B. die Musiker im Bereich Musik. Nehemia behandelt die Mitarbeiter aller Bereiche gleich.
_Im Code_: kein eigener Typ, ergibt sich aus `PersonRole`
_Avoid_: Musiker als Fachbegriff (nur als Alltagswort für die Mitarbeiter im Bereich Musik), Helfer, Ehrenamtlicher

**Pausiert**:
Ein Mitarbeiter, der eine Zeit lang nicht mitarbeitet, z. B. in Elternzeit, optional bis zu einem Datum, danach ist er von selbst wieder dabei. Die Pause gilt für alle Bereiche, die Rollen bleiben erhalten. Wer pausiert, bekommt keine Verfügbarkeitsabfragen und Benachrichtigungen, steht aber weiter in der Planung und kann eingeteilt werden. Pausieren dürfen die Planer seiner Bereiche und der Admin.
_Im Code_: `PersonPauseModel` (`persons.is_paused`, `persons.paused_until`, Endpunkt `/persons/{id}/pause`)
_Avoid_: archiviert, inaktiv, beurlaubt

**Nutzer**:
Eine Person, die selbst auf Nehemia zugreift, ob per App, Browser oder persönlichem Link. Ein Nutzer ist eingeladen (noch kein Zugang benutzt), aktiv, gesperrt oder archiviert und hat Zugänge und Berechtigungen.
_Im Code_: `User`, Status `INVITED`, `ACTIVE`, `LOCKED`, `ARCHIVED`
_Avoid_: Benutzer, Account, Konto, Person (die Person existiert auch ohne Nutzer)

**Gesperrt**:
Ein Nutzer, dessen Zugänge vorübergehend nicht wirken, z. B. weil sein Konto gehackt wurde. Die Zugänge bleiben bestehen und wirken nach dem Entsperren wieder. Sperren und entsperren darf nur der Admin.
_Im Code_: `UserStatus.LOCKED`

**Archiviert**:
Ein Nutzer, der endgültig keinen Zugriff mehr haben soll, z. B. nach einem Wegzug. Alle Zugänge werden widerrufen, alle Berechtigungen entzogen und das Kalenderabo gelöscht. Der Admin kann ihn zurückholen, er braucht dann neue Zugänge, Berechtigungen und gegebenenfalls ein neues Kalenderabo. Die Person bleibt erhalten und wird dadurch weder pausiert noch verliert sie Rollen.
_Im Code_: `UserStatus.ARCHIVED`
_Avoid_: gelöscht, deaktiviert

**Zugang**:
Ein Weg, auf dem sich ein Nutzer anmeldet: ein persönlicher Link, ein gebundenes Gerät oder ein Kontozugang. Einzeln widerrufbar.
_Im Code_: kein gemeinsamer Typ, je Art eigene Klassen

**Persönlicher Link**:
Ein Zugang, der nur erlaubt, die eigenen Verfügbarkeiten zu sehen und anzugeben, im Browser oder zum Binden eines Geräts. Gilt, bis der Planer ihn widerruft; ein Nutzer hat höchstens einen gültigen persönlichen Link.
_Im Code_: `PersonalLink`
_Avoid_: Magic Link, Einladungslink

**Gebundenes Gerät**:
Ein Zugang für die App auf einem Gerät, entstanden durch Öffnen des persönlichen Links in der App. Erlaubt dasselbe wie der persönliche Link und gilt bis zum Widerruf, auch wenn der Link ersetzt wird. Widerrufen kann es der Planer oder der Nutzer selbst, indem er sich in der App abmeldet.
_Im Code_: `BoundDevice…` (`bound_devices`), siehe `api/CLAUDE.md`
_Avoid_: Token, Gerätetoken

**Kontozugang**:
Ein Zugang mit E-Mail und Passwort, optional mit zweitem Faktor oder Passkey. Nur über ihn wirken Berechtigungen. Ein Nutzer hat höchstens einen Kontozugang. In der Oberfläche heißt er **Anmeldung**, die Seite, auf der jemand Passwort und zweiten Faktor seines Kontozugangs verwaltet, **Mein Zugang**. Dort liegt auch das Kalenderabo.
_Im Code_: Konto in Keycloak, verknüpft über `User.keycloakId`, eingerichtet über `AccountAccess…`
_Avoid_: Konto, Account, Login

**Berechtigung**:
Was ein Nutzer in Nehemia tun darf, über das Angeben eigener Verfügbarkeiten hinaus. Jede Berechtigung hat eine Art; je nach Art bezieht sie sich auf einen Bereich oder auf keinen. Arten sind „Bereich planen“ (für einen Bereich) und „Nehemia verwalten“ (ohne Bereich). Berechtigungen werden einzeln vergeben, es gibt keine Bündel.
_Im Code_: `PlanningPermission` (Art „Bereich planen“), `AdministrationPermission` (Art „Nehemia verwalten“), beide zusammen an der Person `PersonPermissions…`
_Avoid_: Rolle, Recht (die Rolle ist eine Aufgabe bei einer Veranstaltung), Zuständigkeit

**Planer**:
Ein Nutzer mit der Berechtigung, einen Bereich zu planen: Verfügbarkeitsabfragen stellen und Diensteinteilungen vornehmen.
_Im Code_: kein eigener Typ, ein `User` mit `PlanningPermission`

**Admin**:
Ein Nutzer mit der Berechtigung, Nehemia zu verwalten: Bereiche anlegen, Veranstaltungsarten pflegen, Berechtigungen vergeben und alles, was andere Berechtigungen erlauben. Den ersten Admin legt die Einrichtung fest.
_Im Code_: `hasAllPermissions`, ein `User` mit `AdministrationPermission` oder mit der bestätigten E-Mail-Adresse aus `NEHEMIA_ADMIN_EMAIL` (`SetupAdmin`, erster Admin)
_Avoid_: Administrator, Superuser

### Bereiche und Planung

**Bereich**:
Ein Dienst der Gemeinde bei Veranstaltungen, mit eigenen Rollen, der für sich geplant wird, z. B. Musik, Technik, Sprecher, Gottesdienstleitung, Kaffee oder Deko. Welche Bereiche es gibt, sind Daten. Gremien und Ämter, die nicht pro Veranstaltung eingeteilt werden, z. B. Gemeindeleitung oder Kassierer, sind keine Bereiche.
_Im Code_: `Ministry`
_Avoid_: Kategorie, Team (das Team sind die Eingeteilten einer Veranstaltung), Gremium, Amt

**Rolle**:
Eine Aufgabe bei einer Veranstaltung, z. B. Leitung, Piano, Gesang, Schlagzeug, Predigt oder Ton. Gehört zu genau einem Bereich. Eine Person hat die Rollen, die sie übernehmen kann, auch ohne Nutzer zu sein. Welche Rollen es gibt, sind Daten.
_Im Code_: `Role`, an der Person `PersonRole`
_Avoid_: Berechtigung, Recht (was ein Nutzer in Nehemia darf, ist eine Berechtigung)

**Pflichtrolle**:
Eine Rolle eines Bereichs, die bei jeder Veranstaltung seiner Verfügbarkeitsabfragen besetzt sein soll, z. B. Leitung bei Musik. Fehlt sie, warnt Nehemia.
_Im Code_: `Role.mandatory`
_Avoid_: Soll-Besetzung, Mindestbesetzung

**Veranstaltung**:
Ein Zusammenkommen der Gemeinde mit Veranstaltungsart, Beginn, Ende, Ort und Beschreibung. Beginn und Ende haben immer eine Uhrzeit, es gibt keine ganztägigen Veranstaltungen. Kann einen Ablauf haben. Wird unabhängig von Verfügbarkeitsabfragen gepflegt. In der Oberfläche für Mitarbeiter (Abfrageseite, App, E-Mails) heißt sie **Termin**.
_Im Code_: `Event`
_Avoid_: Zusatztermin, Event, Termin in der Planung

**Veranstaltungsart**:
Die Einordnung einer Veranstaltung, z. B. Gottesdienst, Konzert oder Gemeindefest, mit Name und Farbe. Welche Veranstaltungsarten es gibt, sind Daten, die der Admin pflegt. Genau eine ist der Standard für neue Veranstaltungen. Eine archivierte Veranstaltungsart ist für neue Veranstaltungen nicht mehr wählbar, bestehende behalten sie. In der Oberfläche heißt sie kurz **Art**, wo das neben einer Veranstaltung eindeutig ist.
_Im Code_: `EventType`
_Avoid_: Art (außerhalb der Oberfläche), Typ, Veranstaltungstyp, Kategorie (früher für Bereich), Anlass

**Kalenderabo**:
Ein geheimer Link eines Nutzers, über den ein Kalenderprogramm, z. B. Google Kalender, die Veranstaltungen lesend abruft. Ist kein Zugang: Er meldet niemanden an und liefert nur etwas, solange der Nutzer Veranstaltungen sehen darf. Ein Nutzer hat höchstens ein gültiges Kalenderabo, ein neues macht das alte ungültig.
_Im Code_: `CalendarSubscription`
_Avoid_: persönlicher Link (der ist für Verfügbarkeiten), iCal-Link, Feed, Kalender-Sync (Nehemia ist die einzige Quelle)

**Ablauf**:
Die Abfolge der Programmpunkte einer Veranstaltung, z. B. Predigt oder Lobpreis mit den Liedern.
_Im Code_: `Event.sequence`

**Diensteinteilung**:
Die Einteilung einer Person in einer Rolle zu einer Veranstaltung. Ist reine Planung: Einladung und Zusage laufen außerhalb von Nehemia.
_Im Code_: `EventAssignment`
_Avoid_: Assignment, Dienstplan (die Gesamtheit aller Diensteinteilungen)

**Team**:
Die Mitarbeiter eines Bereichs, die bei einer Veranstaltung eingeteilt sind, z. B. das Musikteam am 3. Advent. Ergibt sich aus den Diensteinteilungen, ist nichts Eigenes.
_Im Code_: kein eigener Typ
_Avoid_: Besetzung, Bereich (der Bereich ist der Dienst, nicht die Eingeteilten)

**Verfügbarkeitsabfrage**:
Die Frage an die nicht pausierten Mitarbeiter eines Bereichs, an welchen Veranstaltungen aus einer festgelegten Liste sie können, mit einer Frist. Läuft, bis der Planer sie abschließt, meist nach der Frist, wenn er die Diensteinteilung vorgenommen hat. Ein Bereich kann auch ohne Verfügbarkeitsabfrage geplant werden.
_Im Code_: `AvailabilityRequest`
_Avoid_: Umfrage, Planungszeitraum (es gibt keinen Zeitraum, nur die Liste der Veranstaltungen)

**Verfügbarkeit**:
Die Antwort einer Person zu einer Veranstaltung: ja, wenn nötig oder nein, mit optionalem Kommentar. Heißt auch in der Oberfläche überall „wenn nötig“. Solange keine Verfügbarkeit vorliegt, ist die Person für diese Veranstaltung offen.
_Im Code_: `Availability`, Antwort `AvailabilityAnswer` (`YES`, `IF_NEEDED`, `NO`)
_Avoid_: Zusage, Abwesenheit

### Benachrichtigungen

**Benachrichtigung**:
Eine Nachricht von Nehemia an eine Person zu einer Verfügbarkeitsabfrage, beim Start oder als Erinnerung. Kommt als Push in der App oder als E-Mail. Erinnerungen kommen automatisch um 20 Uhr (Europe/Berlin) am 7. und am 1. Tag vor der Frist, an offene Personen laufender Abfragen, je Person und Zeitpunkt höchstens einmal. Ein verpasster Zeitpunkt wird bis zur Frist nachgeholt, ein Zeitpunkt vor Anlage der Abfrage entfällt.
_Im Code_: `Notification`
_Avoid_: Mitteilung

**Kanal**:
Der Weg einer Benachrichtigung zu einer Person: Push, wenn die Person mindestens ein gebundenes Gerät mit Push-Erlaubnis und Push-Token hat, sonst E-Mail, wenn die Person eine E-Mail-Adresse und einen gültigen persönlichen Link hat, sonst manuell (der Planer gibt den Link selbst weiter, z. B. per Messenger). Eine E-Mail-Adresse ist keine Pflicht. Auch der persönliche Link lässt sich per E-Mail an eine Person schicken.
_Im Code_: `NotificationChannel` (`PUSH`, `EMAIL`, `MANUAL`)

**Versandprotokoll**:
Die Liste aller Versuche, eine Benachrichtigung oder einen persönlichen Link zu verschicken, mit Person, Abfrage, Art, Zeitpunkt, Kanal und Ergebnis. Versandfehler stehen dort und blockieren nichts.
_Im Code_: Tabelle `notifications`

### Lieder und Medien

**Lied**:
Ein Lied mit Titel, Autor, CCLI-Nummer und Originaltonart. Hat Liedanhänge.
_Im Code_: `Song`

**Liedanhang**:
Eine Datei zu einem Lied: Noten als PDF, MusicXML oder MEI, Akkorde als ChordPro oder der Liedtext.
_Im Code_: `SongAsset`
_Avoid_: Asset

**Notenerkennung**:
Wandelt Noten aus einem PDF in maschinenlesbare Noten um (Optical Music Recognition). Läuft als Auftrag, der wartet, läuft, abgeschlossen oder fehlgeschlagen ist.
_Im Code_: `OmrJob`
_Avoid_: OMR

**Mediendatei**:
Eine hochgeladene Datei im Objektspeicher mit Ordner und Schlagworten.
_Im Code_: `MediaAsset`
_Avoid_: Asset

## Relationships

- Ein **Nutzer** gehört zu genau einer **Person**, eine **Person** hat höchstens einen **Nutzer**.
- Ein **Nutzer** hat beliebig viele **Zugänge** und **Berechtigungen**. Ein neuer persönlicher Link für dieselbe Person ist ein neuer Zugang, kein neuer Nutzer.
- Ein **Nutzer** entsteht, wenn für seine Person der erste persönliche Link erzeugt, die erste Berechtigung vergeben oder ein Kontozugang angelegt wird.
- Status des **Nutzers** (Zugang) und Pause der **Person** (Mitarbeit) sind unabhängig: Sperren oder Archivieren ändert nichts an Rollen und Pause, Pausieren nichts am Zugang. Ein gesperrter oder archivierter Mitarbeiter wird weiter abgefragt, ist aber nur von Hand erreichbar.
- Ein **persönlicher Link** kann beliebig viele **Geräte binden**. Ein neuer Link macht den alten ungültig, die gebundenen Geräte bleiben, außer der Planer meldet sie dabei mit ab.
- Einen **Kontozugang** hat nur, wer mindestens eine **Berechtigung** hat. Persönlicher Link und gebundenes Gerät geben nie Berechtigungen, auch wenn der Nutzer welche hat.
- **Rollen** beschreiben Aufgaben bei Veranstaltungen, **Berechtigungen** was ein Nutzer in Nehemia darf. Das eine folgt nicht aus dem anderen.
- Eine **Berechtigung** bezieht sich je nach Art auf genau einen **Bereich** oder auf keinen.
- Eine **Person** hat beliebig viele **Rollen**, jede **Rolle** gehört zu genau einem **Bereich**. Mit mindestens einer Rolle in einem Bereich ist die Person dessen **Mitarbeiter**.
- Eine **Veranstaltung** hat genau eine **Veranstaltungsart**, eine **Veranstaltungsart** beliebig viele **Veranstaltungen**. Löschen lässt sich eine Veranstaltungsart nur, solange keine Veranstaltung sie hat.
- Ein **Kalenderabo** gehört zu genau einem **Nutzer** und enthält alle **Veranstaltungen**, ohne **Diensteinteilungen**.
- Eine **Diensteinteilung** verbindet eine **Person**, eine **Rolle** und eine **Veranstaltung**. Eine Person kann bei einer Veranstaltung mehrere Diensteinteilungen haben, z. B. Leitung und Gesang.
- Eine **Diensteinteilung** ist auch gegen eine Verfügbarkeit „nein“ oder ohne passende Rolle möglich, Nehemia warnt dann.
- Die Diensteinteilungen eines **Bereichs** bei einer **Veranstaltung** bilden ihr **Team**.
- Ein **Bereich** hat beliebig viele **Pflichtrollen**, jede aus seinen eigenen Rollen. Ist eine Pflichtrolle bei einer Veranstaltung nicht besetzt, warnt Nehemia.
- Eine **Verfügbarkeitsabfrage** gehört zu genau einem **Bereich** und enthält beliebig viele **Veranstaltungen**. Eine Veranstaltung kann in mehreren Verfügbarkeitsabfragen stehen, die Verfügbarkeiten dazu bleiben dieselben.
- Eine **Verfügbarkeit** gilt für eine **Person** und eine **Veranstaltung**, nicht für eine Rolle. Zusätzlich kann eine Person pro **Verfügbarkeitsabfrage** einen allgemeinen Kommentar abgeben.
- Eine **Person** ist für eine **Verfügbarkeitsabfrage** offen, solange ihr zu mindestens einer Veranstaltung der Abfrage eine Verfügbarkeit fehlt. Erinnerungen gehen nur an Personen, die offen sind.
- Die **Frist** steuert nur die Erinnerungen. Eine Verfügbarkeit lässt sich angeben und ändern, solange mindestens eine nicht abgeschlossene **Verfügbarkeitsabfrage** ihre Veranstaltung enthält. Spätere Absagen laufen außerhalb von Nehemia.
- Ein **Lied** hat beliebig viele **Liedanhänge**, aus einem PDF-Liedanhang kann eine **Notenerkennung** einen weiteren Liedanhang erzeugen.
