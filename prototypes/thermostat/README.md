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

`AddonProbe` läuft direkt auf dem OpenCCU-Image, liest jede Minute alle HmIP-Heizkörperthermostate und stellt jedes
einmal um 1 Grad um und wieder zurück. Der alte Wert wird vorher gespeichert und nach einem Abbruch wiederhergestellt.
Version 0.2 lief am 30.12.2026 auf dem Raspberry Pi mit zwei HmIP-Thermostaten, alle Befehle wurden bestätigt (Ergebnis in
#149). Die Wiederherstellung nach einem Abbruch ist nur in einem OpenCCU-Container mit simulierten Thermostaten geprüft.

Paket bauen, im Repo-Root nach `installDist`:

```bash
cd prototypes/thermostat
mkdir -p build/addon/lib
cp -r addon/. build/addon/
cp build/install/thermostat-prototype/lib/*.jar build/addon/lib/
tar -C build/addon --owner=0 --group=0 -czf build/nehemia-test-0.2.tar.gz update_script rc.d lib
```

Installieren unter Einstellungen → Systemsteuerung → Zusatzsoftware. Die Statusseite
`/addons/nehemia-test/index.html` ist ohne Anmeldung sichtbar und nennt deshalb keine Geräteadressen.
