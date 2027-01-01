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
export NEHEMIA_ERREICHBARKEIT_SEKUNDEN=15
# curl im Skript vertraut damit dem Zertifikat des Test-Caddy.
export CURL_CA_BUNDLE=$tmp/zertifikat.pem
https_port=$((20000 + $$ % 20000))
openssl req -x509 -newkey rsa:2048 -nodes -days 1 -subj /CN=localhost -addext subjectAltName=DNS:localhost \
    -keyout "$tmp/schluessel.pem" -out "$CURL_CA_BUNDLE" 2>/dev/null || exit 1

fehler=0
versionen=()
keycloak_images=()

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
    docker image rm "${keycloak_images[@]}" nehemia-deploytest/postgres:{1,2} >/dev/null 2>&1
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
# Der Host des Test-Caddy ist "localhost:<port>", "localhost" allein verrät ihn auch schon.
ausgabe_nennt_den_host() { ausgabe_enthaelt localhost; }
ausfuehren() { "$@" >"$tmp/ausgabe" 2>&1; }
deployen() { ausfuehren "$deploy" "$1" </dev/null; }

image_aus_compose() { sed -n "s|^ *image: \($1:[^ ]*\)$|\1|p" "${2:-$betrieb/compose.yml}"; }
caddy_image=$(image_aus_compose caddy)
postgres_image=$(image_aus_compose postgres)

# $2: gesund|krank, $3: Stand von Keycloak, $4: Stand von Postgres, $5: öffentlich stumm (web|api|realm),
# $6: Fassung von deploy.sh im Image
version_bauen() {
    local version=$1 zustand=$2 keycloak=${3:-1} postgres=${4:-1} ausfall=${5:-} skript=${6:-$deploy}
    local kontext=$tmp/bau teil web=200 api=401 realm=200
    versionen+=("$version")
    [[ $ausfall != web ]] || web=502
    [[ $ausfall != api ]] || api=502
    [[ $ausfall != realm ]] || realm=404
    rm -rf "${kontext:?}"
    mkdir -p "$kontext/keycloak" "$kontext/server"
    cp -R "$betrieb/caddy" "$betrieb/postgres" "$kontext/"
    cp "$skript" "$kontext/server/deploy.sh"
    cp "$CURL_CA_BUNDLE" "$tmp/schluessel.pem" "$kontext/caddy/"
    cat >"$kontext/caddy/Caddyfile" <<CADDYFILE
{
	auto_https disable_redirects
}
:80 {
	respond "$version"
}
https://localhost:$https_port {
	tls /etc/caddy/zertifikat.pem /etc/caddy/schluessel.pem
	respond /favicon.ico $web
	respond /api/v1/* $api
	respond /auth/realms/nehemia/* $realm
	respond 404
}
CADDYFILE
    cat >"$kontext/compose.yml" <<COMPOSE
x-gesundheit: &gesundheit
  interval: 1s
  retries: 3
services:
  caddy:
    image: $caddy_image
    ports: ["127.0.0.1:$https_port:$https_port"]
    environment: { NEHEMIA_HOST: "localhost:$https_port" }
    volumes: ["./caddy:/etc/caddy:ro"]
  api:
    image: ghcr.io/cedosw/nehemia-api:\${NEHEMIA_VERSION:?}
    healthcheck: { <<: *gesundheit, test: ["CMD", "test", "-f", "/gesund"] }
    depends_on: { db: { condition: service_healthy } }
  web:
    image: ghcr.io/cedosw/nehemia-web:\${NEHEMIA_VERSION:?}
  keycloak:
    image: ghcr.io/cedosw/nehemia-keycloak:$keycloak-\${NEHEMIA_VERSION:?}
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
    docker build --quiet --tag "ghcr.io/cedosw/nehemia-betrieb:$version" --file "$betrieb/Dockerfile" "$kontext" >/dev/null
    local marke="RUN true"
    [[ $zustand != gesund ]] || marke="RUN touch /gesund"
    for teil in api web; do
        printf 'FROM busybox:1.37\n%s\nLABEL version=%s\nCMD ["sleep", "infinity"]\n' "$marke" "$version" |
            docker build --quiet --tag "ghcr.io/cedosw/nehemia-$teil:$version" - >/dev/null
    done
    keycloak_images+=("ghcr.io/cedosw/nehemia-keycloak:$keycloak-$version")
    # Je Commit ein eigenes Image, wie im Betrieb.
    printf 'FROM busybox:1.37\nLABEL version=%s\n' "$version" |
        docker build --quiet --tag "ghcr.io/cedosw/nehemia-keycloak:$keycloak-$version" - >/dev/null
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
# Je Lauf eine Zeile "sha status conclusion [event [branch]]", der jüngste zuerst. Der Filter aus --jq läuft wirklich.
case $2 in
    */api.yml/*) laeufe=$API_LAEUFE ;;
    */ts.yml/*) laeufe=$TS_LAEUFE ;;
    */betrieb.yml/*) laeufe=$BETRIEB_LAEUFE ;;
esac
[[ $laeufe != fehler ]] || exit 1
sha=""
[[ $2 != *head_sha=* ]] || sha=${2##*head_sha=}
while (($#)) && [[ $1 != --jq ]]; do shift; done
(($#)) || { echo "gh-Ersatz: Aufruf ohne --jq" >&2; exit 1; }
jq --raw-input --slurp --arg sha "$sha" '[split("\n")[] | select(length > 0) | split(" ")] | length as $anzahl
    | {workflow_runs: [to_entries[] | {run_number: ($anzahl - .key), head_sha: .value[0], status: .value[1],
        conclusion: .value[2], event: (.value[3] // "push"), head_branch: (.value[4] // "main")}
        | select($sha == "" or .head_sha == $sha)]}' <<<"$laeufe" | jq --raw-output "$2"
GH
chmod +x "$tmp/bin/gh"

git init --quiet --initial-branch=main "$tmp/repo"
commit_anlegen() {
    git -C "$tmp/repo" -c user.name=test -c user.email=test@example.org -c commit.gpgsign=false \
        commit --quiet --allow-empty --no-verify --message="$1"
    git -C "$tmp/repo" rev-parse HEAD
}
vorfahr=$(commit_anlegen vorfahr)
zu_deployender_commit=$(commit_anlegen stand)
nachfahr=$(commit_anlegen nachfahr)

freigeben() {
    local commit=${3:-$zu_deployender_commit}
    (cd "$tmp/repo" && API_LAEUFE=$1 TS_LAEUFE=$2 BETRIEB_LAEUFE=${BETRIEB_LAEUFE:-} PATH=$tmp/bin:$PATH GITHUB_REPOSITORY=test/test \
        PAUSE_SEKUNDEN=0 VERSUCHE=2 ausfuehren "$pruefungen" "$commit")
}
gruen="$zu_deployender_commit completed success"
rot="$zu_deployender_commit completed failure"
pruefe "gibt zwei grüne Prüfungen frei" freigeben "$gruen" "$gruen"
pruefe "gibt ohne jeden Lauf frei (Pfadfilter)" freigeben "" ""
pruefe "sperrt bei roter api" scheitert freigeben "$rot" "$gruen"
pruefe "sperrt bei rotem ts" scheitert freigeben "" "$rot"
BETRIEB_LAEUFE=$rot pruefe "sperrt bei rotem betrieb" scheitert freigeben "$gruen" "$gruen"
BETRIEB_LAEUFE=$gruen pruefe "gibt drei grüne Prüfungen frei" freigeben "$gruen" "$gruen"
pruefe "sperrt bei abgebrochener Prüfung" scheitert freigeben "$zu_deployender_commit completed cancelled" ""
pruefe "sperrt, wenn eine Prüfung nicht fertig wird" scheitert freigeben "$zu_deployender_commit in_progress null" ""
pruefe "sperrt bei rotem Vorfahr ohne eigenen Lauf" scheitert freigeben "$vorfahr completed failure" ""
pruefe "gibt bei grünem Vorfahr frei" freigeben "$vorfahr completed success" ""
pruefe "der eigene Lauf geht dem roten Vorfahr vor" freigeben "$gruen"$'\n'"$vorfahr completed failure" ""
pruefe "der laufende eigene Lauf wird nicht durch den grünen Vorfahr ersetzt" \
    scheitert freigeben "$zu_deployender_commit in_progress null"$'\n'"$vorfahr completed success" ""
pruefe "ein roter jüngerer Nachfahr sperrt die ältere Version nicht" \
    freigeben "$nachfahr completed failure"$'\n'"$gruen" ""
pruefe "sperrt, wenn die Läufe nicht abrufbar sind" scheitert freigeben fehler ""
pruefe "sperrt bei unbekanntem Commit" scheitert freigeben "" "" "$(printf '%040d' 1)"

echo "== Start von Hand zählt wie ein Push"
von_hand="workflow_dispatch"
BETRIEB_LAEUFE="$gruen $von_hand"$'\n'"$vorfahr completed failure" \
    pruefe "ein grüner Lauf von Hand überstimmt den roten Push-Lauf zu einem älteren Commit" freigeben "" ""
BETRIEB_LAEUFE="$gruen $von_hand"$'\n'"$rot" \
    pruefe "ein grüner Lauf von Hand überstimmt den roten Push-Lauf zum selben Commit" freigeben "" ""
BETRIEB_LAEUFE="$rot $von_hand"$'\n'"$vorfahr completed success" \
    pruefe "ein roter Lauf von Hand sperrt" scheitert freigeben "" ""
BETRIEB_LAEUFE="$rot $von_hand"$'\n'"$gruen" \
    pruefe "ein roter Lauf von Hand sperrt auch nach grünem Push zum selben Commit" scheitert freigeben "" ""
BETRIEB_LAEUFE="$gruen $von_hand zweig"$'\n'"$vorfahr completed failure" \
    pruefe "ein grüner Lauf von Hand auf einem anderen Branch zählt nicht" scheitert freigeben "" ""
BETRIEB_LAEUFE="$rot $von_hand zweig"$'\n'"$vorfahr completed success" \
    pruefe "ein roter Lauf von Hand auf einem anderen Branch zählt nicht" freigeben "" ""
BETRIEB_LAEUFE="$rot pull_request"$'\n'"$vorfahr completed success" \
    pruefe "ein Lauf eines anderen Ereignisses zählt nicht" freigeben "" ""

BETRIEB_LAEUFE=$rot pruefe "sperrt bei rotem betrieb erneut" scheitert freigeben "" ""
pruefe "und nennt den Neustart von betrieb" ausgabe_enthaelt "gh workflow run betrieb.yml --ref main"
pruefe "und den des Deployments" ausgabe_enthaelt "gh run rerun"
pruefe "oder einen neuen Lauf von deployment" ausgabe_enthaelt "gh workflow run deployment.yml"
BETRIEB_LAEUFE="$zu_deployender_commit in_progress null" \
    pruefe "sperrt, wenn betrieb nicht fertig wird" scheitert freigeben "" ""
pruefe "und nennt auch dann den Neustart" ausgabe_enthaelt "gh workflow run betrieb.yml --ref main"
pruefe "sperrt bei roter api erneut" scheitert freigeben "$rot" ""
pruefe "ohne den Neustart von betrieb zu nennen" scheitert ausgabe_enthaelt "betrieb.yml"

echo "== Gemeinsame Versionen und begrenzte Logs"
gleiche_version() {
    local produktion
    produktion=$(image_aus_compose "$1")
    [[ -n $produktion && $(image_aus_compose "$1" "$betrieb/../docker-compose.yml") == "$produktion" ]]
}
pruefe "Entwicklung und Produktion nutzen dieselbe Version von postgres" gleiche_version postgres
keycloak_dockerfile=$betrieb/../apps/keycloak/Dockerfile
keycloak_des_dockerfiles=$(sed -n 's|^FROM quay.io/keycloak/keycloak:\([^ ]*\)$|\1|p' "$keycloak_dockerfile")
# shellcheck disable=SC2016
keycloak_des_tags=$(sed -n 's|^ *image: ghcr.io/cedosw/nehemia-keycloak:\(.*\)-\${NEHEMIA_VERSION:?}$|\1|p' "$betrieb/compose.yml")
pruefe "Dockerfile und Tag in compose.yml nennen dieselbe Version von Keycloak" \
    test -n "$keycloak_des_dockerfiles" -a "$keycloak_des_dockerfiles" = "$keycloak_des_tags"
pruefe "Entwicklung baut Keycloak aus demselben Dockerfile" \
    grep -qF "dockerfile: apps/keycloak/Dockerfile" "$betrieb/../docker-compose.yml"
dienste_ohne_obergrenze() {
    env -i PATH="$PATH" HOME="$HOME" docker compose --env-file "$tmp/beispiel.env" --file "$betrieb/compose.yml" \
        config --format json |
        jq -r '.services | to_entries[] | select(.value.logging.options["max-size"] == null
            or .value.logging.options["max-file"] == null) | .key'
}
sed -n 's/^\([A-Z_]*\)=$/\1=1/p' "$betrieb/.env.example" >"$tmp/beispiel.env"
ohne_obergrenze=$(dienste_ohne_obergrenze) || ohne_obergrenze="docker compose config scheitert"
pruefe "jeder Dienst hat eine Obergrenze für seine Logs ($ohne_obergrenze)" test -z "$ohne_obergrenze"

echo "== Lokaler Stack"
docker pull --quiet busybox:1.37 >/dev/null
docker pull --quiet "$postgres_image" >/dev/null
for stand in 1 2; do
    docker tag "$postgres_image" "nehemia-deploytest/postgres:$stand"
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

echo "== Ohne Versionsnummer im Image der gesunden Version bleibt alles, wie es ist"
gesunde_konfiguration=$NEHEMIA_DATENVERZEICHNIS/gesund/compose.yml
cp "$gesunde_konfiguration" "$tmp/gesund-compose.yml"
sed -i 's|nehemia-keycloak:1-|nehemia-keycloak:ohne-|' "$gesunde_konfiguration"
sicherungen_vorher=$(anzahl_sicherungen)
version_bauen "$(version 15)" gesund
pruefe "das Deployment bricht ab" scheitert deployen "$(version 15)"
pruefe "und nennt den Grund" ausgabe_enthaelt "Keine Versionsnummer im Image"
pruefe "die laufende Version bleibt" test "$(laufende_version)" = "$(version 2)"
pruefe "es entsteht keine Sicherung" test "$(anzahl_sicherungen)" -eq "$sicherungen_vorher"
cp "$tmp/gesund-compose.yml" "$gesunde_konfiguration"

echo "== Fünf Dumps nach sechs Deployments"
rm -rf "${NEHEMIA_SICHERUNGSVERZEICHNIS:?}"
mkdir -p "$NEHEMIA_SICHERUNGSVERZEICHNIS/20000101T000000.000000000Z.unvollstaendig"
for nummer in 4 5 6 7 8 9; do
    version_bauen "$(version $nummer)" gesund
    pruefe "Deployment von Version $nummer" deployen "$(version $nummer)"
done
pruefe "von Keycloak bleiben nur die Images der letzten beiden Versionen" \
    test "$(docker image ls --format '{{.Tag}}' ghcr.io/cedosw/nehemia-keycloak | sed 's/.*-//' | grep -cxF -e "$(version 4)" -e "$(version 7)")" -eq 0
pruefe "die der laufenden und der vorigen Version bleiben" \
    test "$(docker image ls --format '{{.Tag}}' ghcr.io/cedosw/nehemia-keycloak | sed 's/.*-//' | grep -cxF -e "$(version 8)" -e "$(version 9)")" -eq 2
pruefe "die abgebrochene Sicherung ist weg" \
    test -z "$(find "$NEHEMIA_SICHERUNGSVERZEICHNIS" -name '*.unvollstaendig')"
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

sql postgres "drop database nehemia with (force)" >/dev/null
pruefe "läuft auch nach einem Abbruch zwischen Löschen und Anlegen" zuruecksetzen_mit nehemia
pruefe "und legt die Datenbank wieder an" \
    test "$(sql postgres "select datname from pg_database where datname = 'nehemia'")" = nehemia

echo "== Kein Rückweg bei neuer Version von Keycloak oder Postgres"
version_bauen "$(version 10)" krank 2 1
pruefe "neues Keycloak, krank: Fehler" scheitert deployen "$(version 10)"
pruefe "mit Abbruchmeldung" ausgabe_enthaelt "Kein automatischer Rückweg"
pruefe "die neue Version bleibt stehen" test "$(laufende_version)" = "$(version 10)"

version_bauen "$(version 11)" krank 1 1
uebersteuern() { ausfuehren "$deploy" --aeltere-version-erlauben "$1" </dev/null; }
pruefe "nach dem Abbruch auch mit altem Keycloak kein Rückweg" scheitert uebersteuern "$(version 11)"
pruefe "mit Abbruchmeldung" ausgabe_enthaelt "Kein automatischer Rückweg"

version_bauen "$(version 12)" gesund 1 1
pruefe "gesunde Version läuft danach wieder" deployen "$(version 12)"

version_bauen "$(version 13)" krank 1 2
pruefe "neues Postgres, krank: Fehler" scheitert deployen "$(version 13)"
pruefe "mit Abbruchmeldung" ausgabe_enthaelt "Kein automatischer Rückweg"

echo "== Commit mit führenden Ziffern gehört nicht zur Version"
kennung_mit_ziffern=9999999999999999999999999999999999999999
version_bauen "$kennung_mit_ziffern" gesund 1 2
pruefe "gesunde Version wird deployed" deployen "$kennung_mit_ziffern"
version_bauen "$(version 14)" gesund 1 2
pruefe "ein kleinerer Commit mit gleicher Version ist keine ältere Version" deployen "$(version 14)"

echo "== Öffentlich nicht erreichbar"
version_bauen "$(version 20)" gesund 1 2
pruefe "erreichbare Version wird deployed" deployen "$(version 20)"
pruefe "ohne den Host zu nennen" scheitert ausgabe_nennt_den_host
declare -A pfade=([web]=/favicon.ico [api]=/api/v1/persons [realm]=/auth/realms/nehemia/.well-known/openid-configuration)
nummer=20
for ausfall in web api realm; do
    nummer=$((nummer + 1))
    version_bauen "$(version $nummer)" gesund 1 2 "$ausfall"
    pruefe "ohne Antwort von $ausfall: Fehler" scheitert deployen "$(version $nummer)"
    pruefe "mit Meldung" ausgabe_enthaelt "Nicht öffentlich erreichbar: ${pfade[$ausfall]} antwortet mit "
    pruefe "ohne den Host zu nennen" scheitert ausgabe_nennt_den_host
    pruefe "die vorige Version läuft" test "$(laufende_version)" = "$(version 20)"
done
ohne_gueltiges_zertifikat() { CURL_CA_BUNDLE=/dev/null deployen "$1"; }
version_bauen "$(version 24)" gesund 1 2
pruefe "ohne gültiges Zertifikat: Fehler" scheitert ohne_gueltiges_zertifikat "$(version 24)"
pruefe "mit Pfad und Status 000" ausgabe_enthaelt "Nicht öffentlich erreichbar: /favicon.ico antwortet mit 000"
pruefe "ohne den Host zu nennen" scheitert ausgabe_nennt_den_host

echo "== Veraltetes Skript"
pruefe "gleiches Skript wird deployed" deployen "$(version 24)"
pruefe "ohne Warnung" scheitert ausgabe_enthaelt "::warning"
{ cat "$deploy" && echo "# neuer"; } >"$tmp/neueres-deploy.sh"
version_bauen "$(version 25)" gesund 1 2 "" "$tmp/neueres-deploy.sh"
pruefe "abweichendes Skript wird trotzdem deployed" deployen "$(version 25)"
pruefe "mit Warnung am Zeilenanfang" grep -q "^::warning title=nehemia-deploy veraltet::" "$tmp/ausgabe"

echo "== Keine ältere Version von Keycloak oder Postgres"
version_bauen "$(version 30)" gesund 2 2
pruefe "neueres Keycloak wird angenommen" deployen "$(version 30)"
sql nehemia "create table bleibt (id int)" >/dev/null
sicherungen_vorher=$(find "$NEHEMIA_SICHERUNGSVERZEICHNIS" -mindepth 1 | sort)
konfiguration_vorher=$(cat "$NEHEMIA_DATENVERZEICHNIS/stack/compose.yml")
version_bauen "$(version 31)" gesund 1 2
version_bauen "$(version 32)" gesund 2 1
for nummer in 31 32; do
    pruefe "ältere Version $nummer wird abgelehnt" scheitert deployen "$(version $nummer)"
    pruefe "mit Verweis auf die Anleitung" ausgabe_enthaelt "ANLEITUNG.md"
done
pruefe "die laufende Version bleibt" test "$(laufende_version)" = "$(version 30)"
pruefe "die Daten bleiben" test "$(sql nehemia "select to_regclass('bleibt')")" = bleibt
pruefe "es entsteht keine Sicherung" \
    test "$(find "$NEHEMIA_SICHERUNGSVERZEICHNIS" -mindepth 1 | sort)" = "$sicherungen_vorher"
pruefe "die Konfiguration bleibt" \
    test "$(cat "$NEHEMIA_DATENVERZEICHNIS/stack/compose.yml")" = "$konfiguration_vorher"

# Wie der erzwungene Befehl in authorized_keys: alles von GitHub kommt als ein Argument an.
ueber_ssh() {
    SSH_ORIGINAL_COMMAND=$1 ausfuehren sh -c "\"$deploy\" \"\$SSH_ORIGINAL_COMMAND\"" </dev/null
}
for eingabe in "--aeltere-version-erlauben $(version 31)" "--aeltere-version-erlauben" \
    "$(version 31) --aeltere-version-erlauben"; do
    pruefe "über SSH_ORIGINAL_COMMAND '$eingabe' abgelehnt" scheitert ueber_ssh "$eingabe"
done
als_deploy() { SUDO_USER=deploy uebersteuern "$1"; }
pruefe "der Nutzer deploy darf nicht übersteuern" scheitert als_deploy "$(version 31)"
pruefe "die laufende Version bleibt" test "$(laufende_version)" = "$(version 30)"
pruefe "die Übersteuerung in der Root-Shell läuft" uebersteuern "$(version 31)"
pruefe "und die ältere Version läuft" test "$(laufende_version)" = "$(version 31)"

exit $fehler
