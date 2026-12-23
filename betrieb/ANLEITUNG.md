# Betrieb auf dem Server

Nehemia läuft auf einem Server mit Docker. GitHub Actions baut bei jedem Merge auf main drei private Images
(`ghcr.io/cedosw/nehemia-api`, `-web` und `-betrieb`), jeweils mit dem Commit als Version. `-betrieb` enthält
`compose.yml`, Caddy-Konfiguration, Realm-Datei und das Skript, das die Datenbanken anlegt.

| Auf dem Server | Inhalt |
|---|---|
| `/etc/nehemia/nehemia.env` | alle Einstellungen und Secrets, nur für root lesbar |
| `/usr/local/sbin/nehemia-deploy` | Deployment (`server/deploy.sh`) |
| `/usr/local/sbin/nehemia-datenbank-zuruecksetzen` | leert die Datenbank von Nehemia, nur bis zum Livegang |
| `/var/lib/nehemia/stack/` | zuletzt gestartete Konfiguration |
| `/var/lib/nehemia/gesund/` | Konfiguration und Version (`version`) des letzten gesunden Deployments |
| `/var/backups/nehemia/deployment/` | die letzten fünf Dumps vor einem Deployment |

Für Befehle am laufenden Stack in einer root-Shell zuerst diese Funktion anlegen (z. B. in `/root/.bashrc`):

```bash
nehemia() {
    NEHEMIA_VERSION=$(cat /var/lib/nehemia/gesund/version) docker compose --project-name nehemia-produktion \
        --project-directory /var/lib/nehemia/stack --env-file /etc/nehemia/nehemia.env \
        --file /var/lib/nehemia/stack/compose.yml "$@"
}
```

Dann z. B. `nehemia ps` oder `nehemia logs --tail 100 api`.

## Server einrichten

Vorausgesetzt ist ein frisches Debian oder Ubuntu, auf das man als root per SSH kommt, und ein DNS-Eintrag für den
Hostnamen (`nehemia.feg-sb.de`), der auf den Server zeigt.

### 1. SSH absichern

Den eigenen öffentlichen Schlüssel für root hinterlegen (`ssh-copy-id root@<server>`), prüfen, dass die Anmeldung damit
klappt, und Passwörter abschalten:

```bash
cat > /etc/ssh/sshd_config.d/00-nehemia.conf <<'CONF'
PasswordAuthentication no
KbdInteractiveAuthentication no
PermitRootLogin prohibit-password
CONF
systemctl reload ssh
```

### 2. Firewall und automatische Sicherheitsupdates

```bash
apt update && apt upgrade -y
apt install -y ufw unattended-upgrades
ufw allow 22/tcp
ufw allow 80/tcp
ufw allow 443/tcp
ufw allow 443/udp
ufw enable
dpkg-reconfigure -plow unattended-upgrades    # mit "Ja" bestätigen
```

Von Docker veröffentlichte Ports gehen an ufw vorbei. Die Compose-Datei veröffentlicht nur 80 und 443 nach außen, die
Admin-Konsole von Keycloak (8181) nur auf dem Server selbst.

### 3. Docker

Docker Engine und Compose-Plugin aus der Paketquelle von Docker installieren, nach der Anleitung unter
https://docs.docker.com/engine/install/ (mindestens Engine 25). Danach `docker compose version` prüfen.

### 4. Nutzer für das Deployment

GitHub meldet sich als `deploy` an. Der Nutzer hat kein Passwort, ist nicht in der Gruppe `docker` und darf per `sudo`
nur das Deployment-Skript starten.

```bash
useradd --create-home --shell /bin/bash deploy
echo 'deploy ALL=(root) NOPASSWD: /usr/local/sbin/nehemia-deploy' > /etc/sudoers.d/nehemia
chmod 440 /etc/sudoers.d/nehemia
visudo --check
```

Auf dem eigenen Rechner ein Schlüsselpaar nur für das Deployment erzeugen, ohne Passphrase:

```bash
ssh-keygen -t ed25519 -N '' -C nehemia-deployment -f nehemia-deployment
```

Den öffentlichen Schlüssel auf dem Server mit erzwungenem Befehl hinterlegen. Alles steht in **einer** Zeile, am Ende
folgt der Inhalt von `nehemia-deployment.pub`:

```bash
install -d -m 700 -o deploy -g deploy /home/deploy/.ssh
cat > /home/deploy/.ssh/authorized_keys <<'KEY'
restrict,command="sudo /usr/local/sbin/nehemia-deploy \"$SSH_ORIGINAL_COMMAND\"" ssh-ed25519 AAAA... nehemia-deployment
KEY
chown deploy:deploy /home/deploy/.ssh/authorized_keys
chmod 600 /home/deploy/.ssh/authorized_keys
```

### 5. Skripte installieren

Aus einem Checkout des Repos auf dem eigenen Rechner:

```bash
scp betrieb/server/deploy.sh root@<server>:/usr/local/sbin/nehemia-deploy
scp betrieb/server/datenbank-zuruecksetzen.sh root@<server>:/usr/local/sbin/nehemia-datenbank-zuruecksetzen
ssh root@<server> chmod 755 /usr/local/sbin/nehemia-deploy /usr/local/sbin/nehemia-datenbank-zuruecksetzen
```

Die Skripte kommen nicht mit dem Deployment. Ändert sich etwas unter `betrieb/server/`, installiert man sie neu.

### 6. Umgebungsdatei

`betrieb/.env.example` als `/etc/nehemia/nehemia.env` auf den Server kopieren und ausfüllen. `NEHEMIA_VERSION` bleibt
leer (setzt das Skript), `COMPOSE_FILE` bleibt auskommentiert.

```bash
ssh root@<server> mkdir -p /etc/nehemia
scp betrieb/.env.example root@<server>:/etc/nehemia/nehemia.env
ssh root@<server> chmod 600 /etc/nehemia/nehemia.env
```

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

In GitHub unter Actions den Workflow „deployment“ öffnen, „Run workflow“ wählen und die vollständige Kennung eines
Commits auf main angeben, dessen Images gebaut sind (`git rev-parse origin/main`). Der erste Start dauert einige Minuten,
weil Keycloak seine Datenbank anlegt und den Realm importiert.

### 9. Erstes Konto in Keycloak

```bash
ssh -L 8181:localhost:8181 root@<server>
```

Dann http://localhost:8181/auth/admin/ öffnen und mit `KEYCLOAK_ADMIN_USERNAME` und `KEYCLOAK_ADMIN_PASSWORD` anmelden.

1. Im Realm `master` einen dauerhaften Admin anlegen (Users, Add user, Passwort unter Credentials, Rolle `admin` unter
   Role mapping), damit anmelden und den vorläufigen Admin aus der Umgebungsdatei löschen.
2. Im Realm `nehemia` das Konto mit der E-Mail-Adresse aus `NEHEMIA_ADMIN_EMAIL` anlegen, „Email verified“ einschalten
   und unter Credentials ein Passwort setzen.
3. Unter `https://<hostname>` anmelden.

## Deployment

Bis zum Livegang deployt jeder Merge auf main von selbst, sobald die Prüfungen `api` und `ts` zum Commit grün sind. Eine
Prüfung, die wegen ihres Pfadfilters nicht lief, zählt nicht. Von Hand geht es jederzeit über Actions, „deployment“, „Run
workflow“ mit der Kennung eines Commits, auch für eine ältere Version. Es läuft immer nur ein Deployment.

Zum Livegang entfernt man in `.github/workflows/deployment.yml` beim Job `freigabe` die Zeile mit `'push'`. Die Images
werden dann weiter bei jedem Merge gebaut.

Das Skript auf dem Server holt die Images, sichert beide Datenbanken, startet die neue Version und wartet, bis alle
Dienste gesund sind.

## Rückweg

**Die neue Version wird nicht gesund:** Das Skript startet die vorige Version samt Konfiguration und der Workflow
schlägt fehl. Die Ursache steht meist in `nehemia logs api`. Datenbankmigrationen der neuen Version bleiben bestehen.

**Fehler erst später bemerkt:** Die vorige Version von Hand über den Workflow deployen. Vorher prüfen, dass sich
zwischen beiden Versionen die Images von Keycloak und Postgres in `compose.yml` nicht geändert haben, denn beim Start
von Hand prüft das niemand.

**Abbruch wegen geänderter Version von Keycloak oder Postgres:** Deren Daten können schon umgestellt sein, deshalb
bleibt die neue Version stehen. Logs ansehen (`docker compose ls`, `docker logs nehemia-produktion-keycloak-1`). Dann
entweder den Fehler mit einem neuen Merge beheben, oder auf die alte Version zurückgehen: den Dump von unmittelbar vor
dem Deployment einspielen (siehe unten, **ohne** den letzten Befehl `nehemia up`, sonst stellt das neue Keycloak die
Daten sofort wieder um) und dann die alte Version von Hand deployen.

**Postgres startet nach einem Abbruch nicht mehr:** Dann scheitert jedes weitere Deployment schon beim Sichern, auch ein
Revert, weil das Skript dafür die zuletzt gestartete Konfiguration nimmt. Die letzte gesunde zurückkopieren und danach
erneut deployen: `cp -R /var/lib/nehemia/gesund/. /var/lib/nehemia/stack/`

**Migration scheitert an Testdaten (nur bis zum Livegang):** Die alte Version läuft weiter. Auf dem Server
`nehemia-datenbank-zuruecksetzen` als root ausführen und mit `nehemia` bestätigen. Das leert nur die Datenbank von
Nehemia, Keycloak bleibt. Danach das Deployment neu starten. Das Skript entfällt vor dem Livegang.

## Dump einspielen

Die Dumps liegen unter `/var/backups/nehemia/deployment/<Zeitpunkt in UTC>/`. Es wird alles ersetzt, was seit dem Dump
dazukam. In einer root-Shell mit der Funktion `nehemia`:

```bash
dump=/var/backups/nehemia/deployment/<Zeitpunkt>
nehemia stop web api keycloak
for db in nehemia keycloak; do
    nehemia exec -T db psql --username=postgres --dbname=postgres --set=ON_ERROR_STOP=1 \
        -c "DROP DATABASE $db WITH (FORCE)" -c "CREATE DATABASE $db OWNER $db" \
        -c "REVOKE CONNECT ON DATABASE $db FROM PUBLIC" </dev/null
    nehemia exec -T db pg_restore --username=postgres --dbname="$db" --exit-on-error < "$dump/$db.dump"
done
nehemia up --detach --no-build --wait
```

Soll nur eine Datenbank zurück, die Schleife nur über diese laufen lassen.

## Realm ändern

`keycloak/nehemia-realm.json` wird nur importiert, solange es den Realm noch nicht gibt. Änderungen deshalb zuerst in der
Admin-Konsole machen (SSH-Tunnel wie oben), danach in `betrieb/keycloak/nehemia-realm.json` per PR nachtragen, ohne
Nutzer und mit Platzhaltern wie `${NEHEMIA_HOST}` statt fester Werte und Secrets. Betrifft die Änderung auch die
Entwicklung, gehört sie ebenso in `keycloak/nehemia-realm.json`.

## Große Postgres-Version anheben

Kleine Versionen schlägt Dependabot vor, sie laufen über das normale Deployment. Eine große Version (z. B. 18 auf 19)
kann die vorhandenen Daten nicht lesen und startet damit nicht. Das geht deshalb mit angekündigtem Ausfall:

1. Die Version per PR in `betrieb/compose.yml` und `docker-compose.yml` anheben und mergen. Das Deployment sichert beide
   Datenbanken noch mit der alten Version, scheitert dann am Start und bricht ohne Rückweg ab. Ab hier steht Nehemia.
2. Auf dem Server den neuesten Dump aus den fünf wegkopieren, damit ihn spätere Deployments nicht löschen:
   `cp -a /var/backups/nehemia/deployment/<Zeitpunkt> /root/postgres-upgrade`
3. Prüfen, dass beide Dateien nicht leer sind, dann die alten Daten entfernen:
   `nehemia down` und `docker volume rm nehemia-produktion_postgres_data`
4. Denselben Commit über den Workflow erneut deployen. Postgres beginnt leer.
5. Den Dump aus `/root/postgres-upgrade` wie oben einspielen und die Anmeldung prüfen.
6. Ist alles da, `/root/postgres-upgrade` löschen.
