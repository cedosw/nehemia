# PROTOTYP: Thermostat aus Kotlin steuern (#150)

Wegwerf-Code, nicht für `main`. Frage: Trägt die Schnittstelle aus der Recherche in der Praxis?

Stand `97783f4` lief gegen die Test-OpenCCU mit einem HmIP-eTRV-B-2 (Ergebnis in #150). Das danach ergänzte
Zurücklesen bei `automatik` und `wochenprogramm` ist **am Gerät noch ungetestet**, nur gegen einen nachgebauten
XML-RPC-Server geprüft.
Alles zu klassischen Thermostaten (`CLASSIC`) stammt aus der Recherche #144 und ist ungetestet.

## Starten

`example.properties` an einen Ort außerhalb des Repos kopieren und ausfüllen. Dann im Repo-Root:

```bash
export THERMOSTAT_CONFIG=~/thermostat.properties
api/gradlew -p prototypes/thermostat test
api/gradlew -p prototypes/thermostat installDist
prototypes/thermostat/build/install/thermostat-prototype/bin/thermostat-prototype status testraum
```

| Befehl | Wirkung |
|---|---|
| `status <Raum>` | liest alle Werte, `null` heißt unbekannt |
| `setze <Raum> <Temperatur>` | Solltemperatur, mit Zurücklesen und Wiederholung |
| `heize <Raum> <Temperatur> +5 [Beginn]` | Partymodus mit Endzeit (auch `HH:mm`), vorher `automatik` |
| `beobachte <Raum> [Sekunden]` | fragt regelmäßig ab und meldet Änderungen, Ende mit Strg+C |
| `automatik <Raum>` | Partymodus beenden, **schreibt**, bestätigt durch Zurücklesen des Modus |
| `wochenprogramm <Raum> <Temperatur>` | 13 Abschnitte je Tag auf Absenktemperatur, **überschreibt Profil 1**, liest zurück, dann Automatik |

XML-RPC läuft hier über HTTP mit Basic-Anmeldung: Das Passwort geht unverschlüsselt durchs Netz.

## Als Zusatzsoftware auf OpenCCU (#149)

`AddonProbe` läuft direkt auf dem OpenCCU-Image und liest jede Minute alle HmIP-Heizkörperthermostate. Version 0.3 prüft
dabei die offenen Punkte aus #151 (`DeviceTest`):

1. Teil 1 läuft allein, etwa 25 Minuten: Absenkprogramm schreiben, Partymodus setzen, verlängern, vorzeitig beenden.
2. Teil 2 beginnt mit „Neustart“ unter Zusatzsoftware: Das Programm bereitet das Absenken vor und nennt auf der
   Statusseite, wann der Raspberry Pi auszuschalten und wann am Thermostat abzulesen ist.

Der Test **überschreibt das Wochenprogramm (Profil 1)**. Vorher speichert er Programm, Profil, Modus und Solltemperatur und
stellt sie am Ende, nach Fehlern oder 24 Stunden nach Teil 1 wieder her. Nicht entfernen, bevor „FERTIG“ auf der
Statusseite steht, sonst gehen die gespeicherten Werte verloren. 0.3 ist **noch nicht am Gerät getestet**, nur mit
simulierten Thermostaten.

Der Schreibtest aus Version 0.2 (Commit `f46ba4a`) lief am 30.12.2026 auf dem Raspberry Pi mit zwei HmIP-Thermostaten,
alle Befehle wurden bestätigt (Ergebnis in #149).

Paket bauen, im Repo-Root nach `installDist`:

```bash
cd prototypes/thermostat
mkdir -p build/addon/lib
cp -r addon/. build/addon/
cp build/install/thermostat-prototype/lib/*.jar build/addon/lib/
tar -C build/addon --owner=0 --group=0 -czf build/nehemia-test-0.3.tar.gz update_script rc.d lib
```

Installieren unter Einstellungen → Systemsteuerung → Zusatzsoftware. Die Statusseite
`/addons/nehemia-test/index.html` ist ohne Anmeldung sichtbar und nennt deshalb keine Geräteadressen.
