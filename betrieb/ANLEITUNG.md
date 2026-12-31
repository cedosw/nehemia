# Betrieb auf dem Server

Nehemia läuft auf einem Server mit Docker. GitHub Actions baut bei jedem Merge auf main vier private Images
(`ghcr.io/cedosw/nehemia-api`, `-web`, `-betrieb` und `-keycloak`), jeweils mit dem Commit als Version. `-keycloak` ist
Keycloak samt Login-Theme, sein Tag beginnt mit der Version von Keycloak, z. B. `26.8.4-2-<commit>`. `-betrieb` enthält
`compose.yml`, Caddy-Konfiguration, Realm-Datei, das Skript, das die Datenbanken anlegt, und zum Vergleich mit den installierten die
Skripte aus `server/`.

| Auf dem Server | Inhalt |
|---|---|
| `/etc/nehemia/nehemia.env` | alle Einstellungen und Secrets, nur für root lesbar |
| `/usr/local/sbin/nehemia-deploy` | Deployment (`server/deploy.sh`) |
| `/usr/local/sbin/nehemia-datenbank-zuruecksetzen` | leert die Datenbank von Nehemia, nur bis zum Livegang |
| `/var/lib/nehemia/stack/` | zuletzt gestartete Konfiguration |
| `/var/lib/nehemia/gesund/` | Konfiguration und Version (`version`) des letzten gesunden Deployments |
| `/var/backups/nehemia/deployment/` | die letzten fünf Dumps vor einem Deployment |

Für Befehle am laufenden Stack in einer Root-Shell (`sudo -i`) zuerst diese Funktion anlegen (z. B. in `/root/.bashrc`):

```bash
nehemia() {
    NEHEMIA_VERSION=$(cat /var/lib/nehemia/gesund/version 2>/dev/null || echo unbekannt) docker compose --project-name nehemia-produktion \
        --project-directory /var/lib/nehemia/stack --env-file /etc/nehemia/nehemia.env \
        --file /var/lib/nehemia/stack/compose.yml "$@"
}
```

Dann z. B. `nehemia ps` oder `nehemia logs --tail 100 api`. Solange noch keine Version gesund war, steht
`unbekannt` an Stelle der Version. `ps` und `logs` gehen damit, `up` nicht.

## Server einrichten

Vorausgesetzt sind ein Server, auf dem die Installation alles löschen darf, und ein DNS-Eintrag für den Hostnamen
(`nehemia.example.org`), der auf den Server zeigt. Passwörter und Schlüssel kommen in eine eigene KeePass-Datei für
Nehemia. `<nutzer>` steht für den eigenen persönlichen Nutzer auf dem Server, `<ip>` für dessen Adresse.

Auf dem eigenen Rechner einen SSH-Schlüssel mit Passphrase erzeugen. Der Schlüssel für das Deployment ist ein anderer
(Schritt 4).

```bash
ssh-keygen -t ed25519 -f ~/.ssh/nehemia -C nehemia-server
```

Debian 13 minimal installieren und dabei `~/.ssh/nehemia.pub` für root hinterlegen, z. B. in der Verwaltungsoberfläche
des Anbieters.

### 1. Persönlicher Nutzer und SSH

Als root anmelden (`ssh -i ~/.ssh/nehemia root@<ip>`):

```bash
apt update && apt full-upgrade -y
apt install -y sudo curl ca-certificates ufw unattended-upgrades
timedatectl set-timezone Europe/Berlin
hostnamectl set-hostname nehemia
grep -qw nehemia /etc/hosts || echo '127.0.1.1 nehemia' >> /etc/hosts

adduser <nutzer>
usermod -aG sudo <nutzer>
install -d -m 700 -o <nutzer> -g <nutzer> /home/<nutzer>/.ssh
install -m 600 -o <nutzer> -g <nutzer> /root/.ssh/authorized_keys /home/<nutzer>/.ssh/authorized_keys
```

Auf dem eigenen Rechner in `~/.ssh/config` eintragen. Ab hier heißt der Server dort `nehemia`:

```
Host nehemia
  HostName <ip>
  User <nutzer>
  IdentityFile ~/.ssh/nehemia
  IdentitiesOnly yes
```

Die Root-Sitzung offen lassen und in einem zweiten Terminal prüfen. Erst weitermachen, wenn `root` erscheint:

```bash
ssh -t nehemia sudo whoami
```

Dann mit `ssh nehemia` anmelden und die Anmeldung als root und mit Passwort abschalten:

```bash
sudo tee /etc/ssh/sshd_config.d/00-nehemia.conf >/dev/null <<'CONF'
PermitRootLogin no
PasswordAuthentication no
KbdInteractiveAuthentication no
CONF
sudo /usr/sbin/sshd -t && sudo systemctl reload ssh
sudo /usr/sbin/sshd -T | grep -Ei '^(permitrootlogin|passwordauthentication|kbdinteractiveauthentication) '
```

Alle drei Zeilen müssen `no` zeigen. Erst nach einer neuen erfolgreichen Anmeldung mit `ssh nehemia` die Root-Sitzung
schließen. Wer sich aussperrt, kommt über die Konsole des Anbieters wieder hinein. Eine Root-Shell gibt es ab jetzt mit
`sudo -i`.

### 2. Firewall und automatische Sicherheitsupdates

```bash
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow 22/tcp
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw allow 443/udp
sudo ufw enable
sudo ufw status verbose
```

Von Docker veröffentlichte Ports gehen an ufw vorbei. Die Compose-Datei veröffentlicht nur 80 und 443 nach außen, die
Admin-Konsole von Keycloak (8181) nur auf dem Server selbst. Hat der Anbieter eine eigene Firewall, müssen dort dieselben
Ports eingehend offen sein.

```bash
sudo tee /etc/apt/apt.conf.d/20auto-upgrades >/dev/null <<'CONF'
APT::Periodic::Update-Package-Lists "1";
APT::Periodic::Unattended-Upgrade "1";
CONF
sudo tee /etc/apt/apt.conf.d/52nehemia >/dev/null <<'CONF'
Unattended-Upgrade::Automatic-Reboot "true";
Unattended-Upgrade::Automatic-Reboot-Time "04:00";
CONF
sudo unattended-upgrade --dry-run --debug | tail -5
```

Verlangt ein Update einen Neustart, passiert er um 4 Uhr. Docker wird so nicht aktualisiert, dafür ab und zu
`sudo apt update && sudo apt upgrade`.

### 3. Docker

Aus der Paketquelle von Docker, wie unter https://docs.docker.com/engine/install/debian/ (mindestens Engine 25):

```bash
sudo install -m 0755 -d /etc/apt/keyrings
sudo curl -fsSL https://download.docker.com/linux/debian/gpg -o /etc/apt/keyrings/docker.asc
sudo chmod a+r /etc/apt/keyrings/docker.asc
sudo tee /etc/apt/sources.list.d/docker.sources >/dev/null <<CONF
Types: deb
URIs: https://download.docker.com/linux/debian
Suites: $(. /etc/os-release && echo "$VERSION_CODENAME")
Components: stable
Architectures: $(dpkg --print-architecture)
Signed-By: /etc/apt/keyrings/docker.asc
CONF
sudo apt update
sudo apt install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
sudo docker run --rm hello-world
sudo docker compose version
```

Den persönlichen Nutzer nicht in die Gruppe `docker` aufnehmen, das wäre root ohne Passwort.

### 4. Nutzer für das Deployment

GitHub meldet sich als `deploy` an. Der Nutzer hat kein Passwort, ist nicht in der Gruppe `docker` und darf per `sudo`
nur das Deployment-Skript starten.

```bash
sudo useradd --create-home --shell /bin/bash deploy
echo 'deploy ALL=(root) NOPASSWD: /usr/local/sbin/nehemia-deploy' | sudo tee /etc/sudoers.d/nehemia >/dev/null
sudo chmod 440 /etc/sudoers.d/nehemia
sudo visudo --check
```

Auf dem eigenen Rechner ein Schlüsselpaar nur für das Deployment erzeugen, ohne Passphrase:

```bash
ssh-keygen -t ed25519 -N '' -C nehemia-deployment -f nehemia-deployment
```

Den öffentlichen Schlüssel auf dem Server mit erzwungenem Befehl hinterlegen. Alles steht in **einer** Zeile, am Ende
folgt der Inhalt von `nehemia-deployment.pub`:

```bash
sudo install -d -m 700 -o deploy -g deploy /home/deploy/.ssh
sudo tee /home/deploy/.ssh/authorized_keys >/dev/null <<'KEY'
restrict,command="sudo /usr/local/sbin/nehemia-deploy \"$SSH_ORIGINAL_COMMAND\"" ssh-ed25519 AAAA... nehemia-deployment
KEY
sudo chown deploy:deploy /home/deploy/.ssh/authorized_keys
sudo chmod 600 /home/deploy/.ssh/authorized_keys
```

### 5. Skripte installieren

Aus einem Checkout des Repos auf dem eigenen Rechner:

```bash
scp betrieb/server/deploy.sh betrieb/server/datenbank-zuruecksetzen.sh nehemia:
ssh -t nehemia 'sudo install -m 755 deploy.sh /usr/local/sbin/nehemia-deploy &&
    sudo install -m 755 datenbank-zuruecksetzen.sh /usr/local/sbin/nehemia-datenbank-zuruecksetzen &&
    rm deploy.sh datenbank-zuruecksetzen.sh'
```

Die Skripte ersetzen sich nicht mit dem Deployment. Ändert sich etwas unter `betrieb/server/`, installiert man sie neu.
Weicht das installierte `nehemia-deploy` von der Fassung der deployten Version ab, warnt der Workflow „deployment“ und
deployt trotzdem. Beim Deployment einer älteren Version kann die Warnung auch heißen, dass das installierte Skript neuer
ist, dann ist nichts zu tun.

**Mit dem Login-Theme von Keycloak neu installieren, am besten vor dessen Merge.** Ein älteres `nehemia-deploy` kennt das
eigene Image von Keycloak nicht: Nach einer gescheiterten Version geht es nicht mehr von selbst zurück, alte Images von
Keycloak räumt es nicht auf, und scheitert beim ersten Versuch erst der Abruf dieses Images, meldet sich die
Wiederholung nicht mehr an der Registry an.

### 6. Umgebungsdatei

Nur beim ersten Mal, sonst sind die eingetragenen Werte weg: die noch leere Vorlage auf den Server
kopieren, nur für root lesbar ablegen und die Kopie im Home entfernen:

```bash
scp betrieb/.env.example nehemia:nehemia.env
ssh -t nehemia 'sudo install -D -m 600 -o root -g root nehemia.env /etc/nehemia/nehemia.env && rm nehemia.env'
```

Ausgefüllt wird sie erst dort, mit `sudoedit /etc/nehemia/nehemia.env`. So liegen die Secrets nie in einer Datei, die
andere lesen können. `NEHEMIA_VERSION` bleibt leer (setzt das Skript), `COMPOSE_FILE` bleibt auskommentiert.

Die Werte auch in die KeePass-Datei für Nehemia eintragen. Braucht eine neue Version eine neue Variable, trägt man sie
**vor** dem Merge ein. Fehlt sie, bricht das Deployment ab, bevor sich etwas ändert.

### 7. Secrets in GitHub

Unter Settings, Secrets and variables, Actions drei Repository-Secrets anlegen:

| Secret | Inhalt |
|---|---|
| `DEPLOY_SSH_KEY` | Inhalt der Datei `nehemia-deployment` (privater Schlüssel) |
| `DEPLOY_HOST` | Hostname des Servers |
| `DEPLOY_HOST_KEY` | Ausgabe von `cut -d' ' -f1,2 /etc/ssh/ssh_host_ed25519_key.pub` auf dem Server |

Danach die Datei `nehemia-deployment` in die KeePass-Datei übernehmen und vom Rechner löschen. Solange die drei Secrets
fehlen, baut der Workflow nur die Images und warnt, statt zu deployen.

Für die Registry braucht es nichts: Der Workflow reicht sein kurzlebiges `GITHUB_TOKEN` über die Standardeingabe an das
Skript weiter, auf dem Server bleibt kein Zugang. Die Images sind privat, weil das Repo privat ist. Zu sehen ist das
unter „Packages“ in GitHub.

### 8. Erster Start

Vorher sollte das Postfach für Nehemia eingerichtet sein
([#47](https://github.com/cedosw/nehemia/issues/47)) und in der Umgebungsdatei stehen. Keycloak übernimmt die
SMTP-Werte nur beim ersten Import des Realms. Spätere Änderungen muss man zusätzlich in Keycloak nachziehen
([E-Mail-Versand ändern](#e-mail-versand-ändern)). Dasselbe gilt für den Namen der Gemeinde
([Name der Gemeinde ändern](#name-der-gemeinde-ändern)).

In GitHub unter Actions den Workflow „deployment“ öffnen, „Run workflow“ wählen und die vollständige Kennung eines
Commits auf main angeben, dessen Images gebaut sind (`git rev-parse origin/main`). Der erste Start dauert einige Minuten,
weil Keycloak seine Datenbank anlegt und den Realm importiert.

### 9. Erstes Konto in Keycloak

```bash
ssh -L 8181:localhost:8181 nehemia
```

Dann http://localhost:8181/auth/admin/ öffnen und mit `KEYCLOAK_ADMIN_USERNAME` und `KEYCLOAK_ADMIN_PASSWORD` anmelden.

1. Im Realm `master` einen dauerhaften Admin anlegen (Users, Add user, Passwort unter Credentials, Rolle `admin` unter
   Role mapping), damit anmelden und dort das vorläufige Konto `KEYCLOAK_ADMIN_USERNAME` löschen. Die beiden Variablen
   bleiben in der Umgebungsdatei, ohne sie startet der Stack nicht.
2. Im Realm `nehemia` das Konto mit der E-Mail-Adresse aus `NEHEMIA_ADMIN_EMAIL` anlegen, „Email verified“ einschalten
   und unter Credentials ein Passwort setzen.
3. Unter `https://<hostname>` anmelden.

## Weiteren Kontozugang anlegen

Für weitere Admins und Planer, nur als Admin in der Web-App:

1. Die Person mit ihrer E-Mail-Adresse anlegen, falls es sie noch nicht gibt.
2. Auf der Seite der Person unter „Zugang“ „Nehemia verwalten“ oder „{Bereich} planen“ einschalten und speichern.
3. „Anmeldung einrichten“ wählen und der Person die Anmelde-Adresse und das vorläufige Passwort mitteilen. Das Passwort
   ist nur jetzt zu sehen.
4. Die Person meldet sich unter `https://<hostname>` an und vergibt dabei ihr eigenes Passwort.

Ging das Passwort verloren oder ist es vergessen, vergibt „Neues vorläufiges Passwort“ an derselben Stelle ein neues und
beendet die Sitzungen der Person. Ein zweiter Faktor bleibt bestehen.

Wurde das Konto in Keycloak gelöscht, meldet „Neues vorläufiges Passwort“, dass es die Anmeldung nicht mehr gibt.
Danach richtet „Anmeldung einrichten“ an derselben Stelle eine neue ein. Ein in Keycloak deaktiviertes Konto aktiviert
Nehemia nicht: Zuerst in der Admin-Konsole bei dem Konto „Enabled“ einschalten.

**Ausweg über die Admin-Konsole**, z. B. wenn die API Keycloak nicht erreicht oder der einzige Admin sein Passwort
vergessen hat: SSH-Tunnel wie unter „Erstes Konto in Keycloak“, im Realm `nehemia` ein Konto mit der Anmelde-Adresse
anlegen (oder das vorhandene öffnen), „Email verified“ einschalten und unter Credentials ein vorläufiges Passwort setzen
(„Temporary“ eingeschaltet). Gebunden wird ein neues Konto bei der ersten Anmeldung.

## Client nehemia-api in einem bestehenden Realm einrichten

Die API richtet Konten über den Client `nehemia-api` ein und darf dafür Passwörter im Realm `nehemia` zurücksetzen. Dort
deshalb keinem Konto Verwaltungsrechte für Keycloak geben, die gehören in den Realm `master`. Ein neuer Server bekommt
den Client mit dem Import des Realms. Gibt es den Realm `nehemia` schon, richtet man ihn einmalig von Hand ein, und zwar
**vor** dem Merge der Version, die ihn braucht.
Ohne `NEHEMIA_KEYCLOAK_CLIENT_SECRET` in der Umgebungsdatei bricht deren Deployment ab.

SSH-Tunnel und Admin-Konsole wie unter „Erstes Konto in Keycloak“, Realm `nehemia` wählen. Unter „Realm settings“,
Reiter „Login“ soll „Email as username“ eingeschaltet sein, wie beim Import eines neuen Realms. Dann:

1. „Clients“, „Create client“: Client ID `nehemia-api`, „Next“, „Client authentication“ einschalten, unter
   „Authentication flow“ nur „Service accounts roles“ angehakt lassen („Standard flow“ und „Direct access grants“ aus),
   speichern.
2. Reiter „Service accounts roles“, „Assign role“, bei den Client-Rollen `manage-users` von `realm-management` zuweisen.
   Keine weiteren Rollen.
3. Reiter „Client scopes“, „Add client scope“: `kc-admin-api` als **Default** hinzufügen. Ohne diesen Scope lehnt
   Keycloak jeden Aufruf der API ab.
4. Reiter „Client scopes“, `nehemia-api-dedicated`, Reiter „Scope“: „Full scope allowed“ ausschalten, dann mit „Assign
   role“ `manage-users` von `realm-management` zuweisen.
5. Reiter „Credentials“: „Client Secret“ kopieren, mit `sudoedit /etc/nehemia/nehemia.env` als
   `NEHEMIA_KEYCLOAK_CLIENT_SECRET` eintragen und in die KeePass-Datei für Nehemia übernehmen.

Nach dem Deployment mit „Anmeldung einrichten“ prüfen. Meldet die Web-App, der Anmeldedienst sei nicht erreichbar, nennt
`nehemia logs --tail 100 api` den abgelehnten Aufruf. Wird das Secret in der Admin-Konsole neu erzeugt, die Umgebungsdatei
nachziehen und `nehemia up --detach --no-build --wait` ausführen.

## Deployment

Bis zum Livegang deployt jeder Merge auf main von selbst, sobald die Prüfungen `api`, `ts` und `betrieb` grün sind. Je Prüfung
zählt der jüngste Lauf auf main bis zu diesem Commit, denn ein Merge, den der Pfadfilter ausschließt, enthält den zuletzt
geprüften Code. Für `betrieb` gilt das nur für die Konfiguration und den Bau der Images: Den Stack startet die Prüfung
nicht bei jeder Änderung am Code von API und Web-App. Lief eine Prüfung bis dahin nie, steht sie nicht im Weg.

Scheitert `betrieb` an Code unter `api/` oder `apps/web/`, startet die Korrektur die Prüfung nicht, und der rote Lauf
sperrt weiter. Dann `gh workflow run betrieb.yml --ref main` ausführen und nach dem grünen Lauf das abgelehnte Deployment
mit `gh run rerun <id>` neu starten. Ist main inzwischen weiter, stattdessen den neuen Stand von Hand deployen.

Von Hand geht es jederzeit über Actions, „deployment“, „Run workflow“ mit der Kennung eines Commits, auch für eine
ältere Version. Es läuft immer nur ein Deployment. Ein Start von Hand, der noch wartet, wird durch einen neuen Merge
abgebrochen und lässt sich danach wiederholen.

Zum Livegang entfernt man in `.github/workflows/deployment.yml` beim Job `freigabe` die Zeile mit `'push'`. Die Images
werden dann weiter bei jedem Merge gebaut.

Das Skript auf dem Server holt die Images, sichert beide Datenbanken und startet die neue Version. Gesund ist sie, wenn
alle Dienste gesund sind und über `https://<hostname>` mit gültigem Zertifikat die Web-App, die API unter `/api/v1` und
der Realm `nehemia` antworten. Dafür hat sie drei Minuten Zeit, beim ersten Start holt Caddy in dieser Zeit das
Zertifikat. Das Skript prüft vom Server aus. Ob der Server von außen erreichbar ist, etwa an einer Firewall des
Anbieters vorbei, zeigt das nicht.

Scheitert eine neue Version, geht das Skript von selbst auf die vorige zurück, solange beide dieselben Versionsnummern
von Keycloak und Postgres haben. Ein neues Login-Theme steht dem nicht im Weg.

Eine Version mit älterem Keycloak oder Postgres als die zuletzt gestartete lehnt das Skript ab, bevor es etwas ändert,
auch beim Start von Hand über GitHub.

Jeder Dienst behält höchstens fünf Logdateien zu 10 MB (`compose.yml`), ältere Zeilen sind dann weg.

## Rückweg

Befehle auf dem Server laufen in einer Root-Shell (`sudo -i`) mit der Funktion `nehemia` von oben.

**Die neue Version wird nicht gesund:** Das Skript startet die vorige Version samt Konfiguration und der Workflow
schlägt fehl. Die Ursache steht meist in `nehemia logs api`. Datenbankmigrationen der neuen Version bleiben bestehen.

**Fehler erst später bemerkt:** Die vorige Version von Hand über den Workflow deployen. Enthält sie ein älteres Keycloak
oder Postgres, lehnt das Skript sie ab, dann gilt „Zurück auf ein älteres Keycloak oder Postgres“.

**Abbruch wegen geänderter Version von Keycloak oder Postgres:** Deren Daten können schon umgestellt sein, deshalb
bleibt die neue Version stehen. Zuerst den Dump von vor dem Upgrade wegsichern (siehe unten). Dann die Logs ansehen
(`docker compose ls`, `docker logs nehemia-produktion-keycloak-1`) und entweder den Fehler mit einem neuen Merge
beheben, oder auf die alte Version zurückgehen.

**Dump von vor dem Upgrade wegsichern:** Jedes Deployment sichert vor dem Start, auch ein scheiterndes, und nur fünf
Dumps bleiben. Nach fünf weiteren Versuchen ist der letzte Stand vor dem Upgrade weg. Gebraucht wird der Dump von
unmittelbar vor dem ersten Deployment der neuen Version, nicht der neueste. Seinen Ordner nennt das Log des Workflows
„deployment“ dieses ersten Laufs („Datenbanken gesichert in …“). In einer Root-Shell:

```bash
mkdir -p /root/vor-upgrade
cp -a /var/backups/nehemia/deployment/<Zeitpunkt> /root/vor-upgrade/
```

`/root/vor-upgrade` erst löschen, wenn sicher nicht mehr auf die alte Version zurückgegangen wird.

**Zurück auf ein älteres Keycloak oder Postgres:** Bis zum Ende des Rückwegs wird nichts auf main gemergt, und kein
Deployment läuft oder wartet. Sonst bringt das nächste Deployment die neue Version zurück, auch zwischen Einspielen
und Übersteuerung, denn eine neuere Version nimmt das Skript an. Danach ist der erste Merge auf main der, der das
Anheben der Version zurücknimmt.

1. Den Dump von vor dem Upgrade wegsichern (oben).
2. Ihn von dort einspielen: wie unter „Dump einspielen“, mit `dump=/root/vor-upgrade/<Zeitpunkt>` und **ohne** den
   letzten Befehl `nehemia up`, sonst stellt das neue Keycloak die Daten sofort wieder um. Alles seit diesem Dump ist
   verloren.
3. In der Root-Shell die alte Version mit der Übersteuerung deployen:

```bash
/usr/local/sbin/nehemia-deploy --aeltere-version-erlauben <commit>
```

Über den Schlüssel von GitHub geht die Übersteuerung nicht. Liegen die Images der alten Version nicht mehr auf dem Server
(aufbewahrt werden die der laufenden und der vorigen gesunden Version), erwartet das Skript auf der Standardeingabe ein
Token mit dem Recht `read:packages`:
`/usr/local/sbin/nehemia-deploy --aeltere-version-erlauben <commit> < token-datei`, die Datei danach löschen.

**Zurück auf eine ältere große Postgres-Version** (z. B. von 19 auf 18): Die alte Version kann die vorhandenen Daten
nicht lesen, und dass sie einen Dump der neuen einspielen kann, garantiert Postgres nicht. Statt der drei Schritte oben
gilt deshalb Folgendes, ebenfalls ohne Merges auf main. **Alles seit dem Dump von vor dem Upgrade ist verloren.**

1. Diesen Dump wegsichern (oben), falls er noch nicht unter `/root/vor-upgrade` liegt. Die neueren Dumps unter
   `/var/backups` nicht verwenden. Gibt es den Dump von vor dem Upgrade nicht mehr, gibt es diesen Rückweg nicht.
2. Prüfen, dass die alte Version beide Dateien lesen kann. Erst weitermachen, wenn beide als lesbar gemeldet werden:

```bash
dump=/root/vor-upgrade/<Zeitpunkt>
for db in nehemia keycloak; do
    docker run --rm -i postgres:<alte Version> pg_restore --file=/dev/null < "$dump/$db.dump" && echo "$db lesbar"
done
```

3. Die Daten der neuen Version entfernen: `nehemia down` und `docker volume rm nehemia-produktion_postgres_data`
4. Die alte Version wie oben mit der Übersteuerung deployen. Postgres beginnt leer.
5. Den geprüften Dump wie unter „Dump einspielen“ einspielen, mit allen Befehlen, und die Anmeldung prüfen.

**Postgres startet nach einem Abbruch nicht mehr:** Dann scheitert jedes weitere Deployment schon beim Sichern, auch ein
Revert, weil das Skript dafür die zuletzt gestartete Konfiguration nimmt. Die letzte gesunde zurückkopieren und danach
erneut deployen: `cp -R /var/lib/nehemia/gesund/. /var/lib/nehemia/stack/`. Damit vergisst das Skript, dass eine neuere
Version gestartet wurde. Deshalb nur, wenn weder Keycloak noch Postgres
in einer neueren Version mit den Daten gelaufen sind.

**Migration scheitert an Testdaten (nur bis zum Livegang):** Die alte Version läuft weiter. Auf dem Server
`sudo nehemia-datenbank-zuruecksetzen` ausführen und mit `nehemia` bestätigen. Das leert nur die Datenbank von
Nehemia, Keycloak bleibt. Danach das Deployment neu starten. Das Skript entfällt vor dem Livegang.

## Dump einspielen

Die Dumps liegen unter `/var/backups/nehemia/deployment/<Zeitpunkt in UTC>/`. Es wird alles ersetzt, was seit dem Dump
dazukam. In einer Root-Shell mit der Funktion `nehemia`:

```bash
dump=/var/backups/nehemia/deployment/<Zeitpunkt>
nehemia stop web api keycloak
for db in nehemia keycloak; do
    nehemia exec -T db psql --username=postgres --dbname=postgres --set=ON_ERROR_STOP=1 \
        -c "DROP DATABASE IF EXISTS $db WITH (FORCE)" -c "CREATE DATABASE $db OWNER $db" \
        -c "REVOKE CONNECT ON DATABASE $db FROM PUBLIC" </dev/null
    nehemia exec -T db pg_restore --username=postgres --dbname="$db" --exit-on-error < "$dump/$db.dump"
done
nehemia up --detach --no-build --wait
```

Soll nur eine Datenbank zurück, die Schleife nur über diese laufen lassen.

## Realm ändern

`keycloak/nehemia-realm.json` wird nur importiert, solange es den Realm noch nicht gibt. Änderungen deshalb zuerst in der
Admin-Konsole machen (SSH-Tunnel wie oben), danach in `betrieb/keycloak/nehemia-realm.json` per PR nachtragen, ohne
Konten und mit Platzhaltern wie `${NEHEMIA_HOST}` statt fester Werte und Secrets. Betrifft die Änderung auch die
Entwicklung, gehört sie ebenso in `keycloak/nehemia-realm.json`.

## Anmeldeseite auf einem vorhandenen Server einschalten

Einmalig nötig, wenn der Realm `nehemia` schon vor dem Login-Theme importiert war, weil der Import ihn nicht ändert. Das
Theme selbst kommt mit dem Deployment, die Skripte dafür sind vorher neu zu installieren (Abschnitt „Skripte
installieren“).

1. SSH-Tunnel wie unter „Erstes Konto in Keycloak“, in der Admin-Konsole den Realm `nehemia` wählen.
2. Unter „Realm settings“, Reiter „Themes“, bei „Login theme“ `nehemia` wählen und speichern.
3. Reiter „Localization“: „Internationalization“ einschalten, als unterstützte Sprache nur „Deutsch“ und als
   Standardsprache „Deutsch“ wählen, speichern.
4. Unter „Clients“ `nehemia-web` öffnen, bei „Home URL“ `https://<hostname>` eintragen und speichern. Ohne sie fehlt
   auf der Fehlerseite der Link „Zurück zu Nehemia“.
5. Unter `https://<hostname>` anmelden: Die Seite ist auf Deutsch und zeigt das Tor.

Nach dem Rückweg auf eine Version ohne Theme bleibt die Einstellung im Realm stehen: Keycloak zeigt dann seine
mitgelieferte Anmeldeseite und vermerkt das fehlende Theme im Log. Die Anmeldung funktioniert weiter.

## E-Mail-Versand ändern

Die API liest die SMTP-Werte bei jedem Start aus der Umgebungsdatei, Keycloak (Passwort-Reset) nur beim ersten Import
des Realms. Ändern sich Server, Port, Benutzer, Passwort oder Absender:

1. Werte in `/etc/nehemia/nehemia.env` ändern und in die KeePass-Datei eintragen.
2. In einer Root-Shell mit der Funktion `nehemia`: `nehemia up --detach --no-build --wait`
3. SSH-Tunnel wie unter „Erstes Konto in Keycloak“, in der Admin-Konsole den Realm `nehemia` wählen, unter „Realm
   settings“ den Reiter „Email“ öffnen und dieselben Werte eintragen (Host, Port, From, StartTLS, Authentication mit
   Benutzer und Passwort), speichern.
4. „Test connection“ verschickt eine Testmail an die Adresse des angemeldeten Admins. Hat er keine, zuerst unter Users
   im Realm `master` eine eintragen. Die Mail muss ankommen.

## Name der Gemeinde ändern

Die Anmeldeseite zeigt unter der Wortmarke den Anzeigenamen des Realms. Beim ersten Import kommt er aus
`NEHEMIA_GEMEINDE_NAME`, danach ändert ihn das Deployment nicht mehr:

1. SSH-Tunnel wie unter „Erstes Konto in Keycloak“, in der Admin-Konsole den Realm `nehemia` wählen.
2. Unter „Realm settings“, Reiter „General“, bei „Display name“ den Namen eintragen und speichern. Ohne Namen entfällt
   die Zeile.
3. Den Namen auch in `/etc/nehemia/nehemia.env` eintragen, damit ein neu aufgesetzter Server ihn übernimmt. Das
   Kalenderabo nimmt seinen Namen von dort, er ändert sich mit dem nächsten Deployment.

## Große Postgres-Version anheben

Kleine Versionen schlägt Dependabot vor, sie laufen über das normale Deployment. Eine große Version (z. B. 18 auf 19)
kann die vorhandenen Daten nicht lesen und startet damit nicht. Das geht deshalb mit angekündigtem Ausfall,
auf dem Server in einer Root-Shell mit der Funktion `nehemia`:

1. Die Version per PR in `betrieb/compose.yml` und `docker-compose.yml` anheben und mergen. Das Deployment sichert beide
   Datenbanken noch mit der alten Version, scheitert dann am Start und bricht ohne Rückweg ab. Ab hier steht Nehemia.
2. Auf dem Server den Dump dieses Deployments wegsichern wie unter „Dump von vor dem Upgrade wegsichern“.
3. Prüfen, dass beide Dateien nicht leer sind, dann die alten Daten entfernen:
   `nehemia down` und `docker volume rm nehemia-produktion_postgres_data`
4. Denselben Commit über den Workflow erneut deployen. Postgres beginnt leer.
5. Den Dump aus `/root/vor-upgrade/<Zeitpunkt>` wie oben einspielen und die Anmeldung prüfen.
6. Ist alles da und soll nicht mehr auf die alte große Version zurückgegangen werden, `/root/vor-upgrade` löschen.
