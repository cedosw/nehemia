#!/usr/bin/env bash
# Läuft nur beim ersten Start mit leerem Volume.
set -euo pipefail

psql --username "$POSTGRES_USER" --dbname postgres --set ON_ERROR_STOP=1 \
    --set nehemia_password="$NEHEMIA_DB_PASSWORD" \
    --set keycloak_password="$KEYCLOAK_DB_PASSWORD" <<'SQL'
CREATE ROLE nehemia LOGIN PASSWORD :'nehemia_password';
CREATE DATABASE nehemia OWNER nehemia;
REVOKE CONNECT ON DATABASE nehemia FROM PUBLIC;

CREATE ROLE keycloak LOGIN PASSWORD :'keycloak_password';
CREATE DATABASE keycloak OWNER keycloak;
REVOKE CONNECT ON DATABASE keycloak FROM PUBLIC;
SQL
