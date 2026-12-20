# Nehemia

Gemeindeverwaltung der FeG Saarbrücken: Personen und Nutzerkonten, Veranstaltungen mit Diensteinteilung, Lieder und Mediendateien.

> Entwurf, aus dem bestehenden Code abgeleitet. Begriffe werden mit `/grill-with-docs` bzw. `/domain-modeling` geschärft.

## Language

**Person**:
Ein Mensch, den die Gemeinde führt, mit Namen, Anrede, Geburtsdatum, Kontaktdaten und genau einer Adresse. Ob die Person Mitglied ist, ist ein eigenes Merkmal. Eine Person ist aktiv oder archiviert.
_Avoid_: Kontakt, Mitglied (nur für Personen mit Mitgliedschaft)

**Mitglied**:
Eine Person, die Mitglied der Gemeinde ist.

**Nutzer**:
Eine Person, die selbst auf Nehemia zugreift, ob per App, Browser oder persönlichem Link. Ein Nutzer ist eingeladen (noch kein Zugang benutzt), aktiv oder gesperrt (alle Zugänge wirkungslos) und hat Zugänge und Berechtigungen.
_Avoid_: Benutzer, Account, Konto, Person (die Person existiert auch ohne Nutzer)

**Zugang**:
Ein Weg, auf dem sich ein Nutzer anmeldet: ein persönlicher Link, ein gebundenes Gerät oder ein Kontozugang. Einzeln widerrufbar.

**Persönlicher Link**:
Ein Zugang, der nur erlaubt, die eigenen Verfügbarkeiten zu sehen und anzugeben, im Browser oder zum Binden eines Geräts. Gilt, bis der Planer ihn widerruft; ein Nutzer hat höchstens einen gültigen persönlichen Link.
_Avoid_: Magic Link, Einladungslink

**Gebundenes Gerät**:
Ein Zugang für die App auf einem Gerät, entstanden durch Öffnen des persönlichen Links in der App. Erlaubt dasselbe wie der persönliche Link und gilt bis zum Widerruf, auch wenn der Link ersetzt wird. Widerrufen kann es der Planer oder der Nutzer selbst, indem er sich in der App abmeldet.
_Avoid_: Token, Gerätetoken

**Kontozugang**:
Ein Zugang mit E-Mail und Passwort, optional mit zweitem Faktor oder Passkey. Nur über ihn wirken Berechtigungen. Ein Nutzer hat höchstens einen Kontozugang.
_Avoid_: Konto, Account, Login

**Berechtigung**:
Was ein Nutzer in Nehemia tun darf, über das Angeben eigener Verfügbarkeiten hinaus, z. B. einen Bereich planen.
_Avoid_: Rolle (die Rolle ist eine Aufgabe bei einer Veranstaltung)

**Planer**:
Ein Nutzer mit der Berechtigung, einen Bereich zu planen: Verfügbarkeitsabfragen stellen und Diensteinteilungen vornehmen.

**Rolle**:
Eine Aufgabe bei einer Veranstaltung, z. B. Leitung, Piano, Gesang oder Schlagzeug. Gehört zu genau einem Bereich. Eine Person hat die Rollen, die sie übernehmen kann, auch ohne Nutzer zu sein.
_Avoid_: Berechtigung, Recht (was ein Nutzer in Nehemia darf, ist eine Berechtigung)

**Bereich**:
Ein Arbeitsbereich der Gemeinde, der Rollen zusammenfasst, z. B. Musik oder Technik.
_Avoid_: Kategorie (im Code `category`)

**Pflichtrolle**:
Eine Rolle eines Bereichs, die bei jeder Veranstaltung seiner Verfügbarkeitsabfragen besetzt sein soll, z. B. Leitung bei Musik. Fehlt sie, warnt Nehemia.
_Avoid_: Soll-Besetzung, Mindestbesetzung

**Musiker**:
Eine Person mit mindestens einer Rolle im Bereich Musik.

**Veranstaltung**:
Ein Termin der Gemeinde mit Art (z. B. Gottesdienst, Konzert), Beginn, Ende, Ort und Beschreibung. Kann einen Ablauf haben. Wird unabhängig von Verfügbarkeitsabfragen gepflegt.
_Avoid_: Termin, Zusatztermin, Event (im Code `Event`)

**Ablauf**:
Die Abfolge der Programmpunkte einer Veranstaltung, z. B. Predigt oder Lobpreis mit den Liedern.

**Diensteinteilung**:
Die Einteilung einer Person in einer Rolle zu einer Veranstaltung. Ist reine Planung: Einladung und Zusage laufen außerhalb von Nehemia.
_Avoid_: Assignment (im Code `EventAssignment`), Dienstplan (die Gesamtheit aller Diensteinteilungen)

**Verfügbarkeitsabfrage**:
Die Frage an die Personen eines Bereichs, an welchen Veranstaltungen aus einer festgelegten Liste sie können, mit einer Frist. Läuft, bis der Planer sie abschließt, meist nach der Frist, wenn er die Diensteinteilung vorgenommen hat.
_Avoid_: Umfrage, Planungszeitraum (es gibt keinen Zeitraum, nur die Liste der Veranstaltungen)

**Verfügbarkeit**:
Die Antwort einer Person zu einer Veranstaltung: ja, wenn nötig oder nein, mit optionalem Kommentar. Heißt auch in der Oberfläche überall „wenn nötig“. Solange keine Verfügbarkeit vorliegt, ist die Person für diese Veranstaltung offen.

**Benachrichtigung**:
Eine Nachricht von Nehemia an eine Person zu einer Verfügbarkeitsabfrage, beim Start oder als Erinnerung. Kommt als Push in der App oder als E-Mail.
_Avoid_: Notification, Mitteilung

**Kanal**:
Der Weg einer Benachrichtigung zu einer Person: E-Mail, wenn die Person eine E-Mail-Adresse und einen gültigen persönlichen Link hat, sonst manuell (der Planer meldet sich selbst). Auch der persönliche Link lässt sich per E-Mail an eine Person schicken.

**Versandprotokoll**:
Die Liste aller Versuche, eine Benachrichtigung oder einen persönlichen Link zu verschicken, mit Person, Abfrage, Art, Zeitpunkt, Kanal und Ergebnis. Versandfehler stehen dort und blockieren nichts.

**Lied**:
Ein Lied mit Titel, Autor, CCLI-Nummer und Originaltonart. Hat Liedanhänge.
_Avoid_: Song (im Code `Song`)

**Liedanhang**:
Eine Datei zu einem Lied: Noten als PDF, MusicXML oder MEI, Akkorde als ChordPro oder der Liedtext.
_Avoid_: Asset (im Code `SongAsset`)

**Notenerkennung**:
Wandelt Noten aus einem PDF in maschinenlesbare Noten um (Optical Music Recognition). Läuft als Auftrag, der wartet, läuft, abgeschlossen oder fehlgeschlagen ist.
_Avoid_: OMR (im Code `OmrJob`)

**Mediendatei**:
Eine hochgeladene Datei im Objektspeicher (MinIO) mit Ordner und Schlagworten.
_Avoid_: Asset (im Code `MediaAsset`)

## Relationships

- Ein **Nutzer** gehört zu genau einer **Person**, eine **Person** hat höchstens einen **Nutzer**.
- Ein **Nutzer** hat beliebig viele **Zugänge** und **Berechtigungen**. Ein neuer persönlicher Link für dieselbe Person ist ein neuer Zugang, kein neuer Nutzer.
- Ein **Nutzer** entsteht, wenn für seine Person der erste persönliche Link erzeugt oder ein Kontozugang angelegt wird.
- Ein **persönlicher Link** kann beliebig viele **Geräte binden**. Ein neuer Link macht den alten ungültig, die gebundenen Geräte bleiben, außer der Planer meldet sie dabei mit ab.
- Einen **Kontozugang** hat nur, wer mindestens eine **Berechtigung** hat. Persönlicher Link und gebundenes Gerät geben nie Berechtigungen, auch wenn der Nutzer welche hat.
- **Rollen** beschreiben Aufgaben bei Veranstaltungen, **Berechtigungen** was ein Nutzer in Nehemia darf. Das eine folgt nicht aus dem anderen.
- Eine **Person** hat beliebig viele **Rollen**, jede **Rolle** gehört zu genau einem **Bereich**.
- Eine **Diensteinteilung** verbindet eine **Person**, eine **Rolle** und eine **Veranstaltung**. Eine Person kann bei einer Veranstaltung mehrere Diensteinteilungen haben, z. B. Leitung und Gesang.
- Eine **Diensteinteilung** ist auch gegen eine Verfügbarkeit „nein“ oder ohne passende Rolle möglich, Nehemia warnt dann.
- Ein **Bereich** hat beliebig viele **Pflichtrollen**, jede aus seinen eigenen Rollen. Ist eine Pflichtrolle bei einer Veranstaltung nicht besetzt, warnt Nehemia.
- Eine **Verfügbarkeitsabfrage** gehört zu genau einem **Bereich** und enthält beliebig viele **Veranstaltungen**. Eine Veranstaltung kann in mehreren Verfügbarkeitsabfragen stehen, die Verfügbarkeiten dazu bleiben dieselben.
- Eine **Verfügbarkeit** gilt für eine **Person** und eine **Veranstaltung**, nicht für eine Rolle. Zusätzlich kann eine Person pro **Verfügbarkeitsabfrage** einen allgemeinen Kommentar abgeben.
- Eine **Person** ist für eine **Verfügbarkeitsabfrage** offen, solange ihr zu mindestens einer Veranstaltung der Abfrage eine Verfügbarkeit fehlt. Erinnerungen gehen nur an Personen, die offen sind.
- Die **Frist** steuert nur die Erinnerungen. Eine Verfügbarkeit lässt sich angeben und ändern, solange mindestens eine nicht abgeschlossene **Verfügbarkeitsabfrage** ihre Veranstaltung enthält. Spätere Absagen laufen außerhalb von Nehemia.
- Ein **Lied** hat beliebig viele **Liedanhänge**, aus einem PDF-Liedanhang kann eine **Notenerkennung** einen weiteren Liedanhang erzeugen.
