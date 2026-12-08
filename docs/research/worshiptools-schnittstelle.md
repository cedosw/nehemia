# Recherche: Worshiptools-Schnittstelle

Ticket: [#7](https://github.com/cedosw/nehemia/issues/7). Stand der Quellen: 08.12.2026.

## Frage

Bietet Worshiptools (Planning) eine nutzbare API, einen Import (z. B. CSV, iCal) oder einen anderen Weg,
Diensteinteilungen automatisiert einzutragen? Was ist offiziell, was nur inoffiziell, und mit welchen Risiken?

## Kurzantwort

Es gibt **keinen offiziellen Weg**, Diensteinteilungen von außen in Worshiptools Planning einzutragen: keine
öffentliche API, keinen Import von Diensteinteilungen (CSV, iCal o. Ä.), keine Webhooks oder Zapier-Anbindung.
Einziger automatisierbarer Weg wäre Browser-Automatisierung bzw. Nachbau der internen Web-App-Aufrufe. Das ist
technisch möglich, aber instabil (jederzeit ohne Ankündigung änderbar) und durch die AGB nicht gedeckt.

## Befunde

### 1. Keine öffentliche API

- Die Dokumentationsübersicht listet für Planning Artikel zu Liedern, Diensten, Personen und Integrationen, aber
  keinen Artikel zu einer API oder Entwicklerschnittstelle.
  Quelle: [Worshiptools Docs](https://www.worshiptools.com/en-us/docs)
- `https://www.worshiptools.com/api` und `https://www.worshiptools.com/developers` liefern 404, `api.worshiptools.com`
  ist nicht erreichbar (eigene Prüfung per curl, 08.12.2026).
- Im offiziellen Support-Forum fordern Nutzer seit April 2023 eine API bzw. Open Source (Thread „API / OpenSouce“,
  Beitrag vom 05.04.2023 mit 48 Zustimmungen, weitere Forderung im Juni 2026 nach einer API für Lieder). Eine Antwort
  von Worshiptools ist dort nicht zu sehen.
  Quelle: [Forum-Thread „API / OpenSouce“](https://www.worshiptools.com/help/thread/6322455870177280)
- In der Liste der Feature-Requests gibt es keinen Eintrag zu API, CSV-Import von Diensten, Webhooks oder Zapier.
  Quelle: [Feature Requests](https://www.worshiptools.com/help/requests)
- Sekundärquelle (nur zur Bestätigung): ein Testbericht führt „API: No“.
  Quelle: [theleadpastor.com](https://theleadpastor.com/tools/worshiptools-review)

### 2. Importe: nur Personen (Community), Lieder und Dienstelemente

- **Community** kann Personen aus CSV oder Excel importieren (Spalten werden Feldern zugeordnet). Das betrifft
  Mitgliederdaten, nicht Diensteinteilungen.
  Quelle: [Importing From CSV or Excel](https://worshiptools.com/en-us/docs/143-cm-importing)
- Nutzer aus Planning werden automatisch nach Community synchronisiert; die umgekehrte Richtung ist nicht beschrieben.
  Quelle: [Custom Fields](https://www.worshiptools.com/fr-fr/docs/144-custom-fields)
- In **Planning** werden Nutzer einzeln über „Add Person“ angelegt; ein Massenimport ist nicht dokumentiert.
  Quelle: [Adding Users to Your Account](https://www.worshiptools.com/en-us/docs/84-managing-users)
- „Import Service Items“ kopiert ausgewählte Ablaufelemente aus einem anderen Dienst in Planning, nicht aus einer
  Datei und ohne Personen.
  Quelle: [Import Service Items](https://www.worshiptools.com/en-us/docs/101-import-items)
- Weitere Importe betreffen nur Lieder (ChordPro, SongSelect, Loop Community, PraiseCharts).
  Quelle: [Worshiptools Docs](https://www.worshiptools.com/en-us/docs)

### 3. Kalender: nur Export (Abo), kein Import

- Jeder Nutzer kann seine Dienste als Kalender abonnieren (Google, iCal, Outlook). Es erscheinen nur Dienste, deren
  Rolle er angenommen hat. Ein Import von Kalenderdaten nach Worshiptools ist nicht beschrieben.
  Quelle: [Calendar Integrations](https://www.worshiptools.com/en-us/docs/79-pl-calendars)

### 4. Diensteinteilung und Einladungen nur manuell in der Oberfläche

- Personen werden pro Dienst im Reiter „People“ per „+ Add Person“ je Rolle eingeteilt. Erst „Send Invites“ schickt
  die Einladungen (E-Mail mit Zusage/Absage), einzelne Personen lassen sich mit „Send now“ einladen. Rollen und
  Personen müssen vorher angelegt sein.
  Quelle: [Scheduling People to Services](https://www.worshiptools.com/en-us/docs/88-scheduling-services)
- Die Scheduling Matrix zeigt bis zu vier Dienste nebeneinander; eingeteilt wird weiterhin einzeln per „Add Person“.
  Einladungen über alle Dienste auf einmal sind ausdrücklich nicht möglich.
  Quelle: [Scheduling Matrix](https://www.worshiptools.com/en-us/docs/87-scheduling-matrix)
- Automatisiert sind nur Erinnerungen (bis zu fünf pro Diensttyp, nur Pro/Pro Plus), nicht die Einteilung selbst.
  Quelle: [Service Types and Reminders](https://www.worshiptools.com/en-us/docs/126-pl-reminders)

### 5. Inoffiziell: Browser-Automatisierung oder interne Aufrufe

- Technisch denkbar: Playwright o. Ä. klickt die Einteilung in der Planning-Web-App nach, oder die internen
  HTTP-Aufrufe der Web-App werden nachgebaut (die Anmeldung läuft über ein Cookie `weAuthToken`, sichtbar im
  Seitenquelltext von worshiptools.com).
- **AGB-Risiken** ([Terms of Service](https://www.worshiptools.com/terms), „Last Modified: October 2, 2026“):
  - „You must not reverse engineer or decompile the Software, nor attempt to do so, nor assist anyone else to do so.“
    Das Nachbauen interner Aufrufe kommt dem nahe.
  - Die Weitergabe des Passworts an Dritte ist untersagt, und der Kontoinhaber haftet für jede Aktivität über sein
    Konto. Ein Bot müsste mit den Zugangsdaten eines echten Nutzers laufen.
  - Worshiptools darf die Nutzung sperren, wenn sie gegen die AGB verstößt oder „disrupt others’ use of the
    Services“, und darf die Dienste jederzeit ohne Ankündigung ändern.
  - Ein ausdrückliches Verbot von Automatisierung oder Scraping enthalten die AGB nicht.
- **Stabilitätsrisiko**: Oberfläche und interne Aufrufe sind nicht dokumentiert und können sich jederzeit ändern
  („We may stop, suspend, or modify the Services at any time without prior notice to you“, ebd.). Jede Änderung
  bricht die Automatisierung, womöglich unbemerkt bis zum nächsten Sonntag.

## Einordnung für Nehemia

- Offiziell bleibt nur: Nehemia erzeugt die Diensteinteilung, der Musikverantwortliche überträgt sie von Hand nach
  Worshiptools. Erleichtern ließe sich das durch eine Ansicht pro Sonntag in derselben Reihenfolge wie die
  Rollengruppen in Planning.
- Alternativ übernimmt Nehemia Einteilung und Einladungen selbst, und Worshiptools wird nur noch für Lieder und
  Ablauf genutzt.
- Browser-Automatisierung ist möglich, aber ein Wartungsposten ohne Zusicherung und in einer AGB-Grauzone; allenfalls
  als optionales Hilfswerkzeug, nicht als tragende Schnittstelle.
- Vor einer Entscheidung lohnt eine direkte Anfrage beim Support
  ([Contact Support](https://www.worshiptools.com/help/contact)), ob eine API oder ein Import geplant ist.

## Offene Punkte

- Ob es eine nicht öffentliche Partner-API gibt, ließ sich aus öffentlichen Quellen nicht klären (nur über den
  Support).
- Die internen Aufrufe der Planning-Web-App wurden nicht untersucht (erfordert Anmeldung).
