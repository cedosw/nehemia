# Der Raspberry Pi im Gemeindehaus holt die Heizplanung bei Nehemia ab

Nehemia soll die Thermostate im Gemeindehaus nach den Veranstaltungen steuern. Die Funkbefehle sendet OpenCCU auf einem
Raspberry Pi vor Ort. Der Nehemia-Server greift darauf nicht von außen zu. Stattdessen läuft ein eigenes Programm als
Zusatzsoftware auf dem OpenCCU-Image, holt die Planung über HTTPS bei Nehemia ab und setzt die Temperaturen vor Ort. So
braucht niemand Zugang ins Gemeindehaus, und bei einem Ausfall von Internet oder Server heizt es nach der zuletzt
geholten Planung weiter.

**Anmeldung.** Der Raspberry Pi zeigt auf seiner Statusseite einen Code, der nach wenigen Minuten abläuft. Ein Admin gibt
ihn in Nehemia ein, danach bekommt der Raspberry Pi einen eigenen Schlüssel ohne Ablaufdatum. Nehemia speichert davon nur
einen Hash. Der Schlüssel erlaubt nur, die Heizplanung abzuholen und den Zustand der Thermostate zu melden. Jeder Admin
kann den Raspberry Pi trennen und neu verbinden.

**Abholen.** Jede Minute, für die nächsten 14 Tage, bei Fehlern in Abständen bis zu 5 Minuten. Übertragen werden nur
Heizzeiten je Thermostat mit Temperatur, keine Angaben zu Veranstaltungen. Die Vorheizzeit rechnet Nehemia ein. Der
Raspberry Pi speichert die Planung auf der SD-Karte und nimmt nur Temperaturen von 5 bis 25 °C an. Endet die gespeicherte
Planung, gilt die Absenktemperatur.

**Senden.** Gefunkt wird nur, wenn die Solltemperatur von der Planung abweicht, immer ein Befehl nach dem anderen. Ein Befehl
gilt als angekommen, wenn die zurückgelesene Solltemperatur stimmt. Sonst folgen 4 Versuche im Abstand von etwa 30
Sekunden, dann einer nach 5, einer nach 15 und danach alle 30 Minuten einer. Eine neue Planung ersetzt den offenen
Befehl. Die Thermostate sind für die Bedienung von Hand gesperrt, spätere Abweichungen korrigiert der Raspberry Pi deshalb.
Solange ein Thermostat ein offenes Fenster meldet, sendet er nicht. Kennt OpenCCU nach einem Neustart noch keine Werte,
sendet er fällige Befehle trotzdem.

**Rückmeldung.** Der Zustand der Thermostate geht bei jedem Abholen mit. Nehemia speichert nur den letzten Stand, zeigt
Probleme an und benachrichtigt einzeln ausgewählte Personen, ohne Auswahl die Admins. Meldet sich der Raspberry Pi 30
Minuten nicht, ist auch das eine Benachrichtigung.

**Aktualisierung.** Ein Admin installiert neue Versionen des Programms von Hand über die Weboberfläche von OpenCCU.
Nehemia zeigt an, wenn eine neuere Version vorliegt.

**Wartung.** Zum Start gibt es keinen Fernzugang. Bei Bedarf dient dafür das VPN (WireGuard) der FRITZ!Box im
Gemeindehaus, nie eine Portfreigabe zum Raspberry Pi.

## Considered Options

- **Der Server steuert OpenCCU über Tailscale:** im Test technisch möglich. Verworfen, weil der Server dann Zugang ins
  Gemeindehaus und Zugangsdaten für OpenCCU bräuchte und ein Ausfall von Internet oder Server das Heizen verhindern würde.
- **OpenCCU als Docker-Container, das Programm als zweiter Container:** verworfen, weil im Vergleichstest über Docker nur
  9 von 40 Temperaturen beim ersten Versuch ankamen, mit dem Image 39 von 40 (#149).
- **Technisches Konto in Keycloak für den Raspberry Pi:** verworfen, weil jemand das Geheimnis von Hand übertragen müsste
  und die Verwaltung außerhalb von Nehemia läge.
- **Automatische Aktualisierung:** verworfen, weil eine fehlerhafte Version die Heizung unbemerkt lahmlegen könnte und ein
  übernommener Server ohne Signaturprüfung eigenen Code ins Gemeindehaus brächte.
- **Tailscale nur für die Wartung:** verworfen, weil es ein weiteres Konto und einen für Gemeinden ungeklärten Tarif
  bedeutet, während die FRITZ!Box dasselbe ohne weiteren Anbieter leistet.

## Consequences

- Kurzfristige Änderungen wirken erst nach dem nächsten Abholen. Wird während eines Internetausfalls eine Veranstaltung
  abgesagt, wird trotzdem geheizt.
- Fällt der Raspberry Pi aus, kommen keine Befehle mehr an. Ob das Wochenprogramm der Thermostate dann absenkt, klärt #151.
- Nehemia muss immer auch mit der vorigen Version des Programms funktionieren.
- Der Schlüssel liegt voraussichtlich auch in den Backups von OpenCCU, sie müssen geschützt sein. Bei Verlust trennt ein
  Admin den Raspberry Pi und verbindet ihn neu.
- Vor Ort lässt sich die Temperatur nicht am Thermostat ändern, nur über Nehemia. Die Sperre wird beim Einrichten jedes
  Thermostats gesetzt.
- Die Statusseite ist im Netz des Gemeindehauses ohne Anmeldung sichtbar. Sie zeigt nie den Schlüssel, Geräteadressen oder
  Raumnamen.
- Nach einem Neustart kennt OpenCCU die Werte eines Thermostats erst, wenn er sich meldet. Im Test dauerte das 5 bis 36
  Minuten. Fehlende Werte gelten deshalb erst nach 60 Minuten als Problem.
- Ob OpenCCU Befehle annimmt, bevor sich der Thermostat gemeldet hat, ist noch zu testen.
- Der Standort des Raspberry Pi entscheidet über den Funk: Im Test verschlechterte etwa 1 m den Empfang um 12 bis 15 dB.
  Der Platz im Gemeindehaus wird vor der Montage ausgemessen.
- Das VPN der FRITZ!Box öffnet in der Regel das ganze Netz und wird deshalb nur für ein bis zwei Personen eingerichtet.
