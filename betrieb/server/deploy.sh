#!/usr/bin/env bash
# Deployment auf dem Server, installiert als /usr/local/sbin/nehemia-deploy (ANLEITUNG.md).
# Aufruf: nehemia-deploy [--aeltere-version-erlauben] <commit>, auf der Standardeingabe optional ein Token für die
# GitHub Container Registry.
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
erreichbarkeit_sekunden=${NEHEMIA_ERREICHBARKEIT_SEKUNDEN:-180}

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

# Vom Image-Tag zählt nur die Versionsnummer am Anfang, eine Variante wie -alpine ist keine neuere Version.
versionsnummer_des_images() {
    local konfiguration=$1 dienst=$2 image_der_datenbank image
    image_der_datenbank=$(compose "$konfiguration" "$version" config --images db)
    image=$image_der_datenbank
    if [[ $dienst == keycloak ]]; then
        image=$(images_mit_daten "$konfiguration" "$version" | grep -vxF -- "$image_der_datenbank")
    fi
    image=${image%@*}
    local tag=${image##*:}
    # Der Commit hinter der Version gehört nicht zu ihr, auch wenn er mit Ziffern beginnt.
    [[ ! $tag =~ -[0-9a-f]{40}$ ]] || tag=${tag%-*}
    [[ $tag =~ ^[0-9]+(\.[0-9]+)*(-[0-9]+)? ]] || abbrechen "Keine Versionsnummer im Image $image von $dienst."
    echo "${BASH_REMATCH[0]}"
}

# Gleiche Versionsnummern heißt: An den Daten war kein anderes Keycloak und Postgres. Das Theme darf sich unterscheiden.
# Läuft in $(…), darin wirkt `set -e` nicht, deshalb `|| return 1`.
versionsnummern_mit_daten() {
    local konfiguration=$1 keycloak db
    keycloak=$(versionsnummer_des_images "$konfiguration" keycloak) || return 1
    db=$(versionsnummer_des_images "$konfiguration" db) || return 1
    echo "keycloak $keycloak, db $db"
}

aeltere_version_ablehnen() {
    [[ -f $zuletzt_gestartet/compose.yml ]] || return 0
    local dienst neu gestartet aelter=""
    for dienst in keycloak db; do
        neu=$(versionsnummer_des_images "$neue_konfiguration" "$dienst")
        gestartet=$(versionsnummer_des_images "$zuletzt_gestartet" "$dienst")
        [[ $neu == "$gestartet" || $(printf '%s\n' "$neu" "$gestartet" | sort -V | head -n 1) != "$neu" ]] \
            || aelter+=" $dienst $neu statt $gestartet."
    done
    [[ -n $aelter ]] || return 0
    if $aeltere_version_erlaubt; then
        melden "Übersteuerung: Starte eine ältere Version auf neueren Daten:$aelter"
        return 0
    fi
    abbrechen "Version $version ist älter als die zuletzt gestartete:$aelter Ein älteres Keycloak oder Postgres kann \
neuere Daten beschädigen, nichts geändert. Weiter nach ANLEITUNG.md, Abschnitt \"Rückweg\"."
}

# Über den Schlüssel von GitHub kommt alles als ein einziges Argument an, die Übersteuerung also nie.
aeltere_version_erlaubt=false
if [[ ${1:-} == --aeltere-version-erlauben ]]; then
    [[ ${SUDO_USER:-} != deploy ]] || abbrechen "Die Übersteuerung geht nur in einer Root-Shell auf dem Server."
    aeltere_version_erlaubt=true
    shift
fi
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
    # Auch ohne fehlendes Image: Das von Keycloak steht erst in der Konfiguration, die noch zu entpacken ist.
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
    # Ältere Versionen enthalten die Skripte noch nicht.
    docker cp "$container:/server/deploy.sh" "$skript_der_version" >/dev/null 2>&1 || true
    docker rm "$container" >/dev/null
}

vor_veraltetem_skript_warnen() {
    [[ -f $skript_der_version ]] || return 0
    cmp -s "$0" "$skript_der_version" && return 0
    # Muss am Zeilenanfang stehen, damit GitHub Actions daraus eine Warnung macht.
    echo "::warning title=nehemia-deploy veraltet::Das installierte Skript weicht von betrieb/server/deploy.sh der \
Version $version ab. Neu installieren nach betrieb/ANLEITUNG.md, Abschnitt \"Skripte installieren\"." || true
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

# Gibt nichts aus, wenn die Adresse mit einem der erwarteten Status antwortet, sonst die Beschreibung des Fehlschlags.
# Sie nennt nur den Pfad, weil die Logs des Deployments öffentlich sind.
fehlschlag_beim_abruf() {
    local host=$1 pfad=$2 status
    shift 2
    status=$(curl --silent --output /dev/null --max-time 10 --write-out '%{http_code}' "https://$host$pfad") || true
    [[ " $* " == *" $status "* ]] && return 0
    echo "$pfad antwortet mit $status (000 heißt: keine Verbindung oder kein gültiges Zertifikat)"
    return 1
}

oeffentlich_erreichbar() {
    local host frist letzter_fehlschlag=""
    host=$(compose "$zuletzt_gestartet" "$1" exec -T caddy printenv NEHEMIA_HOST) || return 1
    frist=$((SECONDS + erreichbarkeit_sekunden))
    until letzter_fehlschlag=$(fehlschlag_beim_abruf "$host" /favicon.ico 200) \
        && letzter_fehlschlag=$(fehlschlag_beim_abruf "$host" /api/v1/persons 200 401) \
        && letzter_fehlschlag=$(fehlschlag_beim_abruf "$host" /auth/realms/nehemia/.well-known/openid-configuration 200); do
        if ((SECONDS >= frist)); then
            melden "Nicht öffentlich erreichbar: $letzter_fehlschlag"
            return 1
        fi
        sleep 2
    done
}

# Wird als Bedingung aufgerufen, darin wirkt `set -e` nicht, deshalb die Kette mit &&.
starten() {
    local konfiguration=$1 zu_startende_version=$2
    konfiguration_uebernehmen "$konfiguration" \
        && compose "$zuletzt_gestartet" "$zu_startende_version" \
            up --detach --no-build --remove-orphans --wait --wait-timeout "$wartezeit" \
        && caddy_neu_laden "$zu_startende_version" \
        && oeffentlich_erreichbar "$zu_startende_version"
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
    local image commit
    while IFS= read -r image; do
        # Der Tag ist der Commit, bei Keycloak steht die Version davor.
        [[ $image == "$IMAGE_PRAEFIX"-* && ${image##*:} =~ (^|-)([0-9a-f]{40})$ ]] || continue
        commit=${BASH_REMATCH[2]}
        [[ $commit == "$version" || $commit == "$vorige_version" ]] && continue
        docker image rm "$image" >/dev/null 2>&1 || true
    done < <(docker image ls --format '{{.Repository}}:{{.Tag}}')
}

neue_konfiguration=$arbeitsverzeichnis/konfiguration
skript_der_version=$arbeitsverzeichnis/deploy.sh

melden "Hole Version $version"
images_holen
konfiguration_entpacken
vor_veraltetem_skript_warnen
aeltere_version_ablehnen
compose "$neue_konfiguration" "$version" pull --quiet --policy missing caddy keycloak db

vorige_version=""
[[ ! -f $zuletzt_gesund/version ]] || vorige_version=$(<"$zuletzt_gesund/version")

# Zurück geht es nur, wenn seit der letzten gesunden Version kein anderes Keycloak oder Postgres an den Daten war,
# auch nicht durch ein abgebrochenes Deployment.
rueckweg_erlaubt=false
if [[ -n $vorige_version ]]; then
    versionen_der_neuen=$(versionsnummern_mit_daten "$neue_konfiguration")
    versionen_der_gestarteten=$(versionsnummern_mit_daten "$zuletzt_gestartet")
    versionen_der_vorigen=$(versionsnummern_mit_daten "$zuletzt_gesund")
    [[ $versionen_der_neuen != "$versionen_der_vorigen" || $versionen_der_gestarteten != "$versionen_der_vorigen" ]] \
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
