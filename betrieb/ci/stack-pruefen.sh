#!/usr/bin/env bash
# Startet den echten Stack aus compose.yml, compose.lokal.yml und ci/compose.pruefung.yml mit erzeugten Werten und
# prüft ihn über Caddy.
# Aufruf: stack-pruefen.sh <tag>, die Images von API und Web-App müssen unter diesem Tag vorhanden sein, das von
# Keycloak unter <Version von Keycloak>-<tag>.
# Die Ports 18443 und 8181 müssen frei sein.
set -euo pipefail

version=${1:?Aufruf: stack-pruefen.sh <tag>}
betrieb=$(cd "$(dirname "$0")/.." && pwd)
host=nehemia.internal
https_port=18443
tmp=$(mktemp -d)

zufall() { openssl rand -hex 32; }
api_secret=$(zufall)
cat >"$tmp/nehemia.env" <<ENV
NEHEMIA_HOST=$host
NEHEMIA_GEMEINDE_NAME='Gemeinde Prüfstadt'
NEHEMIA_VERSION=$version
PRUEFUNG_HTTPS_PORT=$https_port
POSTGRES_PASSWORD=$(zufall)
NEHEMIA_DB_PASSWORD=$(zufall)
KEYCLOAK_DB_PASSWORD=$(zufall)
NEHEMIA_KEYCLOAK_CLIENT_SECRET=$api_secret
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
erwarte /auth/realms/nehemia/account 404
erwarte /auth/realms/nehemia/account/ 404

anmeldung="/auth/realms/nehemia/protocol/openid-connect/auth?client_id=nehemia-web&response_type=code&scope=openid"
anmeldung+="&redirect_uri=https%3A%2F%2F$host%2Fapi%2Fauth%2Fcallback%2Fkeycloak"
anmeldung+="&code_challenge=E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM&code_challenge_method=S256"
erwarte "$anmeldung" 200 inhalt 'kcContext.themeName = "nehemia"'
cp "$tmp/inhalt" "$tmp/anmeldeseite"
for muster in '"currentLanguageTag": "de"' '"displayName": "Gemeinde Prüfstadt"' \
    'Melde dich mit E-Mail-Adresse und Passwort an.'; do
    grep -qF -- "$muster" "$tmp/anmeldeseite" || { echo "FEHLER: Auf der Anmeldeseite fehlt: $muster"; exit 1; }
done

mapfile -t dateien < <(grep -oE '(src|href)="/auth/resources/[^"]+\.(js|css|ico)"' "$tmp/anmeldeseite" | cut -d'"' -f2)
schriften=0
skripte=0
for datei in "${dateien[@]}"; do
    erwarte "$datei" 200
    case $datei in
        *.js) skripte=$((skripte + 1)) ;;
        *.css)
            mapfile -t adressen < <(grep -oE 'url\("?[^")]+\.woff2' "$tmp/inhalt" | sed 's/^url(//; s/^"//' | sort -u)
            for adresse in "${adressen[@]}"; do
                [[ $adresse == /* ]] || adresse=${datei%/*}/${adresse#./}
                erwarte "$adresse" 200
                schriften=$((schriften + 1))
            done
            ;;
    esac
done
((skripte && schriften)) || { echo "FEHLER: Die Anmeldeseite lädt kein JavaScript oder keine Schriften"; exit 1; }
erwarte /auth/realms/master/.well-known/openid-configuration 404

# Die Admin-API erreicht nur, wer wie die API im Docker-Netz ist.
keycloak=http://keycloak:8080/auth
intern() {
    compose exec -T api curl --silent --show-error --max-time 10 "$@"
}

token=$(intern --data grant_type=client_credentials --data client_id=nehemia-api --data "client_secret=$api_secret" \
    "$keycloak/realms/nehemia/protocol/openid-connect/token" | jq -er .access_token)

erwarte_keycloak() {
    local erwarteter_status=$1 methode=$2 pfad=$3 daten=${4:-} status
    status=$(intern --output /dev/null --write-out '%{http_code}' --request "$methode" \
        --header "Authorization: Bearer $token" --header 'Content-Type: application/json' \
        ${daten:+--data "$daten"} "$keycloak$pfad")
    if [[ $status != "$erwarteter_status" ]]; then
        echo "FEHLER: nehemia-api, $methode $pfad antwortet mit $status, erwartet $erwarteter_status"
        return 1
    fi
    echo "ok: nehemia-api, $methode $pfad antwortet mit $status"
}

konto=pruefung@$host
erwarte_keycloak 201 POST /admin/realms/nehemia/users \
    "{\"username\":\"$konto\",\"email\":\"$konto\",\"firstName\":\"Stack\",\"lastName\":\"Pruefung\",\"enabled\":true}"
konto_id=$(intern --header "Authorization: Bearer $token" "$keycloak/admin/realms/nehemia/users?email=$konto&exact=true" |
    jq -er '.[0].id')
erwarte_keycloak 204 PUT "/admin/realms/nehemia/users/$konto_id/reset-password" \
    "{\"type\":\"password\",\"value\":\"$(zufall)\",\"temporary\":true}"
erwarte_keycloak 204 POST "/admin/realms/nehemia/users/$konto_id/logout"
erwarte_keycloak 403 PUT /admin/realms/nehemia '{"registrationAllowed":true}'
erwarte_keycloak 403 GET /admin/realms/master

# „Passwort vergessen“ bis zum neuen Passwort, die E-Mail geht an Mailpit statt an den SMTP-Server aus der Umgebung.
fail() { echo "FEHLER: $*"; exit 1; }

admin_password=$(sed -n 's/^KEYCLOAK_ADMIN_PASSWORD=//p' "$tmp/nehemia.env")
admin_token=$(intern --data grant_type=password --data client_id=admin-cli --data username=admin \
    --data "password=$admin_password" "$keycloak/realms/master/protocol/openid-connect/token" | jq -er .access_token)
status=$(intern --output /dev/null --write-out '%{http_code}' --request PUT \
    --header "Authorization: Bearer $admin_token" --header 'Content-Type: application/json' \
    --data "{\"smtpServer\":{\"host\":\"mailpit\",\"port\":\"1025\",\"from\":\"nehemia@$host\"}}" \
    "$keycloak/admin/realms/nehemia")
[[ $status == 204 ]] || fail "Der Realm lässt sich nicht auf Mailpit umstellen, Status $status"

browse() {
    local path=$1
    shift
    curl --silent --show-error --max-time 10 --cacert "$tmp/ca.crt" --connect-to "$host:443:127.0.0.1:$https_port" \
        --cookie "$tmp/cookies" --cookie-jar "$tmp/cookies" --output "$tmp/inhalt" --write-out '%{http_code} %{redirect_url}' \
        "$@" "https://$host$path"
}

path_from_page() {
    local raw
    raw=$(grep -oP "\"$1\": *\"\K[^\"]+" "$tmp/inhalt" | head -n 1) || fail "Auf der Seite fehlt $1" >&2
    jq -rn "\"$raw\"" | sed "s|^https://$host||; s/&amp;/\&/g"
}

browse "$anmeldung" >/dev/null
next=$(path_from_page loginResetCredentialsUrl)
browse "$next" >/dev/null
next=$(path_from_page loginAction)
browse "$next" --data-urlencode "username=$konto" >/dev/null

mail_id=$(intern --fail --retry 10 --retry-delay 2 --retry-all-errors http://mailpit:8025/api/v1/message/latest |
    jq -er .ID) || fail "Die E-Mail zum Zurücksetzen des Passworts ist nicht angekommen"
intern "http://mailpit:8025/api/v1/message/$mail_id" >"$tmp/mail"
for part in Text HTML; do
    jq -er ".$part" "$tmp/mail" >"$tmp/mail_part"
    for expected in 'Du möchtest dein Passwort für Nehemia zurücksetzen?' '30 Minuten gültig'; do
        grep -qF -- "$expected" "$tmp/mail_part" || fail "Im $part-Teil der E-Mail fehlt: $expected"
    done
    ! grep -qF 'Prüfstadt' "$tmp/mail_part" || fail "Der $part-Teil der E-Mail nennt den Namen des Realms"
done
echo "ok: Die E-Mail zum Zurücksetzen des Passworts kommt aus dem Theme nehemia"

link=$(jq -er .Text "$tmp/mail" | grep -m 1 -oE "https://$host/auth/[^[:space:]]+") || fail "Die E-Mail nennt keinen Link"
browse "${link#"https://$host"}" --location >/dev/null
grep -qF 'login-update-password.ftl' "$tmp/inhalt" || fail "Der Link der E-Mail führt nicht zum Setzen eines neuen Passworts"
new_password=$(zufall)
next=$(path_from_page loginAction)
answer=$(browse "$next" --data "password-new=$new_password" --data "password-confirm=$new_password")
[[ $answer == "302 https://$host/api/auth/callback/keycloak?"* ]] ||
    fail "Das neue Passwort wird nicht angenommen, Antwort ${answer%% *}"
echo "ok: Über den Link der E-Mail lässt sich ein neues Passwort setzen"

# Der Realm wird nur einmal importiert, für den leeren Namen deshalb neu mit leeren Datenbanken.
compose down --volumes >/dev/null 2>&1
sed -i 's/^NEHEMIA_GEMEINDE_NAME=.*/NEHEMIA_GEMEINDE_NAME=/' "$tmp/nehemia.env"
compose up --detach --no-build --wait --wait-timeout 600 caddy keycloak
compose exec -T caddy cat /data/caddy/pki/authorities/local/root.crt >"$tmp/ca.crt"
# Keycloak liefert statt eines leeren Anzeigenamens den Namen des Realms, das Login-Theme blendet die Zeile dann aus.
erwarte "$anmeldung" 200 inhalt '"displayName": "nehemia"'
