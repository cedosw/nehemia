# Recherche: Betrieb auf Raspberry Pi Zero 2W oder VPS

Ticket: [#10](https://github.com/cedosw/nehemia/issues/10), Stand 2026-12-08.

## Kurzantwort

**Empfehlung: kleiner VPS in der EU, kein Pi Zero 2W.**

Technisch lässt sich der Kern (Ktor-API, Postgres, Next.js-Server) mit aggressiven Einstellungen auf 512 MB RAM
quetschen: gemessen ca. 150 MB (API, abgespeckt) + ca. 25 MB (Postgres, leer, abgespeckt) + ca. 125 MB (Next.js
standalone) = rund 300 MB, plus Betriebssystem und Tunnel-Dienst. Das lässt kaum Reserve für Lastspitzen, Updates,
Backups, Builds oder eine wachsende Datenbank, und jede weitere Komponente (MinIO, Keycloak) passt nicht mehr hinein.
Dazu kommen SD-Karte als einziger Speicher, WLAN-only (2,4 GHz), Heim-Internet und Stromausfälle als
Ausfallursachen sowie ein Tunnel als Pflicht, weil keine Portfreigabe gewünscht ist.

Ein VPS mit 2 bis 4 GB RAM kostet bei netcup ab ca. 8,26 EUR/Monat netto (4 GB, 12 Monate Laufzeit), bei Hetzner
ab 5,49 EUR/Monat netto (1 GB, Helsinki) bzw. 6,49 EUR (1 GB, Falkenstein/Nürnberg). Der Stack läuft dort ohne
Verrenkungen, auf SSD/NVMe, mit fester IP, ohne Tunnel und ohne Hardwarebetreuung zuhause.

Der Pi ist nur sinnvoll, wenn Null-Kosten und Bastelfreude wichtiger sind als Betriebsruhe. Dann: Next.js als
statischer Export, API mit schlanken JVM-Flags, Postgres mit kleinen Puffern, kein MinIO, kein Keycloak, Boot von
USB-SSD statt SD-Karte, Cloudflare Tunnel.

## Hardware Pi Zero 2W

Laut [Produktseite](https://www.raspberrypi.com/products/raspberry-pi-zero-2-w/):

- Quad-Core 64-bit Arm Cortex-A53, 1 GHz
- 512 MB SDRAM
- microSD-Slot als Speicher, ein Micro-USB-OTG-Port
- nur 2,4 GHz WLAN 802.11 b/g/n (kein Ethernet)
- Produktion zugesichert bis mindestens Januar 2030

Booten von USB-Massenspeicher geht ohne Zusatzkonfiguration („The Raspberry Pi 3B+ and Zero 2 W support USB mass
storage boot out of the box"), Netzwerk-Boot nicht
([Raspberry Pi Doku, Boot modes](https://www.raspberrypi.com/documentation/computers/raspberry-pi.html)).
Da der einzige USB-Port OTG ist, braucht eine SSD einen Adapter bzw. Hub mit eigener Stromversorgung; die Doku warnt,
dass SSDs mehr Strom ziehen können als die Platine liefert.

## Speicherbedarf der Komponenten

### Eigene Messung

Gemessen am 2026-12-08 auf x86_64 (Linux, Temurin JDK 25) mit dem aktuellen Stand von `main`: Resident Set Size
(RSS) nach Start und 300 Anfragen auf `GET /api/v1/persons`. Auf arm64 sind die Werte ähnlich, aber nicht identisch
(siehe unten zu Thread-Stacks). Datenbank leer, die Zahlen sind also eine Untergrenze.

| Komponente | Einstellung | RSS |
|---|---|---|
| Ktor-API (Netty) | JVM-Standard (G1, Heap 25 % des RAM) | ca. 250 MB |
| Ktor-API (Netty) | `-Xmx64m -Xss512k -XX:+UseSerialGC -XX:TieredStopAtLevel=1 -XX:ReservedCodeCacheSize=32m -XX:MaxMetaspaceSize=96m -XX:CICompilerCount=1` | ca. 135 bis 150 MB |
| Postgres 18.2 (Container) | `shared_buffers=16MB`, `max_connections=20`, leer | ca. 23 MB |
| Next.js 16 standalone (`node server.js`) | Standard bzw. `--max-old-space-size=96` | ca. 125 bis 130 MB |
| Next.js statischer Export | kein Node-Prozess, nur Dateien | 0 MB (Webserver nötig) |

Die heutige Web-App ist fast leer (eine Seite), der Next.js-Wert wächst mit der App. Standalone-Ordner: 40 MB.

### JVM (Ktor)

Aus der [java-Manpage, JDK 21](https://docs.oracle.com/en/java/javase/21/docs/specs/man/java.html):

- Standard-Heap: `MaxRAMPercentage` ist standardmäßig 25 % des verfügbaren Speichers, auf 512 MB also ca. 128 MB
  Heap, dazu kommen Metaspace, Code-Cache, Thread-Stacks.
- Standard-GC ist G1. `-XX:+UseSerialGC` ist laut Doku „generally the best choice for small and simple
  applications".
- `ReservedCodeCacheSize` ist standardmäßig 240 MB (reserviert, nicht belegt).
- `MaxMetaspaceSize` ist standardmäßig unbegrenzt.
- Thread-Stack `-Xss` auf Linux/Aarch64 standardmäßig 2048 KB (x64: 1024 KB). Auf dem Pi lohnt `-Xss512k` daher
  mehr als auf x86.

### GraalVM Native Image

Laut [Ktor-Doku](https://ktor.io/docs/graalvm.html) unterstützt Native Image nur die CIO-Engine („Currently, Ktor
Server applications that want to leverage GraalVM have to use CIO as the application engine"); Nehemia nutzt Netty.
Dazu braucht es Reflection-Konfiguration als JSON und einen Fat-Jar. Exposed, Flyway, JDBC-Treiber und Koin bringen
erfahrungsgemäß weitere Reflection-Anforderungen mit. `native-image` baut standardmäßig für die Architektur des
Build-Rechners ([GraalVM Options](https://www.graalvm.org/22.1/reference-manual/native-image/Options/), `--target`
„defaults to the host's OS-architecture pair"), man bräuchte also einen arm64-Build-Rechner. Ein Bau auf dem Pi
selbst scheidet bei 512 MB aus. Fazit: möglich, aber hoher Aufwand und Pflegeaufwand für einen Gewinn, den ein VPS
gratis liefert.

### Postgres

[PostgreSQL-Doku, Resource Consumption](https://www.postgresql.org/docs/current/runtime-config-resource.html):
`shared_buffers` Standard 128 MB (Minimum 128 kB), `work_mem` 4 MB, `maintenance_work_mem` 64 MB. Mit
`shared_buffers=16MB` und wenigen Verbindungen ist Postgres klein (gemessen ca. 23 MB leer). Für die Datenmenge
von Nehemia (16 Musiker, Termine, Verfügbarkeiten) reicht das.

**SQLite statt Postgres?** Spart ca. 20 bis 50 MB, aber Migrationen, Tests (Testcontainers mit Postgres) und
Postgres-spezifische Typen müssten umgebaut werden. Bei so kleinem Gewinn nicht lohnend.

### Next.js

- `output: 'standalone'` erzeugt `.next/standalone` mit minimalem `server.js`, ohne `node_modules`-Installation;
  `public` und `.next/static` müssen manuell daneben kopiert werden
  ([Next.js output](https://nextjs.org/docs/app/api-reference/config/next-config-js/output)). Im Monorepo
  `outputFileTracingRoot` setzen.
- `output: 'export'` erzeugt reine HTML/CSS/JS-Dateien ohne Node-Server
  ([Static Exports](https://nextjs.org/docs/app/guides/static-exports)). Nicht unterstützt: dynamische Routen ohne
  `generateStaticParams`, Cookies, Rewrites, Redirects, Headers, Proxy (Middleware), Server Actions, Route Handler
  mit Request, ISR. Für die Verfügbarkeitsabfrage per persönlichem Link (Token in der URL) müsste der Token als
  Query-Parameter oder Hash clientseitig gelesen werden, weil dynamische Routen nicht vorab erzeugt werden können.
  Spart auf dem Pi ca. 125 MB, schränkt aber die Architektur ein.

### MinIO

Das Community-Repository [minio/minio](https://github.com/minio/minio) ist seit 25.04.2026 archiviert („THIS
REPOSITORY IS NO LONGER MAINTAINED"), es gibt keine vorkompilierten Community-Binaries mehr. Unabhängig vom
Hosting sollte MinIO für den Betrieb ersetzt werden (Dateisystem-Ablage oder S3-Dienst des Hosters). Für das MVP
Musikplanung werden Medien ohnehin nicht weiterentwickelt (Map #6, Out of scope).

### Keycloak

Ist im aktuellen Stack nicht vorhanden (`docker-compose.yml` enthält nur Postgres und MinIO). Ein Keycloak bräuchte
eine eigene JVM und passt auf 512 MB nicht zusätzlich. Die Anmeldefrage wird separat entschieden.

## Erreichbarkeit ohne Portfreigabe

- **Cloudflare Tunnel**: Der Dienst `cloudflared` baut nur ausgehende Verbindungen auf, eingehende Ports bleiben zu
  ([Cloudflare-Doku](https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/)).
  Laut [Cloudflare-Blog](https://blog.cloudflare.com/tunnel-for-everyone/) für jede Organisation kostenlos. Für
  eine eigene Adresse muss die Domain bei Cloudflare eingetragen sein (Nameserver bei Cloudflare)
  ([Remote Tunnel anlegen](https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/get-started/create-remote-tunnel/)).
  Quick Tunnels ohne Domain sind laut Doku nur zum Testen gedacht. Hinweis: Cloudflare terminiert TLS, sieht also
  den Verkehr im Klartext (Datenschutz-Abwägung, US-Anbieter).
- **Tailscale Funnel** ([Doku](https://tailscale.com/kb/1223/funnel)): in allen Plänen, aber Beta, nur Ports 443,
  8443, 10000, nur Adressen unter `<tailnet>.ts.net` (keine eigene Domain dokumentiert), nicht konfigurierbare
  Bandbreitenlimits. Für einen Link, der an Musiker verschickt wird, weniger geeignet.

Ein VPS braucht nichts davon: feste öffentliche IP, Reverse Proxy (z. B. Caddy mit automatischem TLS) direkt.

## Zuverlässigkeit

- SD-Karten sind bei vielen kleinen Schreibvorgängen (Datenbank, Logs) und bei Stromausfall die häufigste
  Ausfallursache. Gegenmaßnahmen: Boot von USB-SSD (geht auf dem Zero 2W, siehe oben), Logs ins RAM, Overlay-
  Dateisystem. Das Overlay-Dateisystem aus `raspi-config` (Performance Options > Overlay File System) verwirft aber
  alle Änderungen beim Neustart
  ([Raspberry Pi Doku, Configuration](https://www.raspberrypi.com/documentation/computers/configuration.html)) und
  taugt deshalb nicht für das Datenbankverzeichnis.
- Weitere Einzelpunkte zuhause: WLAN-only, Heim-Router, Strom, Zwangstrennung, Urlaub des Betreuers.
- Bei 512 MB ohne Reserve greift bei Lastspitzen der OOM-Killer oder Swap auf SD, was Karte und Antwortzeiten
  belastet.

## Backups

Unabhängig vom Ort: täglicher `pg_dump`, verschlüsselt (z. B. restic) auf einen zweiten Ort außerhalb des Servers
schicken, Wiederherstellung einmal proben. Beim VPS zusätzlich Snapshots bzw. Backups des Hosters möglich. Beim Pi
ist der externe Ort Pflicht, weil Karte und Gerät zusammen ausfallen.

## VPS-Vergleich (EU)

Preise vom 2026-12-08, monatlich, netto.

| Anbieter | Tarif | vCPU | RAM | Speicher | Preis | Standort |
|---|---|---|---|---|---|---|
| Hetzner | CPX02 (Regular Performance) | 1 | 1 GB | 20 GB NVMe | 5,49 EUR (HEL) / 6,49 EUR (FSN, NBG) | Finnland, Deutschland |
| Hetzner | CPX12 | 1 | 2 GB | 40 GB NVMe | 9,99 EUR (HEL) / 11,99 EUR (FSN, NBG) | Finnland, Deutschland |
| Hetzner | Cost-Optimized | | | | ab 5,99 EUR, derzeit nicht verfügbar | |
| netcup | VPS 500 G12.5 | 2 | 4 GB | 64 GB SSD | ab 8,26 EUR (9,50 EUR brutto), 12 Monate | Nürnberg, Wien, Amsterdam |

Quellen: [Hetzner Cloud](https://www.hetzner.com/cloud),
[Hetzner Regular Performance](https://www.hetzner.com/cloud/regular-performance/) (Preise inkl. IPv4, Kostendeckel
pro Monat), [netcup VPS](https://www.netcup.com/de/server/vps) (Rabatt bei 12 bzw. 24 Monaten Laufzeit,
Traffic inklusive).

Einordnung: 1 GB reicht für API + Postgres + Next.js mit den obigen Flags knapp, 2 GB entspannt, 4 GB bietet Platz
für Keycloak oder eine Objektablage. Preis-Leistung bei 4 GB: netcup VPS 500. Wer monatlich kündbar bleiben will:
Hetzner CPX12 (2 GB). Beide Anbieter sind deutsche Firmen mit Rechenzentren in der EU, ein AV-Vertrag nach DSGVO
ist bei beiden üblich (vor Vertragsschluss prüfen).

## Empfehlung

1. **VPS** (netcup VPS 500 oder Hetzner CPX12), Docker Compose mit API, Postgres, Next.js standalone und Caddy.
2. JVM trotzdem mit festen Grenzen starten (`-Xmx`, SerialGC), damit der Speicherbedarf planbar bleibt.
3. MinIO für den Betrieb ersetzen (Community-Edition archiviert).
4. Tägliches `pg_dump`-Backup außer Haus.
5. Pi Zero 2W nur als Bastel- oder Testgerät, nicht für den Livegang Ende Februar 2027.

## Offene Punkte

- Messwerte stammen von x86_64 mit leerer Datenbank und nahezu leerer Web-App; eine Kontrollmessung auf arm64 wurde
  nicht gemacht.
- Konkrete VPS-Wahl, Domain und Deployment-Pipeline gehören in #14 „Entscheidung: Hosting und Betrieb“.
