#!/usr/bin/env bash
# Nur bis zum Livegang: leert die Datenbank von Nehemia und startet die API neu. Keycloak bleibt unberührt.
# Installiert als /usr/local/sbin/nehemia-datenbank-zuruecksetzen (ANLEITUNG.md).
set -euo pipefail

datenverzeichnis=${NEHEMIA_DATENVERZEICHNIS:-/var/lib/nehemia}
umgebungsdatei=${NEHEMIA_UMGEBUNGSDATEI:-/etc/nehemia/nehemia.env}
projekt=${NEHEMIA_PROJEKT:-nehemia-produktion}
wartezeit=${NEHEMIA_WARTEZEIT_SEKUNDEN:-420}

abbrechen() { echo "nehemia-datenbank-zuruecksetzen: $*" >&2; exit 1; }

[[ -f $datenverzeichnis/gesund/version ]] || abbrechen "Noch nie erfolgreich deployed, es gibt nichts zurückzusetzen."
version=$(<"$datenverzeichnis/gesund/version")

compose() {
    NEHEMIA_VERSION=$version docker compose --project-name "$projekt" \
        --project-directory "$datenverzeichnis/stack" --env-file "$umgebungsdatei" \
        --file "$datenverzeichnis/stack/compose.yml" "$@"
}

echo "Alle Daten in der Datenbank von Nehemia werden unwiderruflich gelöscht."
read -r -p "Zum Bestätigen 'nehemia' eingeben: " antwort || antwort=""
[[ $antwort == nehemia ]] || abbrechen "Abgebrochen, nichts geändert."

exec 9>"$datenverzeichnis/sperre"
flock --nonblock 9 || abbrechen "Es läuft gerade ein Deployment."

compose stop api
compose exec -T db psql --username=postgres --dbname=postgres --set=ON_ERROR_STOP=1 <<'SQL'
DROP DATABASE IF EXISTS nehemia WITH (FORCE);
CREATE DATABASE nehemia OWNER nehemia;
REVOKE CONNECT ON DATABASE nehemia FROM PUBLIC;
SQL
compose up --detach --no-build --wait --wait-timeout "$wartezeit" api
echo "Datenbank geleert, API läuft wieder."
