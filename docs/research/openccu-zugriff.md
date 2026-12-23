# Zugriff vom Server auf die OpenCCU

Recherche zu [#145](https://github.com/cedosw/nehemia/issues/145), Stand 23.12.2026. Grundlage für die Entscheidung in
[#149](https://github.com/cedosw/nehemia/issues/149). Geprüft wurden Dokumentation und Quellcode, nichts davon ist auf
einem Gerät ausprobiert. Eigene Schlüsse sind mit „Schluss“ gekennzeichnet.

## Ergebnis

**Empfehlung: das in OpenCCU eingebaute Tailscale, auf dem VPS ein Tailscale-Container neben der API.**

- Es ist in Docker-Variante und Image enthalten und wird gleich eingerichtet. Der Weg hängt also nicht davon ab, wie der
  Docker-Test in [#147](https://github.com/cedosw/nehemia/issues/147) ausgeht.
- Nur die OpenCCU ist im VPN, nicht der Raspberry Pi und nicht das Netz des Gemeindehauses.
- Beide Richtungen funktionieren ohne Routen im Router, auch ein Rückkanal für XML-RPC-Ereignisse.
- Keine Portfreigabe, das Routermodell ist egal.

**Bedingungen dafür:**

1. Beide Geräte bekommen Tags (kein Schlüsselablauf), und die Standardregel „alles erlaubt“ wird ersetzt.
2. Die Begrenzung auf Ports muss in den Tailscale-Regeln stehen. Die Firewall der OpenCCU greift für Tailscale-Verkehr
   nicht (siehe Frage 3).
3. Der Tarif wird vorher mit Tailscale geklärt. Der kostenlose ist für Einzelpersonen gedacht, ob eine Gemeinde ihn nutzen
   darf, ist nicht belegt.

**Rückfall: WireGuard direkt auf dem Raspberry Pi OS, das sich zum VPS verbindet.** Kein Anbieter, keine Kosten, kein
Schlüsselablauf. Weil der VPS eine feste öffentliche Adresse hat, fehlt der wichtigste Vorteil von Tailscale, das
Durchqueren von NAT auf beiden Seiten. Dafür sind Portregeln, Weiterleitung zum Container und Rückkanal Handarbeit, und
beim Image gibt es keinen dokumentierten Weg. Wer keinen weiteren Anbieter will, nimmt diese Variante, sofern OpenCCU als
Docker-Container läuft.

WireGuard über den Router ist nachrangig: Das Modell ist unbekannt, und die Kopplung verbindet zunächst Netze statt
einzelner Geräte.

## Vergleich

| Kriterium | Tailscale in OpenCCU | Tailscale auf Raspberry Pi OS (Subnet-Router) | WireGuard auf Raspberry Pi OS zum VPS | WireGuard im Router |
| --- | --- | --- | --- | --- |
| Docker-Variante | ja, eingebaut | ja, zusätzlich Route zum Container | ja, zusätzlich Weiterleitung zum Container | ja |
| Image | ja, eingebaut | nein, anderes Gerät nötig | nicht dokumentiert | ja |
| Erhalt nach Updates | ja (Schluss aus Quellcode) | ja, unabhängig von OpenCCU | ja, unabhängig von OpenCCU | hängt am Router |
| Tailscale-Updates | nur mit OpenCCU-Version | über Paketquelle | entfällt | entfällt |
| Kosten | 0 oder ab 4 USD/Monat, siehe Frage 3 | gleich | keine | keine |
| Schlüsselablauf | 180 Tage, mit Tag keiner | gleich | keiner | keiner |
| Nach Stromausfall | startet selbst, braucht Koordinationsserver | gleich | startet selbst, braucht nur den VPS | macht der Router |
| Begrenzung | je Port, zentrale Regeln | je Adresse und Port, zentrale Regeln | Adresse über WireGuard, Port über eigene Firewall | je nach Router |
| Rückkanal CCU zum Server | ohne Zusatz | Route oder Weiterleitung nötig | Route oder Weiterleitung nötig | über den Router |
| Anbieter | Tailscale | Tailscale | keiner | keiner |

## Antworten

### 1. Tailscale in OpenCCU

**Eingebaut:** ja, seit Version [3.59.6.20211009](https://github.com/OpenCCU/OpenCCU/releases/tag/3.59.6.20211009). Das
[Wiki](https://github.com/OpenCCU/OpenCCU/wiki/WebUI-Benutzung#fernzugriff-per-tailscale) beschreibt die Einrichtung:
Einstellungen → Systemsteuerung → Netzwerkeinstellungen, „Tailscale VPN-Funktion“ aktivieren, dann „Authentifizierung“.
Die aktuelle Version 3.89.14.20261121 enthält laut
[Release-Notizen](https://github.com/OpenCCU/OpenCCU/releases/tag/3.89.14.20261121) Tailscale 1.104.7.

**Im Container:** ebenfalls.

- Das Paket steht in der gemeinsamen
  [Build-Konfiguration](https://github.com/OpenCCU/OpenCCU/blob/60f025155e24ccc5ba847fabf3e947576ad7da2c/buildroot-external/Buildroot.config#L108),
  der [Build-Schritt für den Container](https://github.com/OpenCCU/OpenCCU/blob/60f025155e24ccc5ba847fabf3e947576ad7da2c/buildroot-external/board/oci/post-build.sh)
  entfernt den Startdienst nicht, und die
  [Dienstüberwachung des Containers](https://github.com/OpenCCU/OpenCCU/blob/60f025155e24ccc5ba847fabf3e947576ad7da2c/buildroot-external/overlay/base-openccu_oci/etc/monitrc#L369)
  überwacht ihn.
- Im Container sind in den Netzwerkeinstellungen nur die IP-Einstellungen ausgeblendet
  ([PR 4543](https://github.com/OpenCCU/OpenCCU/pull/4543)). Der Schalter müsste also sichtbar sein (Schluss).
- Der Container läuft laut [Anleitung](https://github.com/OpenCCU/OpenCCU/wiki/Installation-Docker-OCI) mit
  `--privileged`, das umfasst den Zugriff auf das Tunnelgerät (Schluss).

**Updates:** Der Zustand liegt laut
[Startskript](https://github.com/OpenCCU/OpenCCU/blob/60f025155e24ccc5ba847fabf3e947576ad7da2c/buildroot-external/package/tailscale-bin/S46tailscaled)
unter `/etc/config`. Das ist ein
[Verweis auf `/usr/local/etc/config`](https://github.com/OpenCCU/OpenCCU/blob/60f025155e24ccc5ba847fabf3e947576ad7da2c/buildroot-external/package/openccu-base/openccu-base.mk#L130-L133)
und damit im Volume `ccu_data`, das bei Updates
[erhalten bleibt](https://github.com/OpenCCU/OpenCCU/wiki/Installation-Docker-OCI#update-auf-neuere-versionen). Die
Anmeldung sollte Updates in beiden Varianten überstehen (Schluss, zu testen).

**Zu beachten:**

- Das Startskript bietet die OpenCCU bei jedem Start als Exit Node und als Router für ihr lokales Netz an
  (`--advertise-exit-node --advertise-routes …`). Wirksam wird das erst nach
  [Freigabe in der Verwaltungskonsole](https://tailscale.com/docs/features/subnet-routers). Diese Freigabe nicht erteilen.
- Das Skript liest `/etc/config/tailscaleEnabled` ein, darin lässt sich `TAILSCALE_UP_ARGS` überschreiben. Das steht nur
  im Quellcode, nicht im Wiki. Schaltet man Tailscale in der WebUI aus,
  [löscht sie diese Datei](https://github.com/OpenCCU/OpenCCU-Base/blob/26b0a7782522ea932b212dab1b687ce9a34c471d/www/config/cp_network.cgi#L779-L789).
- Tailscale wird nur mit OpenCCU aktualisiert. Eine Sicherheitslücke in Tailscale wurde so schon einmal erst über ein
  OpenCCU-Update behoben ([Issue 3362](https://github.com/OpenCCU/OpenCCU/issues/3362)).
- Das [OpenCCU-Backup](https://github.com/OpenCCU/OpenCCU/blob/60f025155e24ccc5ba847fabf3e947576ad7da2c/buildroot-external/overlay/base-openccu/bin/createBackup.sh)
  packt `/usr/local` ein, also auch den privaten Tailscale-Schlüssel (Schluss). Backups entsprechend schützen und nicht
  auf einem zweiten Gerät gleichzeitig betreiben.

**Alternative Raspberry Pi OS:** Der Container hängt laut Anleitung in einem `macvlan`-Netz mit eigener Adresse, der Host
erreicht ihn nur über eine zusätzliche Schnittstelle. Tailscale auf dem Host müsste die Adresse des Containers (`/32`) als
[Subnet-Route](https://tailscale.com/docs/features/subnet-routers) anbieten. Hinwärts genügt das, weil Tailscale dabei die
Absenderadresse umschreibt. Für den Rückkanal bräuchte der Container eine Route oder eine Weiterleitung auf dem Host
(Schluss). Vorteil: Updates unabhängig von OpenCCU. Nachteil: Auch der Host mit den Backups ist im VPN.

### 2. WireGuard

**Direkt auf dem Raspberry Pi:** Der VPS wartet auf Verbindungen, der Raspberry Pi baut sie auf. Damit der VPS ihn hinter
dem Router jederzeit erreicht, hält
[`PersistentKeepalive = 25`](https://www.wireguard.com/quickstart/#nat-and-firewall-traversal-persistence) die Verbindung
offen. Eine Portfreigabe im Gemeindehaus ist nicht nötig, nur ein UDP-Port am VPS.

- Als Endpunkt die IP-Adresse des VPS eintragen, dann hängt der Start nicht am DNS.
- [`AllowedIPs`](https://man7.org/linux/man-pages/man8/wg.8.html) begrenzt auf Adressen, nicht auf Ports. Ports begrenzt
  eine Firewall auf dem Raspberry Pi.
- Weiterleitung zum Container und Rückkanal wie bei Tailscale auf dem Raspberry Pi OS.

**Beim Image:** Die Build-Konfiguration enthält die
[WireGuard-Werkzeuge](https://github.com/OpenCCU/OpenCCU/blob/60f025155e24ccc5ba847fabf3e947576ad7da2c/buildroot-external/Buildroot.config#L79)
und der
[Kernel](https://github.com/OpenCCU/OpenCCU/blob/60f025155e24ccc5ba847fabf3e947576ad7da2c/buildroot-external/kernel/6.18/global.config#L356)
das Modul. Eine Oberfläche, ein Startdienst oder eine Anleitung dafür fanden sich weder im Quellcode noch
im Wiki.

**FRITZ!Box:** AVM hat Anleitungen für die Kopplung mit
[anderen Routern](https://fritz.com/service/wissensdatenbank/dok/FRITZ-Box-7583/3687_WireGuard-VPN-zwischen-FRITZ-Box-und-anderem-Router-einrichten/)
und zwischen
[zwei FRITZ!Boxen](https://fritz.com/service/vpn/wireguard-vpn-zwischen-zwei-fritzbox-netzwerken-einrichten/).
Die Seiten ließen sich nicht im Volltext abrufen, das Folgende stammt nur aus Suchauszügen:

- Der Gegenrouter braucht eine IPv6- oder öffentliche IPv4-Adresse. Der VPS hätte sie, ein Anschluss mit DS-Lite wäre
  dann kein Hindernis (Schluss).
- FRITZ!OS ab 7.50. Die Modelle 6490 Cable und 6590 Cable unterstützen kein WireGuard.
- Beide Seiten brauchen unterschiedliche IP-Netze.

Ob sich der Zugriff in der FRITZ!Box auf ein einzelnes Gerät und einzelne Ports beschränken lässt, ist nicht belegt. Auf
dem VPS ließe sich über `AllowedIPs` nur die Adresse der OpenCCU eintragen. Das schützt aber nicht, wenn der VPS selbst
übernommen wird.

### 3. Tarif, Schlüssel und Zugriffsregeln

**Tarife** laut [Preisseite](https://tailscale.com/pricing):

| Tarif | Preis | Nutzer | Server mit Tag |
| --- | --- | --- | --- |
| Personal | 0 USD | bis 6 | 50 enthalten |
| Standard | 8 USD je Nutzer und Monat | unbegrenzt | für diesen Tarif nicht eindeutig angegeben |

- Personal ist laut Preisseite „for individuals who want to use Tailscale at home“ und „only suitable for non-commercial
  use“. Ein Konto mit eigener Domain gilt als geschäftlich und startet mit einer Testphase von 14 Tagen. Eine Gemeinde ist
  nicht kommerziell, aber auch keine Einzelperson zu Hause. Das ist mit Tailscale zu klären.
- Gemeinnützige Organisationen bekommen [50 % Rabatt](https://tailscale.com/docs/account/manage-plans/free-plans-discounts)
  auf bezahlte Tarife. Außerhalb der USA und Kanadas braucht es einen im Land anerkannten gemeinnützigen Status und einen
  Nachweis. Tailscale [entscheidet nach eigenem Ermessen](https://tailscale.com/special-terms).
- Gerechnet: Standard mit Rabatt kostet 4 USD je Verwalter und Monat, bei zwei Verwaltern 8 USD. Nehemia-Nutzer zählen
  nicht, sie brauchen kein Tailscale.

**Schlüsselablauf:** Ohne Zutun laufen Geräteschlüssel nach
[180 Tagen](https://tailscale.com/docs/features/access-control/key-expiry) ab, danach steht die Verbindung. Vermeiden:

- Geräte mit [Tag](https://tailscale.com/docs/features/tags#key-expiry) haben nach der Anmeldung standardmäßig keinen
  Ablauf. Der Tag löst das Gerät auch vom Konto der Person, die es eingerichtet hat.
- Wird der Tag erst nachträglich in der Konsole gesetzt, ändert sich der Ablauf nicht. Dann neu anmelden oder den Ablauf
  dort von Hand abschalten. Das geht in allen Tarifen.
- [Auth Keys](https://tailscale.com/docs/features/access-control/auth-keys) für die Anmeldung gelten höchstens 90 Tage.
  Ein damit angemeldetes Gerät bleibt danach verbunden.

**Zugriffsregeln:** Ein neues Tailscale-Netz
[erlaubt zunächst alles](https://tailscale.com/docs/features/access-control/acls). Ersetzt man das durch
[Grants](https://tailscale.com/docs/reference/syntax/grants), ist nur das Genannte erlaubt. Entwurf, Ports je nach
Ergebnis von [#144](https://github.com/cedosw/nehemia/issues/144):

```json
{
  "tagOwners": {
    "tag:nehemia-server": ["autogroup:admin"],
    "tag:openccu": ["autogroup:admin"]
  },
  "grants": [
    { "src": ["tag:nehemia-server"], "dst": ["tag:openccu"], "ip": ["tcp:80", "tcp:2001", "tcp:2010"] },
    { "src": ["autogroup:admin"], "dst": ["tag:openccu"], "ip": ["tcp:443"] }
  ]
}
```

Die [Firewall der OpenCCU](https://github.com/OpenCCU/OpenCCU/blob/60f025155e24ccc5ba847fabf3e947576ad7da2c/buildroot-external/overlay/base/lib/libfirewall.tcl)
kennt für XML-RPC unter anderem die Ports 2001 und 2010, für Homematic-Skripte 8181 und für die WebUI 80 und 443.

**Die Firewall der OpenCCU schützt hier nicht.** Tailscale setzt seine Regeln standardmäßig an den Anfang und
[nimmt allen Verkehr über `tailscale0` an](https://tailscale.com/docs/reference/netfilter-modes). Das Startskript ändert
diese Voreinstellung nicht. „Kein Zugriff“ in der OpenCCU sperrt einen Port also nicht für das Tailscale-Netz (Schluss).
Das Wiki sagt nur, dass solche Zugriffe als lokal gelten. Umso wichtiger sind enge Grants und ein Passwort.

**Gegenrichtung:** Bei XML-RPC-Ereignissen meldet sich Nehemia mit
[`init(url, interface_id)`](https://www.eq-3.de/Downloads/eq3/download%20bereich/hm_web_ui_doku/HM_XmlRpc_API.pdf) an und
übergibt die Adresse eines eigenen XML-RPC-Servers. Die OpenCCU baut die Verbindung dorthin selbst auf. Dafür braucht es
einen zweiten Grant von `tag:openccu` zu `tag:nehemia-server` auf genau einen Port. Fragt Nehemia den Zustand
stattdessen regelmäßig ab, entfällt der Rückkanal samt offenem Port auf dem Server. Für etwa fünf Räume dürfte das
reichen, zu entscheiden mit #144.

### 4. Einbindung auf dem VPS

**Tailscale als Container (empfohlen):** Das offizielle Image läuft standardmäßig im
[Userspace-Modus](https://tailscale.com/docs/features/containers/docker/docker-params#ts_userspace) und kann einen
[HTTP- oder SOCKS5-Proxy](https://tailscale.com/docs/concepts/userspace-networking) bereitstellen. Der HTTP-Client für die
OpenCCU nutzt diesen Proxy, [Ktor unterstützt das je Client](https://ktor.io/docs/client-proxy.html). Entwurf:

```yaml
tailscale:
  image: tailscale/tailscale:<feste Version>
  environment:
    TS_AUTHKEY: ${TS_AUTHKEY:-}
    TS_AUTH_ONCE: "true"
    TS_STATE_DIR: /var/lib/tailscale
    TS_HOSTNAME: nehemia-server
    TS_OUTBOUND_HTTP_PROXY_LISTEN: ":1055"
  volumes:
    - tailscale_state:/var/lib/tailscale
  networks: [openccu]
  restart: unless-stopped
```

- Keine Sonderrechte und kein Eingriff in das Netz des Hosts (Schluss). Ein eigenes Docker-Netz `openccu` nur für API und
  Tailscale hält Caddy, Web-App und Keycloak fern. Die API bleibt zusätzlich im bisherigen Netz.
- Das Volume ist nötig, sonst erscheint der Container nach jedem Neuanlegen als
  [neues Gerät](https://tailscale.com/docs/features/containers/docker/docker-params#ts_state_dir).
- Ausweichlösung ohne Proxy: `TS_TAILNET_TARGET_IP` leitet alles an die OpenCCU weiter, braucht aber den Kernel-Modus mit
  `/dev/net/tun` und zusätzlichen Rechten.
- Rückkanal: `TS_SERVE_CONFIG` kann TCP-Ports aus dem Tailscale-Netz annehmen. Die Dokumentation nennt als Ziel nur
  Dienste auf demselben Gerät. Ob ein anderer Container als Ziel geht, ist zu testen.

**Auf dem Host:** Mit Tailscale oder WireGuard auf dem VPS erreichen Container die OpenCCU über das Routing des Hosts,
dann aber alle Container, sofern keine Firewallregel sie trennt (Schluss). Für WireGuard ist das der einfachste Weg. Für
den Rückkanal müsste ein API-Port nur auf der VPN-Adresse veröffentlicht werden.

### 5. Betrieb, Abhängigkeit und Datenschutz

**Nach Stromausfall im Gemeindehaus:**

- OpenCCU startet Tailscale beim Hochfahren, überwacht es und startet es bei Bedarf neu. Fällt die Schnittstelle aus,
  meldet sie `WatchDog: tailscale0-down`. Der Container startet mit `--restart always` von selbst.
- Ob Tailscale sich von selbst verbindet, wenn der Router langsamer startet als der Raspberry Pi, ist zu erwarten, aber
  nicht belegt. Das gehört in den Test von #147.
- WireGuard lässt sich über `wg-quick` als Systemdienst starten und braucht nur den VPS.

**Ausfall von Tailscale:** Bestehende Verbindungen
[laufen meist weiter](https://tailscale.com/docs/reference/coordination-server-down). Ein Gerät, das währenddessen neu
startet, kommt ohne Zwischenspeicher nicht ins Netz. Dagegen gibt es seit Client 1.104 das
[Netmap-Caching](https://tailscale.com/docs/reference/client-side-netmap-caching), das man in den Regeln einschalten muss
(`cache-network-maps`). Eine Garantie gibt Tailscale dafür nicht. Tarife kann der Anbieter
[jederzeit ändern](https://tailscale.com/terms). Ein Wechsel auf WireGuard bliebe möglich, weil Nehemia nur eine Adresse
und gegebenenfalls einen Proxy kennt.

**Datenschutz:**

- Inhalte sieht Tailscale nicht, auch nicht bei Umleitung über
  [Relay-Server](https://tailscale.com/docs/reference/derp-servers). Die privaten Schlüssel bleiben auf den Geräten.
- Tailscale verarbeitet laut [Datenschutzerklärung](https://tailscale.com/privacy-policy) Gerätename, Betriebssystem,
  IP-Adressen, öffentliche Schlüssel und Verbindungsstatistiken, unter anderem in Kanada, Deutschland, den USA und
  Großbritannien. Dazu kommen die Konten der Verwalter.
- Das Protokollieren beim Anbieter lässt sich [je Gerät abschalten](https://tailscale.com/docs/features/logging)
  (`TS_NO_LOGS_NO_SUPPORT=true`), dann ohne vollen Support.
- Der [Auftragsverarbeitungsvertrag](https://tailscale.com/dpa) ist laut [Bedingungen](https://tailscale.com/terms)
  Bestandteil bei geschäftlicher Nutzung. Bei privater Nutzung gilt nur die Datenschutzerklärung.
- Veranstaltungs- und Personendaten sollten ohnehin nicht zur OpenCCU gehen, sie braucht nur Räume und Temperaturen.

**Selbstbetrieb mit Headscale:** Headscale ersetzt den Koordinationsserver und unterstützt laut
[Funktionsliste](https://headscale.net/stable/about/features/) Tags, Grants und Subnet-Router. Es braucht einen
[öffentlichen Server mit HTTPS auf Port 443](https://headscale.net/stable/setup/requirements/), auf dem VPS also einen
weiteren Dienst hinter Caddy. In OpenCCU müsste man über die undokumentierte Datei `--login-server` setzen. Für zwei
Geräte lohnt das nicht, dann ist WireGuard einfacher.

## Offene Punkte für die Entscheidung #149

1. Ist ein weiterer Anbieter mit Sitz außerhalb der EU für die Gemeinde in Ordnung? Wenn nein: WireGuard.
2. Tarif: Tailscale fragen, ob Personal für eine Gemeinde erlaubt ist, sonst Standard mit Rabatt.
3. Wem gehört das Tailscale-Konto? Empfehlung: ein Konto der Gemeinde mit mindestens zwei Verwaltern und
   Zwei-Faktor-Anmeldung. Wiederherstellungsdaten in die KeePass-Datei.
4. Rückkanal oder regelmäßige Abfrage, abhängig von #144. Daraus folgen die Ports.
5. Soll der Zugriff von Verwaltern auf die WebUI ebenfalls über Tailscale laufen?

Im Test von #147 mitprüfen:

- [ ] Tailscale-Schalter im Docker-Container vorhanden, Anmeldung mit Tag, kein Ablauf in der Konsole
- [ ] Verbindung besteht nach Container-Update, Neustart und gezogenem Stecker, auch wenn der Router später startet
- [ ] Ein nicht freigegebener Port ist vom VPS aus gesperrt
- [ ] API-Container erreicht die OpenCCU über den Proxy
- [ ] Exit Node und Subnet-Route sind nicht freigegeben

## Nicht belegt

- Zulässigkeit des Tarifs Personal für eine Gemeinde
- AVM-Angaben nur aus Suchauszügen, Routermodell und Anschlussart unbekannt
- Verhalten von Tailscale im OpenCCU-Container auf einem Raspberry Pi 4: aus dem Quellcode abgeleitet, kein Test
- Überschreiben von `TAILSCALE_UP_ARGS`: nur im Quellcode, daher ohne Zusage für spätere Versionen
- TCP-Weiterleitung im Tailscale-Container an einen anderen Container
- Selbstständiger Verbindungsaufbau, wenn beim Start noch kein Internet da ist

## Quellen

- OpenCCU: [Repo](https://github.com/OpenCCU/OpenCCU) (Commit `60f0251`),
  [OpenCCU-Base](https://github.com/OpenCCU/OpenCCU-Base) (Commit `26b0a77`),
  [Wiki](https://github.com/OpenCCU/OpenCCU/wiki), [Release-Notizen](https://github.com/OpenCCU/OpenCCU/releases)
- eQ-3: [XML-RPC-Schnittstelle](https://www.eq-3.de/Downloads/eq3/download%20bereich/hm_web_ui_doku/HM_XmlRpc_API.pdf)
- Tailscale: [Preise](https://tailscale.com/pricing), [Bedingungen](https://tailscale.com/terms),
  [Datenschutz](https://tailscale.com/privacy-policy), [Dokumentation](https://tailscale.com/docs)
- WireGuard: [Quick Start](https://www.wireguard.com/quickstart/),
  [wg(8)](https://man7.org/linux/man-pages/man8/wg.8.html),
  [wg-quick(8)](https://man7.org/linux/man-pages/man8/wg-quick.8.html)
- [Headscale](https://headscale.net/stable/), [Ktor: Proxy im Client](https://ktor.io/docs/client-proxy.html)
