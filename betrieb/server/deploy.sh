#!/usr/bin/env bash
# Deployment auf dem Server, installiert als /usr/local/sbin/nehemia-deploy (ANLEITUNG.md).
# Aufruf: nehemia-deploy <commit>, auf der Standardeingabe optional ein Token für die GitHub Container Registry.
set -euo pipefail
export LC_ALL=C
# Bricht die SSH-Verbindung ab, soll das Deployment trotzdem zu Ende laufen.
trap '' HUP PIPE
umask 077

# Die Variablen kommen nur in Tests zum Einsatz: sudo reicht keine Umgebung des Aufrufers durch.
datenverzeichnis=${NEHEMIA_DATENVERZEICHNIS:-/var/lib/nehemia}
umgebungsdatei=${NEHEMIA_UMGEBUNGSDATEI:-/etc/nehemia/nehemia.env}
sicherungsverzeichnis=${NEHEMIA_SICHERUNGSVERZEICHNIS:-/var/backups/nehemia/deployment}
projekt=${NEHEMIA_PROJEKT:-nehemia-produktion}
wartezeit=${NEHEMIA_WARTEZEIT_SEKUNDEN:-420}

readonly IMAGE_PRAEFIX=ghcr.io/cedosw/nehemia
readonly AUFBEWAHRTE_SICHERUNGEN=5

zuletzt_gestartet=$datenverzeichnis/stack
zuletzt_gesund=$datenverzeichnis/gesund

melden() { echo "nehemia-deploy: $*" || true; }
abbrechen() { echo "nehemia-deploy: $*" >&2 || true; exit 1; }

compose() {
    local verzeichnis=$1 version=$2
    shift 2
    NEHEMIA_VERSION=$version docker compose --project-name "$projekt" --project-directory "$verzeichnis" \
        --env-file "$umgebungsdatei" --file "$verzeichnis/compose.yml" "$@" </dev/null
}

# Keycloak und Postgres, weil Keycloak von der Datenbank abhängt und deren Image deshalb mit ausgegeben wird.
images_mit_daten() {
    compose "$1" "$2" config --images keycloak | sort
}

[[ $# -eq 1 && $1 =~ ^[0-9a-f]{40}$ ]] \
    || abbrechen "Aufruf: nehemia-deploy <commit>. Erwartet wird die vollständige Commit-Kennung (40 Zeichen, 0-9 und a-f)."
version=$1

registry_token=""
if [[ ! -t 0 ]]; then
    IFS= read -r registry_token || true
fi

mkdir -p "$datenverzeichnis" "$sicherungsverzeichnis"
exec 9>"$datenverzeichnis/sperre"
flock --nonblock 9 || abbrechen "Es läuft schon ein Deployment."

arbeitsverzeichnis=$(mktemp -d)
trap 'rm -rf "${arbeitsverzeichnis:?}"' EXIT

images_holen() {
    local teil image fehlende=()
    for teil in api web betrieb; do
        image=$IMAGE_PRAEFIX-$teil:$version
        docker image inspect "$image" >/dev/null 2>&1 || fehlende+=("$image")
    done
    ((${#fehlende[@]})) || return 0

    if [[ -n $registry_token ]]; then
        # Die Anmeldung verschwindet mit dem Arbeitsverzeichnis, auf dem Server bleibt kein Zugang zur Registry.
        export DOCKER_CONFIG=$arbeitsverzeichnis/docker
        printf '%s' "$registry_token" | docker login ghcr.io --username github-actions --password-stdin >/dev/null
    fi
    for image in "${fehlende[@]}"; do
        docker pull --quiet "$image" </dev/null
    done
}

konfiguration_entpacken() {
    local container
    mkdir "$neue_konfiguration"
    container=$(docker create "$IMAGE_PRAEFIX-betrieb:$version" nicht-ausgefuehrt)
    docker cp "$container:/konfiguration/." "$neue_konfiguration"
    docker rm "$container" >/dev/null
}

datenbanken_sichern() {
    docker volume inspect "${projekt}_postgres_data" >/dev/null 2>&1 || {
        melden "Erster Start, noch keine Datenbank zu sichern."
        return 0
    }
    local konfiguration=$zuletzt_gestartet
    [[ -f $konfiguration/compose.yml ]] || konfiguration=$neue_konfiguration
    compose "$konfiguration" "$version" up --detach --no-build --wait --wait-timeout "$wartezeit" db

    # Reste abgebrochener Sicherungen. Die Sperre schließt aus, dass gerade eine entsteht.
    rm -rf "${sicherungsverzeichnis:?}"/*.unvollstaendig

    local sicherung datenbank
    sicherung=$sicherungsverzeichnis/$(date -u +%Y%m%dT%H%M%S.%NZ)
    mkdir "$sicherung.unvollstaendig"
    for datenbank in nehemia keycloak; do
        compose "$konfiguration" "$version" exec -T db pg_dump --username=postgres --format=custom "$datenbank" \
            >"$sicherung.unvollstaendig/$datenbank.dump"
    done
    mv "$sicherung.unvollstaendig" "$sicherung"
    melden "Datenbanken gesichert in $sicherung"

    local sicherungen
    mapfile -t sicherungen < <(find "$sicherungsverzeichnis" -mindepth 1 -maxdepth 1 -type d -name '*Z' | sort)
    while ((${#sicherungen[@]} > AUFBEWAHRTE_SICHERUNGEN)); do
        rm -rf "${sicherungen[0]:?}"
        sicherungen=("${sicherungen[@]:1}")
    done
}

# Kopiert in die vorhandenen Verzeichnisse und Dateien, weil die Container an deren Inodes hängen.
konfiguration_uebernehmen() {
    local quelle=$1 datei
    mkdir -p "$zuletzt_gestartet" || return 1
    while IFS= read -r -d '' datei; do
        [[ -e $quelle/$datei ]] || rm "${zuletzt_gestartet:?}/${datei:?}" || return 1
    done < <(cd "$zuletzt_gestartet" && find . -type f -print0)
    cp -R "$quelle/." "$zuletzt_gestartet/" || return 1
    # Keycloak und Postgres lesen ihre Dateien nicht als root.
    chmod -R a+rX "$zuletzt_gestartet"
}

caddy_neu_laden() {
    local versuch
    for versuch in 1 2 3 4 5; do
        compose "$zuletzt_gestartet" "$1" exec -T caddy caddy reload --config /etc/caddy/Caddyfile && return 0
        sleep "$versuch"
    done
    return 1
}

# Wird als Bedingung aufgerufen, darin wirkt `set -e` nicht, deshalb die Kette mit &&.
starten() {
    local konfiguration=$1 zu_startende_version=$2
    konfiguration_uebernehmen "$konfiguration" \
        && compose "$zuletzt_gestartet" "$zu_startende_version" \
            up --detach --no-build --remove-orphans --wait --wait-timeout "$wartezeit" \
        && caddy_neu_laden "$zu_startende_version"
}

als_gesund_merken() {
    rm -rf "${zuletzt_gesund:?}.neu"
    cp -R "$zuletzt_gestartet" "$zuletzt_gesund.neu"
    echo "$version" >"$zuletzt_gesund.neu/version"
    rm -rf "${zuletzt_gesund:?}"
    mv "$zuletzt_gesund.neu" "$zuletzt_gesund"
}

# Behält die Images der neuen und der vorigen Version, sonst läuft die Platte voll. Von Hand vergebene Tags bleiben.
alte_images_entfernen() {
    local image
    while IFS= read -r image; do
        [[ $image == "$IMAGE_PRAEFIX"-* && ${image##*:} =~ ^[0-9a-f]{40}$ ]] || continue
        [[ ${image##*:} == "$version" || ${image##*:} == "$vorige_version" ]] && continue
        docker image rm "$image" >/dev/null 2>&1 || true
    done < <(docker image ls --format '{{.Repository}}:{{.Tag}}')
}

neue_konfiguration=$arbeitsverzeichnis/konfiguration

melden "Hole Version $version"
images_holen
konfiguration_entpacken
compose "$neue_konfiguration" "$version" pull --quiet --policy missing caddy keycloak db

vorige_version=""
[[ ! -f $zuletzt_gesund/version ]] || vorige_version=$(<"$zuletzt_gesund/version")

# Zurück geht es nur, wenn seit der letzten gesunden Version kein anderes Keycloak oder Postgres an den Daten war,
# auch nicht durch ein abgebrochenes Deployment.
rueckweg_erlaubt=false
if [[ -n $vorige_version ]]; then
    images_der_neuen=$(images_mit_daten "$neue_konfiguration" "$version")
    images_der_gestarteten=$(images_mit_daten "$zuletzt_gestartet" "$version")
    images_der_vorigen=$(images_mit_daten "$zuletzt_gesund" "$vorige_version")
    [[ $images_der_neuen != "$images_der_vorigen" || $images_der_gestarteten != "$images_der_vorigen" ]] \
        || rueckweg_erlaubt=true
fi

datenbanken_sichern

melden "Starte Version $version"
if starten "$neue_konfiguration" "$version"; then
    als_gesund_merken
    alte_images_entfernen
    melden "Version $version läuft."
    exit 0
fi

melden "Version $version ist nicht gesund geworden."
compose "$zuletzt_gestartet" "$version" ps --all || true

[[ -n $vorige_version ]] || abbrechen "Es gibt keine vorige Version, zu der es zurückgehen könnte."
$rueckweg_erlaubt || abbrechen "Die Version von Keycloak oder Postgres hat sich geändert, deren Daten können schon \
umgestellt sein. Kein automatischer Rückweg auf $vorige_version, bitte nach ANLEITUNG.md von Hand prüfen."

melden "Gehe zurück auf Version $vorige_version"
starten "$zuletzt_gesund" "$vorige_version" \
    || abbrechen "Auch die vorige Version $vorige_version ist nicht gesund geworden, Nehemia braucht Hilfe von Hand."
abbrechen "Deployment von $version fehlgeschlagen, es läuft wieder $vorige_version."
