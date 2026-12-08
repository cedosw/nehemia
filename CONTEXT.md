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
Das Konto, mit dem sich eine Person an Nehemia anmeldet. Gehört zu genau einer Person, die Identität liegt in Keycloak. Ein Nutzer ist eingeladen, aktiv, gesperrt oder archiviert und hat Rollen.
_Avoid_: Benutzer, Account, Person (die Person existiert auch ohne Nutzer)

**Rolle**:
Eine Aufgabe, die ein Nutzer übernehmen kann, z. B. im Lobpreis oder in der Technik, zusammengefasst in Kategorien. Nutzer werden Veranstaltungen in einer Rolle zugeteilt.

**Veranstaltung**:
Ein Termin der Gemeinde mit Art (z. B. Gottesdienst, Konzert), Beginn, Ende, Ort und Beschreibung. Kann einen Ablauf haben.
_Avoid_: Termin, Event (im Code `Event`)

**Ablauf**:
Die Abfolge der Programmpunkte einer Veranstaltung, z. B. Predigt oder Lobpreis mit den Liedern.

**Diensteinteilung**:
Die Zuteilung eines Nutzers in einer Rolle zu einer Veranstaltung. Sie ist unbestätigt, angefragt, zugesagt oder abgelehnt.
_Avoid_: Assignment (im Code `EventAssignment`), Dienstplan (die Gesamtheit aller Diensteinteilungen)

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
- Ein **Nutzer** hat beliebig viele **Rollen**.
- Eine **Diensteinteilung** verbindet einen **Nutzer**, eine **Rolle** und eine **Veranstaltung**.
- Ein **Lied** hat beliebig viele **Liedanhänge**, aus einem PDF-Liedanhang kann eine **Notenerkennung** einen weiteren Liedanhang erzeugen.
