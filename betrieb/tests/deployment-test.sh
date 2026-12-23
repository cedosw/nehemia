#!/usr/bin/env bash
# Die Funktionen werden indirekt über `pruefe` aufgerufen, das erkennt shellcheck nicht.
# shellcheck disable=SC2317,SC2329
# Prüft die Skripte des Deployments gegen einen lokalen Stack: echtes Postgres und Caddy, API, Web-App und Keycloak
# als Platzhalter. Braucht Docker. Legt nur Ressourcen mit eigenem Namen an und räumt sie wieder weg.
set -uo pipefail

betrieb=$(cd "$(dirname "$0")/.." && pwd)
deploy=$betrieb/server/deploy.sh
zuruecksetzen=$betrieb/server/datenbank-zuruecksetzen.sh
pruefungen=$betrieb/ci/pruefungen-abwarten.sh
tmp=$(mktemp -d) || exit 1

export NEHEMIA_PROJEKT=nehemia-deploytest-$$
export NEHEMIA_DATENVERZEICHNIS=$tmp/daten
export NEHEMIA_UMGEBUNGSDATEI=$tmp/nehemia.env
export NEHEMIA_SICHERUNGSVERZEICHNIS=$tmp/sicherungen
export NEHEMIA_WARTEZEIT_SEKUNDEN=60

fehler=0
versionen=()

aufraeumen() {
    docker ps --all --quiet --filter "label=com.docker.compose.project=$NEHEMIA_PROJEKT" | xargs -r docker rm --force >/dev/null
    docker volume rm "${NEHEMIA_PROJEKT}_postgres_data" >/dev/null 2>&1
    docker network rm "${NEHEMIA_PROJEKT}_default" >/dev/null 2>&1
    local version teil
    for version in "${versionen[@]}"; do
        for teil in api web betrieb; do
            docker image rm "ghcr.io/cedosw/nehemia-$teil:$version" >/dev/null 2>&1
        done
    done
    docker image rm nehemia-deploytest/keycloak:{1,2} nehemia-deploytest/postgres:{1,2} >/dev/null 2>&1
    rm -rf "${tmp:?}"
}
trap aufraeumen EXIT

pruefe() {
    local beschreibung=$1
    shift
    if "$@"; then
        echo "ok: $beschreibung"
    else
        echo "FEHLER: $beschreibung"
        [[ ! -f $tmp/ausgabe ]] || sed 's/^/    /' "$tmp/ausgabe"
        fehler=1
    fi
}
scheitert() { ! "$@"; }
ausgabe_enthaelt() { grep -qF -- "$1" "$tmp/ausgabe"; }
ausfuehren() { "$@" >"$tmp/ausgabe" 2>&1; }
deployen() { ausfuehren "$deploy" "$1" </dev/null; }

# Baut die drei Images einer Version. $2: gesund|krank, $3: Stand von Keycloak, $4: Stand von Postgres
version_bauen() {
    local version=$1 zustand=$2 keycloak=${3:-1} postgres=${4:-1} kontext=$tmp/bau teil
    versionen+=("$version")
    rm -rf "${kontext:?}"
    mkdir -p "$kontext/konfiguration"
    cp -R "$betrieb/caddy" "$betrieb/postgres" "$kontext/konfiguration/"
    printf ':80 {\n\trespond "%s"\n}\n' "$version" >"$kontext/konfiguration/caddy/Caddyfile"
    cat >"$kontext/konfiguration/compose.yml" <<COMPOSE
x-gesundheit: &gesundheit
  interval: 1s
  retries: 3
services:
  caddy:
    image: caddy:2.11.2-alpine
    volumes: ["./caddy:/etc/caddy:ro"]
  api:
    image: ghcr.io/cedosw/nehemia-api:\${NEHEMIA_VERSION:?}
    healthcheck: { <<: *gesundheit, test: ["CMD", "test", "-f", "/gesund"] }
    depends_on: { db: { condition: service_healthy } }
  web:
    image: ghcr.io/cedosw/nehemia-web:\${NEHEMIA_VERSION:?}
  keycloak:
    image: nehemia-deploytest/keycloak:$keycloak
    command: ["sleep", "infinity"]
    depends_on: { db: { condition: service_healthy } }
  db:
    image: nehemia-deploytest/postgres:$postgres
    environment: { POSTGRES_PASSWORD: test, NEHEMIA_DB_PASSWORD: test, KEYCLOAK_DB_PASSWORD: test }
    volumes:
      - postgres_data:/var/lib/postgresql
      - ./postgres/datenbanken-anlegen.sh:/docker-entrypoint-initdb.d/datenbanken-anlegen.sh:ro
    healthcheck: { <<: *gesundheit, retries: 30, test: ["CMD", "pg_isready", "--host=127.0.0.1", "--dbname=nehemia"] }
volumes:
  postgres_data:
COMPOSE
    printf 'FROM scratch\nCOPY konfiguration /konfiguration\n' |
        docker build --quiet --tag "ghcr.io/cedosw/nehemia-betrieb:$version" --file - "$kontext" >/dev/null
    local marke="RUN true"
    [[ $zustand != gesund ]] || marke="RUN touch /gesund"
    for teil in api web; do
        printf 'FROM busybox:1.37\n%s\nLABEL version=%s\nCMD ["sleep", "infinity"]\n' "$marke" "$version" |
            docker build --quiet --tag "ghcr.io/cedosw/nehemia-$teil:$version" - >/dev/null
    done
}

version() { printf '%040d' "$1"; }
laufende_version() {
    local id
    id=$(docker ps --quiet --filter "label=com.docker.compose.project=$NEHEMIA_PROJEKT" \
        --filter "label=com.docker.compose.service=api")
    docker inspect --format '{{.Config.Image}}' "$id" | sed 's/.*://'
}
anzahl_sicherungen() { find "$NEHEMIA_SICHERUNGSVERZEICHNIS" -mindepth 1 -maxdepth 1 -type d | wc -l; }
sql() {
    docker exec "${NEHEMIA_PROJEKT}-db-1" psql --username=postgres --dbname="$1" --tuples-only --no-align --command="$2"
}

echo "== Nur Commit-Kennungen"
gueltig=$(version 1)
# shellcheck disable=SC2016
for eingabe in "" main latest v1.2.3 abc1234 "${gueltig}0" "${gueltig:1}" "${gueltig/0/A}" "$gueltig; id" \
    "$gueltig"$'\n'id '$(id)' "--help" "../$gueltig"; do
    pruefe "lehnt '${eingabe//$'\n'/\\n}' ab" scheitert deployen "$eingabe"
done
pruefe "lehnt zwei Argumente ab" scheitert ausfuehren "$deploy" "$gueltig" "$gueltig"
pruefe "lehnt den Aufruf ohne Argument ab" scheitert ausfuehren "$deploy"
pruefe "rührt bei Ablehnung nichts an" test ! -e "$NEHEMIA_DATENVERZEICHNIS"

echo "== Bei roter Prüfung kein Deployment"
mkdir "$tmp/bin"
cat >"$tmp/bin/gh" <<'GH'
#!/usr/bin/env bash
case $2 in
    */api.yml/*) printf '%s' "$API_LAEUFE" ;;
    */ts.yml/*) printf '%s' "$TS_LAEUFE" ;;
esac
GH
chmod +x "$tmp/bin/gh"
freigeben() {
    API_LAEUFE=$1 TS_LAEUFE=$2 PATH=$tmp/bin:$PATH GITHUB_REPOSITORY=test/test PAUSE_SEKUNDEN=0 VERSUCHE=2 \
        ausfuehren "$pruefungen" "$gueltig"
}
pruefe "gibt zwei grüne Prüfungen frei" freigeben "completed success" "completed success"
pruefe "gibt ohne Läufe frei (Pfadfilter)" freigeben "" ""
pruefe "sperrt bei roter api" scheitert freigeben "completed failure" "completed success"
pruefe "sperrt bei rotem ts" scheitert freigeben "" "completed failure"
pruefe "sperrt bei abgebrochener Prüfung" scheitert freigeben "completed cancelled" ""
pruefe "sperrt, wenn eine Prüfung nicht fertig wird" scheitert freigeben "in_progress null" ""

echo "== Lokaler Stack"
docker pull --quiet busybox:1.37 >/dev/null
docker pull --quiet postgres:18.2 >/dev/null
for stand in 1 2; do
    docker tag busybox:1.37 "nehemia-deploytest/keycloak:$stand"
    docker tag postgres:18.2 "nehemia-deploytest/postgres:$stand"
done
touch "$NEHEMIA_UMGEBUNGSDATEI"

version_bauen "$(version 1)" krank
pruefe "erstes Deployment ohne gesunden Zustand scheitert" scheitert deployen "$(version 1)"
pruefe "und nennt die fehlende vorige Version" ausgabe_enthaelt "keine vorige Version"

version_bauen "$(version 2)" gesund
pruefe "gesunde Version wird deployed" deployen "$(version 2)"
pruefe "und läuft" test "$(laufende_version)" = "$(version 2)"

version_bauen "$(version 3)" krank
pruefe "kranke Version endet mit Fehler" scheitert deployen "$(version 3)"
pruefe "und meldet den Rückweg" ausgabe_enthaelt "es läuft wieder $(version 2)"
pruefe "die vorige Version läuft" test "$(laufende_version)" = "$(version 2)"
pruefe "samt Konfiguration" grep -qF "$(version 2)" "$NEHEMIA_DATENVERZEICHNIS/stack/caddy/Caddyfile"
pruefe "die Caddy geladen hat" \
    test "$(docker exec "${NEHEMIA_PROJEKT}-caddy-1" wget -qO- http://127.0.0.1:80)" = "$(version 2)"

echo "== Fünf Dumps nach sechs Deployments"
rm -rf "${NEHEMIA_SICHERUNGSVERZEICHNIS:?}"
for nummer in 4 5 6 7 8 9; do
    version_bauen "$(version $nummer)" gesund
    pruefe "Deployment von Version $nummer" deployen "$(version $nummer)"
done
pruefe "es liegen fünf Sicherungen da" test "$(anzahl_sicherungen)" -eq 5
pruefe "jede mit beiden Datenbanken" \
    test "$(find "$NEHEMIA_SICHERUNGSVERZEICHNIS" -name nehemia.dump -size +0 | wc -l) $(find "$NEHEMIA_SICHERUNGSVERZEICHNIS" -name keycloak.dump -size +0 | wc -l)" = "5 5"

echo "== Datenbank zurücksetzen"
sql nehemia "create table probe (id int)" >/dev/null
sql keycloak "create table probe (id int)" >/dev/null
zuruecksetzen_mit() { echo "$1" | "$zuruecksetzen" >"$tmp/ausgabe" 2>&1; }
pruefe "ohne Bestätigung passiert nichts" scheitert zuruecksetzen_mit nein
pruefe "die Tabelle ist noch da" test "$(sql nehemia "select to_regclass('probe')")" = probe
pruefe "mit Bestätigung läuft das Zurücksetzen" zuruecksetzen_mit nehemia
pruefe "die Datenbank von Nehemia ist leer" test -z "$(sql nehemia "select to_regclass('probe')")"
pruefe "die von Keycloak bleibt" test "$(sql keycloak "select to_regclass('probe')")" = probe

echo "== Kein Rückweg bei neuer Version von Keycloak oder Postgres"
version_bauen "$(version 10)" krank 2 1
pruefe "neues Keycloak, krank: Fehler" scheitert deployen "$(version 10)"
pruefe "mit Abbruchmeldung" ausgabe_enthaelt "Kein automatischer Rückweg"
pruefe "die neue Version bleibt stehen" test "$(laufende_version)" = "$(version 10)"

version_bauen "$(version 11)" krank 1 1
pruefe "nach dem Abbruch auch mit altem Keycloak kein Rückweg" scheitert deployen "$(version 11)"
pruefe "mit Abbruchmeldung" ausgabe_enthaelt "Kein automatischer Rückweg"

version_bauen "$(version 12)" gesund 1 1
pruefe "gesunde Version läuft danach wieder" deployen "$(version 12)"

version_bauen "$(version 13)" krank 1 2
pruefe "neues Postgres, krank: Fehler" scheitert deployen "$(version 13)"
pruefe "mit Abbruchmeldung" ausgabe_enthaelt "Kein automatischer Rückweg"

exit $fehler
