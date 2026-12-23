# Schnittstelle der OpenCCU

Recherche zu [#144](https://github.com/cedosw/nehemia/issues/144), Stand 23.12.2026. Geprüft wurden Dokumentation und
Quellcode, nicht echte Geräte. Aktuelles Release ist [OpenCCU 3.89.14.20261121][release]. Quellcodeverweise zeigen auf
den Stand, den der Hauptzweig der OpenCCU am 23.12.2026 einbindet (OpenCCU-Base `26b0a77`), also etwas neuer als das Release.

## Ergebnis

1. **Eine Solltemperatur mit Endzeit gibt es in beiden Gerätegenerationen** (Party- oder Urlaubsmodus). Das Gerät hält
   sie selbst bis zum Ende. Klassische Geräte wechseln danach laut Handbuch in den Auto-Modus. Für Homematic IP an der
   CCU ist das Ziel nach dem Ende nicht belegt und muss in #150 geprüft werden.
2. **Wochenprogramme lassen sich in beiden Generationen per API schreiben** (Parameter-Set `MASTER`).
3. **Empfehlung Heizen:** In jedem Raum ein Wochenprogramm mit durchgehender Absenktemperatur, einmalig eingerichtet. Zu
   Beginn des Vorheizens setzt Nehemia den Partymodus mit Endzeit. Fallen Nehemia, VPN oder OpenCCU danach aus, senkt das
   Gerät trotzdem ab. Fällt etwas vorher aus, bleibt der Raum kalt. Wochenprogramme nicht je Veranstaltung umschreiben.
4. **Empfehlung Schnittstelle:** JSON-RPC der OpenCCU über HTTPS (Port 443, `/api/homematic.cgi`). Ein Port, Anmeldung
   vorhanden, erreicht beide Generationen und die Heizgruppen, braucht keinen Rückkanal zu Nehemia.
5. **Empfehlung Zustand:** Abfragen statt Ereignisse, Vorschlag alle 5 Minuten und kurz nach jedem Befehl. Häufiger bringt
   wenig, weil die Thermostate selbst nur im Abstand von Minuten melden.
6. **Je Raum eine Heizgruppe**, angesprochen über das virtuelle Gruppengerät. Eine Gruppe enthält nur eine Generation.

## Antworten

### Schnittstellen, Anmeldung, Verschlüsselung

**XML-RPC** ist die Grundschnittstelle, je Geräteart ein Dienst:

| Dienst | Port | Port mit TLS |
| --- | --- | --- |
| Klassisches Homematic (`BidCos-RF`) | 2001 | 42001 |
| Homematic IP (`HmIP-RF`) | 2010 | 42010 |
| Heizgruppen (`VirtualDevices`, Pfad `/groups`) | 9292 | 49292 |

Quellen: [Ports][remoteapi], [Dienste][interfaces]. Lesen und Schreiben geht mit `getValue`, `setValue`, `getParamset` und
`putParamset` ([XML-RPC][xmlrpc], [Zusatz für Homematic IP][hmipaddendum]).

- Anmeldung per HTTP Basic, aber nur, wenn die [Authentifizierung eingeschaltet ist][lighttpd]
  ([Konfiguration][authconf]). Bei der Sicherheitsstufe „LOW“ ist sie [ausgeschaltet][seclevel].
- Die Firewall sperrt XML-RPC zunächst. Die Freigabe „eingeschränkt“ gilt für eine Liste von Adressen, deren Vorgabe das
  Netz von Tailscale (`100.64.0.0/10`) [nicht enthält][firewall].

**JSON-RPC** unter `/api/homematic.cgi` reicht Aufrufe an dieselben Dienste durch ([Methodenliste][methods]):

- `Session.login` (`username`, `password`) liefert die Sitzungs-ID, die als `_session_id_` in jeden Aufruf gehört.
  `Session.renew` verlängert, `Session.logout` beendet.
- Sitzungen laufen nach [300 Sekunden ab, höchstens 10 gleichzeitig][regaconf]. Der Client muss also eine Sitzung
  wiederverwenden und nach Ablauf neu anmelden, nicht je Aufruf eine neue öffnen.
- `Interface.putParamset` und `Interface.getDutyCycle` verlangen die Stufe USER, `Interface.getValue`, `getParamset` und
  `setValue` nur GUEST. Ein eigener CCU-Benutzer ohne Adminrechte reicht damit für den Betrieb. `ReGa.runScript` und
  `CCU.getHeatingGroupList` verlangen ADMIN.
- [`getParamset`][jsongetparamset] liefert alle Werte als Zeichenkette. Beim [Schreiben][jsonputparamset] hat jeder Eintrag
  `name`, `type` (`string`, `int`, `double`, `bool`) und `value`.
- Die Weboberfläche (80, 443) ist nur aus privaten Netzen erreichbar, dazu zählt auch [`100.64.0.0/10`][firewall].

**TLS:** Die OpenCCU erzeugt ein [selbstsigniertes Zertifikat][lighttpd] auf Hostname und lokale IP-Adresse. Der
Kotlin-Client muss es fest hinterlegen, oder man installiert ein [eigenes Zertifikat][webui]. Über die VPN-Adresse kann
die Prüfung des Hostnamens scheitern.

**ReGa-Skript** (8181, TLS 48181) führt beliebige Skripte in der Zentrale aus. Für Nehemia unnötig und zu mächtig.

**Zusatzsoftware:** [XML-API][xmlapi] überträgt ihr Token in der URL, letzte Änderung im Repository März 2024.
[CCU-Jack][ccujack] bietet REST und MQTT und wird [gepflegt][addons]. Beides wären weitere Komponenten, die mit
aktualisiert werden müssen. Eine eingebaute REST- oder MQTT-Schnittstelle wurde in Wiki und Quellcode nicht gefunden.

### Werte lesen und schreiben

| Wert | Klassisch: `HM-CC-RT-DN`, Kanal 4 | Homematic IP: z. B. `HmIP-eTRV-2`, Kanal 1 |
| --- | --- | --- |
| Isttemperatur | `ACTUAL_TEMPERATURE` (FLOAT) | `ACTUAL_TEMPERATURE` (FLOAT) |
| Solltemperatur | `SET_TEMPERATURE` (FLOAT, 4,5 bis 30,5) | `SET_POINT_TEMPERATURE` (FLOAT, 4,5 bis 30,5) |
| Ventilstellung | `VALVE_STATE` (INTEGER, 0 bis 99 %) | `LEVEL` (FLOAT, 0,0 bis 1,01). `VALVE_STATE` ist hier der Zustand der Ventilanpassung |
| Modus lesen | `CONTROL_MODE` (0 Auto, 1 Manuell, 2 Party, 3 Boost) | `SET_POINT_MODE` (0 Auto, 1 Manuell, 2 Party), `PARTY_MODE` (BOOL) |
| Modus setzen | `AUTO_MODE` (ACTION), `MANU_MODE` (FLOAT, Temperatur) | `CONTROL_MODE` (INTEGER, nur schreibbar) |
| Batterie schwach, Kanal 0 | `LOWBAT` (BOOL) | `LOW_BAT` (BOOL) |
| Batteriespannung | `BATTERY_STATE` (FLOAT, V), Kanal 4 | `OPERATING_VOLTAGE` (FLOAT), Kanal 0 |
| Nicht erreichbar, Kanal 0 | `UNREACH` (BOOL) | `UNREACH` (BOOL) |
| Übertragung offen, Kanal 0 | `CONFIG_PENDING` (BOOL) | `CONFIG_PENDING` (BOOL) |

Quellen klassisch: [Datenpunkte von eQ-3][datenpunkte] und [Gerätebeschreibung][rtdn]. Homematic IP: Die Namen stehen in der
Weboberfläche und in der [Parameterdatei][hmipparams] der OpenCCU. Typen und Grenzen stammen aus einem
[Abzug der Parameterbeschreibungen][etrvjson] im Projekt pydevccu, also aus einer Sekundärquelle. Am Gerät liefert
`getParamsetDescription` die verbindlichen Angaben.

Der klassische Raumthermostat `HM-TC-IT-WM-W-EU` nutzt für diese Werte [Kanal 2][tcit], der `HmIP-WTH-2` [Kanal 1][wthjson].

### Solltemperatur mit Endzeit

**Klassisch**, Parameter-Set `VALUES`, zwei Wege:

- `PARTY_MODE_SUBMIT` (STRING) mit neun Werten, durch Komma getrennt, in dieser [Reihenfolge][partycpp]: Temperatur,
  Startzeit, Starttag, Startmonat, Startjahr, Stoppzeit, Stopptag, Stoppmonat, Stoppjahr. Beispiel: 21,5 °C am 10.01.2027
  von 8:00 bis 13:00 Uhr ist `21.5,480,10,1,27,780,10,1,27`.
- Ein `putParamset` mit `PARTY_TEMPERATURE` (FLOAT, 5 bis 30) sowie `PARTY_START_…` und `PARTY_STOP_…` mit `TIME`, `DAY`,
  `MONTH`, `YEAR` (alle INTEGER). So macht es die [Weboberfläche][thermostatjs].

Zeiten sind Minuten seit Mitternacht (0 bis 1410), das Jahr ist zweistellig. **Raster 30 Minuten:** Die OpenCCU teilt
ganzzahlig durch 30, 13:20 Uhr wird also zu 13:00 Uhr. Nehemia muss das Ende selbst aufrunden.

Nach dem Ende wechselt das Gerät „automatisch in den Auto-Modus“, also ins Wochenprogramm (Handbuch
[Heizkörperthermostat][rtum], [Raumthermostat][tcum]).

**Homematic IP**, ein gemeinsames `putParamset` auf `VALUES`, wie es die [Weboberfläche][thermostatjs] sendet:

| Parameter | Typ | Wert |
| --- | --- | --- |
| `SET_POINT_MODE` | INTEGER | `2` |
| `SET_POINT_TEMPERATURE` | FLOAT | Solltemperatur |
| `PARTY_TIME_START` | STRING | `2027_01_10 08:00` |
| `PARTY_TIME_END` | STRING | `2027_01_10 13:00` |

`PARTY_SET_POINT_TEMPERATURE` ist [nur lesbar][etrvjson]. Der Höchstwert `2255_12_31 23:55` deutet auf ein Raster von
5 Minuten hin, belegt ist das nicht.

Rückfall: Das [Anwenderhandbuch][hmipbuch] sagt, nach dem Partymodus gelte „das zuletzt ausgewählte Profil“. Es beschreibt
aber die App mit Access Point, nicht die CCU. Außerdem gibt es `DURATION_VALUE` und `DURATION_UNIT` (nur schreibbar),
vermutlich für eine Solltemperatur mit Dauer. Eine Beschreibung dazu wurde nicht gefunden.

**Zeitzone:** Alle Zeiten sind Ortszeit ohne Zonenangabe. Nehemia muss nach Europe/Berlin umrechnen.

### Wochenprogramme

Je Wochentag 13 Abschnitte, jeweils Ende und Temperatur, im Parameter-Set `MASTER`:

| Gerät | Adresse | Parameter |
| --- | --- | --- |
| [`HM-CC-RT-DN`][rtdn] | Gerät, ohne Kanal | `ENDTIME_MONDAY_1`, `TEMPERATURE_MONDAY_1` bis `_13` |
| [`HM-TC-IT-WM-W-EU`][tcit] | Gerät, ohne Kanal | wie oben mit `P1_` bis `P3_` davor, Auswahl über `WEEK_PROGRAM_POINTER` |
| [`HmIP-eTRV-2`][etrvjson] | Kanal 1 | `P1_ENDTIME_MONDAY_1`, `P1_TEMPERATURE_MONDAY_1` bis `_13`, Auswahl über `ACTIVE_PROFILE` (`VALUES`) |

`ENDTIME` ist INTEGER in Minuten (5 bis 1440), `TEMPERATURE` FLOAT (5 bis 30 °C). Klassische Geräte runden auf
5 Minuten. Für eine durchgehende Absenkung genügt vermutlich je Tag ein Abschnitt mit Ende 1440.

Gegen Umschreiben je Veranstaltung spricht: viele Werte statt eines Befehls, und bei einem Fehler bleibt ein falsches
Programm stehen, das sich jede Woche wiederholt.

### Heizgruppen und Mischbetrieb

- Eine Gruppe verknüpft die Geräte eines Raums direkt miteinander und erscheint als ein [virtuelles Gerät][gruppen].
  Einstellungen an der Gruppe gehen an alle Mitglieder.
- Mit Raumthermostat misst dieser die Isttemperatur, ohne ihn [jeder Heizkörperthermostat selbst][gruppen].
- Klassische Gruppe: Typ `HM-CC-VG-1`, Adresse `INT…`, Kanal 1, mit den klassischen Parameternamen
  ([Definition][groupdef], [Abzug][vgjson]). `UNREACH` und `LOWBAT` der Mitglieder werden zusammengefasst. Welches
  Gerät betroffen ist, steht nur am Gerät selbst. Höchstens ein Raumthermostat je Gruppe.
- Homematic-IP-Gruppe: Typ [`HmIP-HEATING`][heatingjson], Kanal 1, Parameternamen wie beim Thermostat.
- **Kein Mischen:** „Ein Mischbetrieb innerhalb der Gruppe ist nicht möglich“, und direkte Verknüpfungen gehen nur
  innerhalb einer Produktgruppe ([WebUI-Handbuch][webuibuch], Abschnitte 19.6 und 18.1.1). Beide Generationen laufen über
  getrennte Dienste. In verschiedenen Räumen dürfen sie nebeneinander an derselben Zentrale laufen.
- **Einzelgeräte nicht per API verstellen:** Solche Änderungen wirken laut Handbuch nicht auf die Gruppe. Eine ältere
  [Anleitung von 2014][gruppen] sagt, auch Änderungen am Gerät von Hand erschienen nicht am virtuellen Gerät. Ob das noch
  gilt, muss der Prototyp zeigen. Bis dahin auch die Einzelgeräte lesen.

### Änderungen von Hand

| Weg | Richtung | Bewertung |
| --- | --- | --- |
| Abfrage per JSON-RPC | Nehemia zur OpenCCU | **Empfohlen.** Einfach, übersteht Neustarts, keine offenen Ports bei Nehemia |
| [`ValueChange`][valuechange] (Long Polling) | Nehemia zur OpenCCU | Spätere Option. Bis 60 s Wartezeit, auch für Datenpunkte. In OpenCCU-Base ab 3.89.15, im aktuellen Release [noch nicht enthalten][methodsrelease] |
| XML-RPC-Ereignisse (`init`) | OpenCCU zu Nehemia | Nehemia braucht einen [eigenen XML-RPC-Server][xmlrpc] mit `system.multicall`, erreichbar aus dem Gemeindehaus, samt erneuter Anmeldung nach Ausfällen |
| `Event.poll` | Nehemia zur OpenCCU | Nicht geeignet, liefert [interne Meldungen][eventtcl] mit begrenztem Puffer |

Für klassische Thermostate ist die Abfrage ohne Funklast: Die Gerätebeschreibung kennt für diese Werte keine Leseanfrage,
die OpenCCU antwortet [aus dem Speicher][rfdget]. Bei Homematic IP warnt der [Zusatz][hmipaddendum] im Abschnitt
`getParamset`, Parameter würden direkt vom Gerät geholt und belasteten den Duty Cycle. Dem Zusammenhang nach betrifft das
das Parameter-Set `SERVICE`, eindeutig ist es nicht.

Eine Handänderung im Auto-Modus gilt bis zum nächsten Schaltzeitpunkt (z. B. [HmIP-WTH-B-2][wthb]). Nehemia erkennt sie daran, dass
Solltemperatur oder Modus vom zuletzt gesetzten Wert abweichen. Wer sie vorgenommen hat, ist nicht zu erkennen.

### Duty Cycle und Verzögerung

- Jedes Funkgerät darf höchstens 1 % einer Stunde senden, also [36 Sekunden, gleitend][faq]. Bei 100 % sendet die
  Zentrale vorerst nicht mehr. Ab 98 % warnt die OpenCCU.
- Auslesen mit `Interface.getDutyCycle` ([Felder][dutycycle]: `dutyCycle` 0 bis 100, `-1` wenn nicht verbunden).
- Etwa zwei Befehle je Raum und Veranstaltung sind wenig, eine genaue Sendezeit je Befehl ist aber nicht belegt. Nehemia
  soll nur bei Abweichung senden und Wiederholungen begrenzen. Genau unnötige Wiederholungen nennt das Wiki als Ursache.
- **Befehle:** Klassische Thermostate werden per Funksignal [geweckt][rtdn] (`BURST` als Vorgabe), müssen also nicht auf
  die nächste Meldung warten. Eine Verzögerung in Sekunden ist für keine der Generationen belegt.
- **Meldungen:** Homematic IP sendet im Grundraster von 2 bis 3 Minuten, mit der Vorgabe „1“ alle
  [4 bis 6 Minuten][webuibuch] (Abschnitt 20.1). Für klassische Geräte wurde nur ein `cyclic_timeout` von 600 gefunden,
  kein Sendeabstand.
- Ein erfolgreicher Aufruf ist noch keine Bestätigung vom Gerät. Nehemia soll Solltemperatur, Modus, `CONFIG_PENDING` und
  `UNREACH` nachlesen.

### Funkmodule für den Raspberry Pi 4

Beide steckbaren Module können [beide Generationen][einleitung], auch im [Docker-Container][docker]. Dort müssen die
Treiber auf dem Host installiert sein.

| | `RPI-RF-MOD` | `HM-MOD-RPI-PCB` |
| --- | --- | --- |
| Klassisch und Homematic IP | ja | ja |
| Einstufung im Wiki | empfohlen | „nicht mehr empfohlen“ |
| Echtzeituhr | ja | nein |
| Anzeige der Funkbelegung (Carrier Sense) | ja | nein |
| Homematic IP Access Point als Reichweitenhilfe | ja | [nein][tipps] |

Beides reicht für das Vorhaben. Ohne Uhr können Homematic-IP-Geräte nach einem Stromausfall [unerreichbar][support] sein,
wenn die OpenCCU ohne gültige Zeit startet. Geräte an den USB-3-Ports des Raspberry Pi 4 [stören den Funk][support], ein
Sicherungsmedium gehört deshalb an USB 2.

## Vergleich der Schnittstellen

| | JSON-RPC | XML-RPC | ReGa-Skript | XML-API, CCU-Jack |
| --- | --- | --- | --- | --- |
| Ports | 443 | je Dienst einer | 48181 | Zusatzsoftware |
| Anmeldung | Sitzung, 300 s | HTTP Basic, falls eingeschaltet | wie XML-RPC | Token (XML-API) |
| Beide Generationen und Gruppen | ja | ja, über drei Dienste | ja | nicht im Einzelnen geprüft |
| Mehrere Werte in einem Aufruf | ja | ja | nicht geprüft | nicht geprüft |
| Datentypen beim Lesen | Zeichenketten | typisiert | Zeichenketten | nicht geprüft |
| Ereignisse | künftig Long Polling | ja, mit Rückkanal | nein | MQTT (CCU-Jack) |
| Aufwand in Kotlin | gering: Ktor-Client und JSON | mittel: XML-RPC selbst umsetzen oder Bibliothek | gering, aber Skripte pflegen | gering, aber Fremdsoftware |
| Eignung | **empfohlen** | Ausweichlösung | nein | nein |

In Nehemia sollte die Schnittstelle hinter einem eigenen Interface liegen, mit je einer Umsetzung für klassische und
Homematic-IP-Räume. Dann bleibt ein Wechsel zu XML-RPC möglich.

## Offene Punkte für den Prototyp #150

1. Homematic IP: In welchen Modus fällt das Gerät nach `PARTY_TIME_END` zurück, wenn es vorher auf Auto oder Manuell stand?
2. Nimmt die Gruppe den Partymodus an, und übernehmen ihn alle Mitglieder? Für beide Generationen prüfen.
3. Partymodus mit Beginn in der Zukunft: Wartet das Gerät? Dann könnte Nehemia die nächste Veranstaltung vorab senden.
4. Partymodus vorzeitig beenden oder verlängern (Veranstaltung abgesagt, verschoben, zwei direkt nacheinander).
5. Rückfall wirklich ohne Zentrale: Befehl senden, OpenCCU ausschalten, Ende abwarten.
6. Handänderung während des Partymodus: Was zeigen Gerät und Gruppe, und bleibt das Ende erhalten?
7. Durchgehende Absenkung mit einem Abschnitt je Tag: Wird sie angenommen, und wann endet eine Handänderung?
8. Raster von `PARTY_TIME_END` und Verhalten bei krummen Zeiten sowie bei der Zeitumstellung.
9. Dauer vom Befehl bis zur Wirkung und bis zum sichtbaren Wert. Anstieg des Duty Cycle je Befehl und Gruppe.
10. Löst `getParamset` auf `VALUES` bei Homematic IP Funkverkehr aus?
11. JSON-RPC mit einem Benutzer der Stufe USER: Anmeldung, Ablauf der Sitzung, Fehlercodes, Verhalten nach Neustart.
12. TLS über die VPN-Adresse mit hinterlegtem Zertifikat.

## Quellen

Primärquellen: eQ-3-Dokumentation ([XML-RPC][xmlrpc], [Zusatz Homematic IP][hmipaddendum] V2.10,
[Datenpunkte][datenpunkte]), Handbücher ([WebUI][webuibuch], [Gruppen][gruppen], [HM-CC-RT-DN][rtum],
[HM-TC-IT-WM-W-EU][tcum], [HmIP-WTH-B-2][wthb], [Homematic IP][hmipbuch]), Quellcode und Wiki der OpenCCU. Sekundärquelle:
pydevccu (Abzüge der Parameterbeschreibungen). Forenbeiträge wurden nicht als Beleg verwendet.

[release]: https://github.com/OpenCCU/OpenCCU/releases/tag/3.89.14.20261121
[remoteapi]: https://github.com/OpenCCU/OpenCCU/blob/60f025155e24ccc5ba847fabf3e947576ad7da2c/buildroot-external/overlay/base/etc/lighttpd/conf.d/webui_remoteapi.conf
[interfaces]: https://github.com/OpenCCU/OpenCCU/blob/60f025155e24ccc5ba847fabf3e947576ad7da2c/buildroot-external/overlay/base/etc/config_templates/InterfacesList.xml
[authconf]: https://github.com/OpenCCU/OpenCCU/blob/60f025155e24ccc5ba847fabf3e947576ad7da2c/buildroot-external/overlay/WebUI/etc/lighttpd/conf.d/auth.conf
[lighttpd]: https://github.com/OpenCCU/OpenCCU/blob/60f025155e24ccc5ba847fabf3e947576ad7da2c/buildroot-external/overlay/base/etc/init.d/S50lighttpd
[seclevel]: https://github.com/OpenCCU/OpenCCU/blob/60f025155e24ccc5ba847fabf3e947576ad7da2c/buildroot-external/overlay/base/lib/libsecuritylevel.tcl
[firewall]: https://github.com/OpenCCU/OpenCCU/blob/60f025155e24ccc5ba847fabf3e947576ad7da2c/buildroot-external/overlay/base/lib/libfirewall.tcl
[regaconf]: https://github.com/OpenCCU/OpenCCU/blob/60f025155e24ccc5ba847fabf3e947576ad7da2c/buildroot-external/overlay/base/etc/rega.conf
[methods]: https://github.com/OpenCCU/OpenCCU-Base/blob/26b0a7782522ea932b212dab1b687ce9a34c471d/src/webui/www/api/methods.conf
[methodsrelease]: https://github.com/OpenCCU/OpenCCU-Base/blob/3.89.14/src/webui/www/api/methods.conf
[jsongetparamset]: https://github.com/OpenCCU/OpenCCU-Base/blob/26b0a7782522ea932b212dab1b687ce9a34c471d/src/webui/www/api/methods/interface/getparamset.tcl
[jsonputparamset]: https://github.com/OpenCCU/OpenCCU-Base/blob/26b0a7782522ea932b212dab1b687ce9a34c471d/src/webui/www/api/methods/interface/putparamset.tcl
[dutycycle]: https://github.com/OpenCCU/OpenCCU-Base/blob/26b0a7782522ea932b212dab1b687ce9a34c471d/src/webui/www/api/methods/interface/getdutycycle.tcl
[valuechange]: https://github.com/OpenCCU/OpenCCU-Base/blob/26b0a7782522ea932b212dab1b687ce9a34c471d/src/webui/www/api/ValueChange.md
[eventtcl]: https://github.com/OpenCCU/OpenCCU-Base/blob/26b0a7782522ea932b212dab1b687ce9a34c471d/src/webui/www/api/eq3/event.tcl
[thermostatjs]: https://github.com/OpenCCU/OpenCCU-Base/blob/26b0a7782522ea932b212dab1b687ce9a34c471d/src/webui/www_source/ise/js/iseThermostat.js
[partycpp]: https://github.com/OpenCCU/OpenCCU-Base/blob/26b0a7782522ea932b212dab1b687ce9a34c471d/src/libhsscomm/HSSTypeConversionCCRTDNParty.cpp
[rtdn]: https://github.com/OpenCCU/OpenCCU-Base/blob/26b0a7782522ea932b212dab1b687ce9a34c471d/src/devicetypes/rftypes/rf_cc_rt_dn.xml
[tcit]: https://github.com/OpenCCU/OpenCCU-Base/blob/26b0a7782522ea932b212dab1b687ce9a34c471d/src/devicetypes/rftypes/rf_tc_it_wm-w-eu.xml
[rfdget]: https://github.com/OpenCCU/OpenCCU-Base/blob/26b0a7782522ea932b212dab1b687ce9a34c471d/src/rfd/RFPhysicalDataInterfaceCommand.cpp
[groupdef]: https://github.com/OpenCCU/OpenCCU-Base/blob/26b0a7782522ea932b212dab1b687ce9a34c471d/opt/HMServer/groups/groupdefinitions.xml
[hmipparams]: https://github.com/OpenCCU/OpenCCU-Base/blob/26b0a7782522ea932b212dab1b687ce9a34c471d/opt/HmIP/legacy-parameter-definition.config
[etrvjson]: https://github.com/SukramJ/pydevccu/blob/6fe7695f049219c77cbda2b60131fdf61d836000/pydevccu/paramset_descriptions/HmIP-eTRV-2.json
[wthjson]: https://github.com/SukramJ/pydevccu/blob/6fe7695f049219c77cbda2b60131fdf61d836000/pydevccu/paramset_descriptions/HmIP-WTH-2.json
[vgjson]: https://github.com/SukramJ/pydevccu/blob/6fe7695f049219c77cbda2b60131fdf61d836000/pydevccu/paramset_descriptions/HM-CC-VG-1.json
[heatingjson]: https://github.com/SukramJ/pydevccu/blob/6fe7695f049219c77cbda2b60131fdf61d836000/pydevccu/paramset_descriptions/HmIP-HEATING.json
[xmlrpc]: https://www.eq-3.de/downloads/download/homematic/hm_web_ui_doku/HM_XmlRpc_API.pdf
[hmipaddendum]: https://www.eq-3.de/downloads/download/homematic/hm_web_ui_doku/HMIP_XmlRpc_API_Addendum.pdf
[datenpunkte]: https://www.eq-3.de/downloads/download/homematic/hm_web_ui_doku/hm_devices_Endkunden.pdf
[webuibuch]: https://media.elv.com/file/webui_handbuch_eq3.pdf
[gruppen]: https://www.eq-3.de/downloads/faqs/Gruppenverwaltung.pdf
[rtum]: https://media.elv.com/file/105155_um.pdf
[tcum]: https://media.elv.com/file/132030_um.pdf
[wthb]: https://media.elv.com/file/154666_um_wth_b_2.pdf
[hmipbuch]: https://www.eq-3.de/Downloads/eq3/download%20bereich/handbuecher/Homematic_IP-Anwenderhandbuch.pdf
[einleitung]: https://github.com/OpenCCU/OpenCCU/wiki/Einleitung
[docker]: https://github.com/OpenCCU/OpenCCU/wiki/Installation-Docker-OCI
[faq]: https://github.com/OpenCCU/OpenCCU/wiki/FAQ
[support]: https://github.com/OpenCCU/OpenCCU/wiki/Support
[tipps]: https://github.com/OpenCCU/OpenCCU/wiki/Tipps
[webui]: https://github.com/OpenCCU/OpenCCU/wiki/WebUI-Benutzung
[addons]: https://github.com/OpenCCU/OpenCCU/wiki/Administration
[xmlapi]: https://github.com/homematic-community/XML-API
[ccujack]: https://github.com/mdzio/ccu-jack
