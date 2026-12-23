# Konfiguration des Stacks als Image, damit sie unter derselben Version wie API und Web-App auf den Server kommt.
# Build-Kontext ist betrieb/.
FROM scratch
COPY compose.yml /konfiguration/compose.yml
COPY caddy /konfiguration/caddy
COPY keycloak /konfiguration/keycloak
COPY postgres /konfiguration/postgres
# Nur zum Vergleich mit dem installierten nehemia-deploy, das sich nicht selbst ersetzt.
COPY server /server
