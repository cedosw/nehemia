# Die Thermostate senken selbst ab, Heizen immer mit Endzeit

Nehemia heizt die Räume für Veranstaltungen vor und senkt sie danach wieder ab. Der Raspberry Pi im Gemeindehaus führt den
Heizplan aus (ADR 0008). Fällt er während einer Veranstaltung aus, darf nicht tagelang weitergeheizt werden. Deshalb
bekommt jeder Thermostat die Endzeit gleich mit und senkt ohne weiteren Befehl ab.

**Heizplan.** Heiztemperatur und Vorheizzeit sind fest je Raum, sonst gilt die Absenktemperatur. Geheizt wird vom Beginn
der Vorheizzeit bis zum Ende der Veranstaltung. Überschneiden sich Veranstaltungen im selben Raum oder ist die Pause
kürzer als die Vorheizzeit, wird durchgeheizt. Einen eigenen Frostschutz gibt es nicht, solange die Absenktemperatur
dauerhaft gilt.

**Grundzustand.** Jeder Thermostat läuft in der Automatik. Sein Wochenprogramm hat 13 Abschnitte am Tag, alle mit
Absenktemperatur, also etwa alle zwei Stunden einen Schaltpunkt. Der Raspberry Pi schreibt es beim Einrichten und wenn
sich die Absenktemperatur ändert.

**Heizen.** Zum Beginn der Vorheizzeit setzt der Raspberry Pi den Partymodus mit Heiztemperatur und Endzeit. Schaltpunkte
wirken währenddessen nicht. Liegt einer im Partymodus, senkt der Thermostat zur Endzeit ab, sonst am nächsten Schaltpunkt.
Der Raspberry Pi prüft das nach der Endzeit und setzt sonst selbst die Absenktemperatur.

**Änderungen.** Es gilt immer sofort die neue Planung, auch wenn schon geheizt wird. Verlängern ist ein neuer Partymodus
mit späterer Endzeit. Vorzeitig beenden braucht zwei Befehle: Automatik einschalten, dann die Absenktemperatur setzen.
Wird für eine Veranstaltung gerade geheizt, weist Nehemia beim Löschen oder Absagen darauf hin.

**Schnelle Anpassung.** Weil die Thermostate für die Bedienung von Hand gesperrt sind, gibt es auf der Seite „Heizung“ der
Web-App für jeden gerade geheizten Raum „kälter“ und „wärmer“: 1 Grad je Klick, höchstens 3 Grad Abweichung, nie über
25 °C, bis zum Ende der Heizzeit. Das darf, wer Veranstaltungen anlegen darf. Nehemia zeigt, wer angepasst hat. Heizen
ohne Veranstaltung gibt es nicht.

## Considered Options

- **Nur die Solltemperatur setzen, im Handbetrieb:** verworfen, weil bei einem Ausfall weitergeheizt würde, bis jemand
  eingreift.
- **Nur die Solltemperatur setzen, in der Automatik:** verworfen, weil der nächste Schaltpunkt mitten in der Veranstaltung
  absenken würde.
- **Partymodus mit durchgehendem Wochenprogramm ohne Schaltpunkte am Tag:** verworfen, weil die Solltemperatur im Test nach
  der Endzeit stehen blieb (#150).
- **Den Heizplan als Wochenprogramm auf die Thermostate schreiben:** verworfen, weil sich Veranstaltungen von Woche zu Woche
  unterscheiden und jede Änderung das Programm neu über Funk schreiben müsste.

## Consequences

- Fällt der Raspberry Pi während einer Veranstaltung aus, bleibt es bis zur Endzeit warm und höchstens etwa zwei Stunden
  länger. Fällt er vor dem Vorheizen aus, bleibt der Raum kalt.
- Die Endzeit lässt sich nicht aus dem Thermostat zurücklesen. Der Raspberry Pi merkt sie sich und sendet auch dann neu,
  wenn sich nur die Endzeit ändert.
- Bestätigt ist das Heizen erst, wenn Modus und Solltemperatur stimmen. Im Test wechselte ein Thermostat einmal in den
  Partymodus, ohne die Temperatur zu übernehmen.
- Endzeiten liegen bei Homematic IP im Raster von 5 Minuten und werden aufgerundet.
- Getestet ist der Ablauf mit HmIP-eTRV-B-2, auch mit Bediensperre und ausgeschaltetem Raspberry Pi (#151). Für klassische
  Homematic-Thermostate stammt er bisher nur aus der Recherche (#144) und muss vor dem Einsatz am Gerät geprüft werden.
