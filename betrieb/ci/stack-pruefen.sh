#!/usr/bin/env bash
# Startet den echten Stack aus compose.yml, compose.lokal.yml und ci/compose.pruefung.yml mit erzeugten Werten und
# prüft ihn über Caddy.
# Aufruf: stack-pruefen.sh <tag>, die Images von API und Web-App müssen unter diesem Tag vorhanden sein.
# Die Ports 18443 und 8181 müssen frei sein.
set -euo pipefail

version=${1:?Aufruf: stack-pruefen.sh <tag>}
betrieb=$(cd "$(dirname "$0")/.." && pwd)
host=nehemia.internal
https_port=18443
tmp=$(mktemp -d)

zufall() { openssl rand -hex 32; }
cat >"$tmp/nehemia.env" <<ENV
NEHEMIA_HOST=$host
NEHEMIA_VERSION=$version
PRUEFUNG_HTTPS_PORT=$https_port
POSTGRES_PASSWORD=$(zufall)
NEHEMIA_DB_PASSWORD=$(zufall)
KEYCLOAK_DB_PASSWORD=$(zufall)
KEYCLOAK_ADMIN_USERNAME=admin
KEYCLOAK_ADMIN_PASSWORD=$(zufall)
NEHEMIA_ADMIN_EMAIL=admin@$host
AUTH_SECRET=$(openssl rand -base64 32)
NEHEMIA_LINK_KEY=$(openssl rand -base64 32)
NEHEMIA_SMTP_HOST=smtp.$host
NEHEMIA_SMTP_PORT=587
NEHEMIA_SMTP_USER=nehemia
NEHEMIA_SMTP_PASSWORD=$(zufall)
NEHEMIA_SMTP_FROM=nehemia@$host
ENV

compose() {
    docker compose --project-name nehemia-stackpruefung --project-directory "$betrieb" --env-file "$tmp/nehemia.env" \
        --file "$betrieb/compose.yml" --file "$betrieb/compose.lokal.yml" --file "$betrieb/ci/compose.pruefung.yml" "$@"
}

aufraeumen() {
    local ergebnis=$?
    if ((ergebnis)); then
        compose ps --all || true
        compose logs --tail 100 || true
    fi
    compose down --volumes >/dev/null 2>&1 || true
    rm -rf "${tmp:?}"
}
trap aufraeumen EXIT

compose up --detach --no-build --wait --wait-timeout 600
compose exec -T caddy cat /data/caddy/pki/authorities/local/root.crt >"$tmp/ca.crt"

abrufen() {
    curl --silent --show-error --max-time 10 --cacert "$tmp/ca.crt" --connect-to "$host:443:127.0.0.1:$https_port" \
        --dump-header "$tmp/kopf" --output "$tmp/inhalt" --write-out '%{http_code}' "https://$host$1"
}

erwarte() {
    local pfad=$1 erwarteter_status=$2 datei=${3:-} muster=${4:-} status
    status=$(abrufen "$pfad") || true
    if [[ $status != "$erwarteter_status" ]] || { [[ -n $datei ]] && ! grep -qiF -- "$muster" "$tmp/$datei"; }; then
        echo "FEHLER: $pfad antwortet mit $status, erwartet $erwarteter_status ${muster:+und darin: $muster}"
        return 1
    fi
    echo "ok: $pfad antwortet mit $status"
}

erwarte /favicon.ico 200
# Die Anmeldeaufforderung mit Bearer kommt nur von der API, die Web-App leitete stattdessen um.
erwarte /api/v1/persons 401 kopf "www-authenticate: Bearer"
erwarte /api/auth/providers 200 inhalt '"keycloak"'
erwarte /auth/realms/nehemia/.well-known/openid-configuration 200 inhalt "https://$host/auth/realms/nehemia"
erwarte /auth/admin/ 404
erwarte /auth/realms/master/.well-known/openid-configuration 404
