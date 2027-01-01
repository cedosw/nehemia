#!/usr/bin/env bash
# Startet die ganze Anwendung lokal unter einem Hostnamen. Aufrufe siehe SKILL.md.
set -euo pipefail

repo=$(git -C "$(dirname "$0")" rev-parse --path-format=absolute --git-common-dir | xargs dirname)
worktree="$repo/.claude/worktrees/lauf"
state="${XDG_STATE_HOME:-$HOME/.local/state}/nehemia-lauf"
keycloak_admin=(-d client_id=admin-cli -d username=admin -d password=admin0815 -d grant_type=password)

fail() { echo "FEHLER: $*" >&2; exit 1; }
port_open() { (exec 3<>"/dev/tcp/127.0.0.1/$1") 2>/dev/null; }
issuer() { echo "http://$1:8180/realms/nehemia"; }

secret() {
    mkdir -p "$state"
    [ -s "$state/$1" ] || openssl rand -base64 32 > "$state/$1"
    cat "$state/$1"
}

wait_for() {
    local url=$1 seconds=$2
    for _ in $(seq 1 "$seconds"); do
        [ "$(curl -s -o /dev/null -w '%{http_code}' "$url")" != 000 ] && return 0
        sleep 1
    done
    fail "$url antwortet nach $seconds s nicht"
}

check_host() {
    local host=$1
    getent hosts "$host" > /dev/null || fail "$host ist nicht auflösbar"
    if [ "$host" != localhost ]; then
        getent hosts "$host" | grep -qE '^(127\.|::1)' ||
            fail "$host zeigt auf diesem Rechner nicht auf 127.0.0.1. API und Web-App erreichen Keycloak sonst nicht unter $host. Abhilfe: '127.0.0.1 $host' in /etc/hosts (unter WSL zusätzlich generateHosts = false in /etc/wsl.conf)"
    fi
}

prepare_worktree() {
    local ref=$1
    git -C "$repo" fetch -q origin
    if [ -d "$worktree" ]; then
        [ -z "$(git -C "$worktree" status --porcelain --untracked-files=no)" ] ||
            fail "$worktree hat lokale Änderungen, bitte erst prüfen"
        git -C "$worktree" checkout -q --detach "$ref"
    else
        git -C "$repo" worktree add -q --detach "$worktree" "$ref"
    fi
    echo "Stand: $(git -C "$worktree" log --oneline -1)"
}

write_web_env() {
    local host=$1
    sed -e "s|^AUTH_SECRET=.*|AUTH_SECRET=$(secret auth-secret)|" \
        -e "s|^KEYCLOAK_ISSUER=.*|KEYCLOAK_ISSUER=$(issuer "$host")|" \
        "$worktree/apps/web/.env.example" > "$worktree/apps/web/.env.local"
}

start_containers() {
    if port_open 5432 && port_open 8180; then
        echo "Postgres und Keycloak laufen schon, Docker bleibt unverändert"
    else
        (cd "$worktree" && docker compose up -d --build db mailpit keycloak)
    fi
    wait_for http://localhost:8180/realms/nehemia 120
}

keycloak_request() {
    local method=$1 path=$2
    shift 2
    curl -sf -X "$method" -H "Authorization: Bearer $keycloak_token" -H 'Content-Type: application/json' "$@" \
        "http://localhost:8180/admin/realms/nehemia/$path"
}

sign_in_to_keycloak() {
    keycloak_token=$(curl -sf http://localhost:8180/realms/master/protocol/openid-connect/token "${keycloak_admin[@]}" | jq -r .access_token)
}

keycloak_client_id() { keycloak_request GET "clients?clientId=$1" | jq -r '.[0].id // empty'; }

allow_host_in_keycloak() {
    local host=$1 client_id client
    client_id=$(keycloak_client_id nehemia-web)
    client=$(keycloak_request GET "clients/$client_id" |
        jq --arg web "http://$host:3000" '.baseUrl = $web | .redirectUris = (.redirectUris + [$web + "/*"] | unique) | .webOrigins = (.webOrigins + [$web] | unique)')
    keycloak_request PUT "clients/$client_id" --data "$client"
    echo "Keycloak erlaubt http://$host:3000"
}

# Der Realm-Import überschreibt einen vorhandenen Realm nicht, ein älterer kennt den Client der API deshalb noch nicht.
add_api_client_to_keycloak() {
    local definition client_id account_id management_id role
    definition=$(jq -c '.clients[] | select(.clientId == "nehemia-api")' "$worktree/keycloak/nehemia-realm.json")
    [ -n "$definition" ] || return 0
    client_id=$(keycloak_client_id nehemia-api)
    if [ -z "$client_id" ]; then
        keycloak_request POST clients --data "$definition"
        client_id=$(keycloak_client_id nehemia-api)
        echo "Keycloak hat den Client nehemia-api bekommen"
    fi
    account_id=$(keycloak_request GET "clients/$client_id/service-account-user" | jq -r .id)
    management_id=$(keycloak_client_id realm-management)
    role=$(keycloak_request GET "clients/$management_id/roles/manage-users")
    keycloak_request POST "users/$account_id/role-mappings/clients/$management_id" --data "[$role]"
    keycloak_request POST "clients/$client_id/scope-mappings/clients/$management_id" --data "[$role]"
}

# Leer bei einem Stand, der noch kein eigenes Login-Theme hat.
expected_login_theme() { jq -r '.loginTheme // empty' "$worktree/keycloak/nehemia-realm.json"; }

# Der Import ändert einen vorhandenen Realm nicht, deshalb werden diese Einstellungen nachgetragen.
apply_realm_settings() {
    local realm settings
    [ -n "$(expected_login_theme)" ] || return 0
    realm=$(curl -sf -H "Authorization: Bearer $keycloak_token" http://localhost:8180/admin/realms/nehemia)
    settings=$(jq --argjson realm "$realm" '{
            loginTheme,
            emailTheme,
            actionTokenGeneratedByUserLifespan,
            internationalizationEnabled,
            supportedLocales,
            defaultLocale,
            smtpServer: (if ($realm.smtpServer // {}) == {} then .smtpServer else $realm.smtpServer end)
        } | with_entries(select(.value != null))' "$worktree/keycloak/nehemia-realm.json")
    curl -sf -X PUT -H "Authorization: Bearer $keycloak_token" -H 'Content-Type: application/json' --data "$settings" \
        http://localhost:8180/admin/realms/nehemia
    echo "Keycloak hat die Einstellungen für Anmeldeseite und E-Mails"
}

prepare() {
    local host=$1 ref=${2:-origin/main}
    check_host "$host"
    for port in 3000 8000; do
        port_open "$port" && fail "Port $port ist belegt. Laufende API oder Web-App erst beenden"
    done
    prepare_worktree "$ref"
    write_web_env "$host"
    start_containers
    curl -sf -o /dev/null "$(issuer "$host")" || fail "Keycloak ist unter $(issuer "$host") nicht erreichbar"
    sign_in_to_keycloak
    allow_host_in_keycloak "$host"
    add_api_client_to_keycloak
    apply_realm_settings
    (cd "$worktree" && pnpm install --frozen-lockfile > /dev/null && pnpm --filter @repo/api-client generate > /dev/null)
    echo "Vorbereitet. Jetzt 'api $host' und 'web' im Hintergrund starten."
}

run_api() {
    local host=$1
    cd "$worktree/api"
    KEYCLOAK_ISSUER=$(issuer "$host") \
        NEHEMIA_WEB_URL="http://$host:3000" \
        NEHEMIA_ADMIN_EMAIL=planer@nehemia.local \
        NEHEMIA_LINK_KEY=$(secret link-key) \
        exec ./gradlew run --console=plain
}

run_web() {
    cd "$worktree"
    exec pnpm turbo run dev --filter=web
}

check() {
    local host=$1 cookies keycloak_cookies sign_in login_page compose_directory form callback
    wait_for "http://$host:8000/api/v1/persons" 180
    wait_for "http://$host:3000/anmelden" 120
    cookies=$(mktemp) keycloak_cookies=$(mktemp)
    trap 'rm -f "$cookies" "$keycloak_cookies"' RETURN
    sign_in=$(curl -s -c "$cookies" -b "$cookies" -o /dev/null -w '%{redirect_url}' "http://$host:3000/anmelden?callbackUrl=%2Fveranstaltungen")
    case $sign_in in "$(issuer "$host")"/*) ;; *) fail "Anmeldung leitet nicht auf $(issuer "$host") weiter, sondern auf '$sign_in'" ;; esac
    login_page=$(curl -s -c "$keycloak_cookies" -b "$keycloak_cookies" "$sign_in")
    if [ -z "$(expected_login_theme)" ]; then
        form=$(grep -o 'action="[^"]*"' <<<"$login_page" | head -1 | sed 's/^action="//; s/"$//; s/&amp;/\&/g')
    else
        if [[ $login_page != *'kcContext.themeName = "nehemia"'* ]]; then
            compose_directory=$(docker ps --filter publish=8180 --format '{{.Label "com.docker.compose.project.working_dir"}}') || true
            fail "Die Anmeldeseite hat nicht das Theme nehemia. Der Container muss neu angelegt werden: in ${compose_directory:-$worktree} 'docker compose up -d --build keycloak' ausführen"
        fi
        # Das Formular entsteht erst im Browser, sein Ziel steht in den Daten der Seite.
        form=$(grep -o '"loginAction": "[^"]*"' <<<"$login_page" | head -1 | sed 's/^"loginAction": "//; s/"$//; s|\\/|/|g')
    fi
    callback=$(curl -s -c "$keycloak_cookies" -b "$keycloak_cookies" -o /dev/null -w '%{redirect_url}' \
        --data-urlencode username=planer@nehemia.local --data-urlencode password=planer "$form")
    [ "$(curl -s -c "$cookies" -b "$cookies" -o /dev/null -w '%{redirect_url}' "$callback")" = "http://$host:3000/veranstaltungen" ] ||
        fail "Rücksprung nach der Anmeldung schlägt fehl, Log der Web-App prüfen"
    [ "$(curl -s -b "$cookies" -o /dev/null -w '%{http_code}' "http://$host:3000/veranstaltungen")" = 200 ] ||
        fail "/veranstaltungen lädt nach der Anmeldung nicht"
    echo "OK: http://$host:3000 läuft, Anmeldung mit planer@nehemia.local / planer"
}

case ${1:-} in
    prepare) prepare "${2:?Host fehlt}" "${3:-}" ;;
    api) run_api "${2:?Host fehlt}" ;;
    web) run_web ;;
    check) check "${2:?Host fehlt}" ;;
    *) fail "Aufruf: lauf.sh prepare <host> [ref] | api <host> | web | check <host>" ;;
esac
