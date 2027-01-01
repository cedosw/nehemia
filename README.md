# Nehemia

Open-Source-Gemeindeverwaltung: Personen und Nutzerkonten mit Rollen, Veranstaltungen mit Diensteinteilung, Lieder mit
Noten und Akkorden und Mediendateien. Web-App für Planer, App für Mitarbeiter.

Mitwirken: [`CONTRIBUTING.md`](CONTRIBUTING.md). Sicherheitslücken: [`SECURITY.md`](SECURITY.md). Nehemia entsteht zu
einem großen Teil mit KI-Unterstützung (Claude Code).

| Teil | Ort | Prüfung |
|---|---|---|
| API (Kotlin, Ktor) | `api/` | `cd api && ./gradlew check` |
| Web-App (Next.js) | `apps/web/` | `pnpm turbo run check-types lint test --filter=web...` |
| Anmeldeseite (Keycloakify) | `apps/keycloak/` | `pnpm turbo run check-types lint test --filter=keycloak...` |
| Geteilte TS-Konfiguration | `packages/` | |
| Betrieb (Images, Compose, Caddy) | `betrieb/`, `api/Dockerfile`, `apps/web/Dockerfile`, `apps/keycloak/Dockerfile` | `cd betrieb && docker compose config` (mit `.env`), `betrieb/tests/deployment-test.sh` (mit Docker), `betrieb/tests/pfade-betroffen-test.sh` (mit `yq`), `betrieb/ci/stack-pruefen.sh <tag>` (gebaute Images, Ports 18443 und 8181 frei) |

## Lokal starten

```bash
docker compose up -d        # Postgres, Keycloak und Mailpit
cd api && ./gradlew run     # API auf http://localhost:8000
pnpm install && pnpm dev    # Web-App auf http://localhost:3000
```

Unter einem anderen Hostnamen, z. B. `devbox`, startet `/starten <host>`. Der Host muss auf dem Rechner selbst auf `127.0.0.1`
zeigen (`/etc/hosts`). Ein Token gilt nur für den Aussteller, über den sich der Browser angemeldet hat. Deshalb bekommen
Web-App und API `KEYCLOAK_ISSUER=http://<host>:8180/realms/nehemia` und rufen Keycloak darüber auch selbst auf. Die Web-App
bildet Umleitungen und die `redirect_uri` aus dem `Host`-Header der Anfrage, nicht aus dem Host, an den der Dev-Server
gebunden ist. Der Realm-Import (`--import-realm`) überschreibt einen vorhandenen Realm nicht: Weitere Hosts, die `/starten`
am laufenden Keycloak einträgt, bleiben bestehen. In `keycloak/nehemia-realm.json` steht nur `http://localhost:3000`.

Begriffe: `CONTEXT.md`. Entscheidungen: `docs/adr/`. Arbeitsablauf mit Claude Code: `docs/agents/issue-tracker.md`.

## Produktion

Wer Nehemia für die eigene Gemeinde betreibt, folgt `betrieb/ANLEITUNG.md` mit eigenem Server und eigener Domain.
In diesem Repo baut jeder Merge auf main die Images und deployt sie über GitHub Actions auf den Server. Einrichtung, Deployment,
Rückweg, Dumps einspielen und Upgrades stehen in `betrieb/ANLEITUNG.md`.

`betrieb/compose.yml` startet Nehemia aus Images unter einem Host: Caddy (TLS), Web-App unter `/`, API unter `/api/v1`,
Keycloak unter `/auth`, dazu ein Postgres mit den Datenbanken `nehemia` und `keycloak`. Alle Einstellungen stehen in
`betrieb/.env`, auf dem Server in `/etc/nehemia/nehemia.env`. Die Vorlage mit Hinweisen ist `betrieb/.env.example`.

```bash
cd betrieb
cp .env.example .env        # ausfüllen
docker compose build        # API, Web-App und Keycloak
docker compose up -d --wait
```

Der Realm aus `betrieb/keycloak/nehemia-realm.json` wird nur importiert, solange es ihn noch nicht gibt. Spätere
Änderungen macht man in der Admin-Konsole und trägt sie in der Datei nach. Die Admin-Konsole ist nur über Port 8181 auf
dem Server selbst erreichbar: `ssh -L 8181:localhost:8181 <server>`, dann http://localhost:8181/auth/admin/. Dort legt man
nur das erste Konto an, weitere richtet ein Admin in der Web-App ein (`betrieb/ANLEITUNG.md`).

Test auf dem eigenen Rechner: in `.env` `NEHEMIA_HOST=nehemia.internal` und
`COMPOSE_FILE=compose.yml:compose.lokal.yml` setzen und `127.0.0.1 nehemia.internal` in `/etc/hosts` eintragen. Caddy
stellt dann ein Zertifikat seiner eigenen CA aus, dem der Browser erst nach Bestätigung vertraut. Die Ports 80, 443 und
8181 müssen frei sein.

## Anmeldung (Keycloak)

Die API verlangt für `/api/v1/*` ein Bearer-Token eines Kontozugangs aus Keycloak (`docs/adr/0004-*`). `docker compose up`
startet Keycloak auf http://localhost:8180 (Admin-Konsole: `admin` / `admin0815`) und importiert den Entwicklungs-Realm
`nehemia` aus `keycloak/nehemia-realm.json`: Client `nehemia-web`, Client `nehemia-api` (die API richtet damit Konten
ein), Selbstregistrierung aus, Testkonto
`planer@nehemia.local` mit Passwort `planer`. E-Mails wie „Passwort vergessen“ landen in Mailpit.

### Anmeldeseite

Das Login-Theme `nehemia` entsteht mit Keycloakify in `apps/keycloak` aus den Bausteinen von `@repo/ui` (ADR 0007).
`apps/keycloak/Dockerfile` baut daraus ein Keycloak-Image, das `docker compose` und der Betrieb nutzen. Nach einer
Änderung am Theme baut `docker compose up -d --build keycloak` neu. Weil der Import einen vorhandenen Realm nicht
ändert, trägt `/starten` in einem älteren Realm die Einstellungen für Anmeldeseite und E-Mails nach. Ansehen ohne
Keycloak: alle Seiten stehen im Storybook (`pnpm --filter @repo/ui storybook`, „Anmeldeseite“).

### Keycloak anheben

1. Prüfen, dass Keycloakify die neue Version unterstützt (Releases von Keycloakify), bei Bedarf Keycloakify mit anheben.
2. Die Version in `apps/keycloak/Dockerfile` und im Tag des Images in `betrieb/compose.yml` anheben,
   `betrieb/tests/deployment-test.sh` prüft, dass beide übereinstimmen.
3. Neue Texte von Keycloak mit „Sie“ überschreiben, die der Anmeldeseite in `apps/keycloak/src/login/i18n.ts`, die des
   E-Mail-Themes in `apps/keycloak/src/email/messages/messages_de.properties`. Dafür zuerst die deutschen E-Mail-Texte
   der neuen Version nach `apps/keycloak/test/` holen und den Ordner der alten Version löschen, dann nennt der Test
   fehlende Texte. `<tag>` ist der Tag im Dockerfile, `<version>` derselbe ohne den Nachsatz `-<n>`:

   ```bash
   mkdir apps/keycloak/test/keycloak-<version>
   docker run --rm --entrypoint cat quay.io/keycloak/keycloak:<tag> \
     /opt/keycloak/lib/lib/main/org.keycloak.keycloak-themes-<version>.jar > themes.jar
   unzip -p themes.jar theme/base/email/messages/messages_de.properties \
     > apps/keycloak/test/keycloak-<version>/email_messages_de.properties
   rm themes.jar
   ```
4. Image bauen und die Seiten durchklicken, auch „Passwort vergessen“ samt E-Mail in Mailpit und den zweiten Faktor.

Die API liest die Einstellungen aus Umgebungsvariablen:

| Variable | Bedeutung | Standard (lokal) |
|---|---|---|
| `APPLICATION_VERSION` | Version, die `GET /health` nennt | `development` |
| `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD` | Verbindung zu Postgres | `localhost`, `5432`, `nehemia`, `nehemia`, `nehemia` |
| `KEYCLOAK_ISSUER` | Issuer des Realms, daraus ergibt sich die Adresse der Schlüssel | `http://localhost:8180/realms/nehemia` |
| `KEYCLOAK_CLIENT_ID` | Client, dessen Access-Tokens die API annimmt (`azp`) | `nehemia-web` |
| `NEHEMIA_KEYCLOAK_URL` | Adresse, unter der die API Keycloak zum Einrichten von Konten erreicht, ohne `/realms/…`. Der Realm kommt aus `KEYCLOAK_ISSUER` | `http://localhost:8180`, in `betrieb/compose.yml` `http://keycloak:8080/auth` |
| `NEHEMIA_KEYCLOAK_CLIENT_SECRET` | Secret des Clients `nehemia-api`. Ist es falsch, scheitert nur das Einrichten von Konten | `nehemia-api-lokal` (aus `keycloak/nehemia-realm.json`), in Produktion Pflicht |
| `NEHEMIA_ADMIN_EMAIL` | Erster Admin: Kontozugang mit dieser (verifizierten) E-Mail hat alle Berechtigungen, Person und Nutzer werden beim ersten Aufruf angelegt. Weitere Admins vergibt man in der Web-App | nicht gesetzt, lokal `NEHEMIA_ADMIN_EMAIL=planer@nehemia.local ./gradlew run` |
| `NEHEMIA_LINK_KEY` | Schlüssel für die gespeicherten persönlichen Links, 32 Zufallsbytes als Base64, Pflicht | einmal mit `openssl rand -base64 32` erzeugen und dauerhaft setzen, z. B. in `.env`. Ein neuer Schlüssel pro Start macht gespeicherte Links unlesbar (`GET` antwortet dann `404`, der Fehler steht im Log) |
| `NEHEMIA_SMTP_HOST`, `NEHEMIA_SMTP_PORT` | SMTP-Server für Benachrichtigungen | `localhost`, `1025` (Mailpit aus `docker compose`, Oberfläche http://localhost:8025) |
| `NEHEMIA_SMTP_USER`, `NEHEMIA_SMTP_PASSWORD` | Anmeldung am SMTP-Server, mit Benutzer nutzt die API Anmeldung und STARTTLS | nicht gesetzt |
| `NEHEMIA_SMTP_FROM` | Absenderadresse | `nehemia@localhost` |
| `NEHEMIA_EXPO_ACCESS_TOKEN` | Zugangstoken des Expo Push Service (Push-Benachrichtigungen an die App) | nicht gesetzt, der Dienst nimmt dann nur Pushes ohne erweiterte Sicherheit an |
| `NEHEMIA_EXPO_PUSH_BASE_URL` | Basisadresse der Expo-API, die API hängt `/push/send` und `/push/getReceipts` an | `https://exp.host/--/api/v2` |
| `NEHEMIA_WEB_URL` | Adresse der Web-App für persönliche Links (`…/l/{token}`) und Kalenderabos (`…/api/v1/calendar/{token}.ics`) | `http://localhost:3000` |
| `NEHEMIA_GEMEINDE_NAME` | Name der Gemeinde im Kalenderabo | nicht gesetzt, das Abo heißt dann „Nehemia“ |

`directAccessGrantsEnabled` und `sslRequired: none` im Realm sind nur für die Entwicklung und müssen in Produktion aus
sein.

Token des Testkontos holen und die API aufrufen:

```bash
TOKEN=$(curl -s http://localhost:8180/realms/nehemia/protocol/openid-connect/token \
  -d grant_type=password -d client_id=nehemia-web \
  -d username=planer@nehemia.local -d password=planer | jq -r .access_token)
curl -H "Authorization: Bearer $TOKEN" http://localhost:8000/api/v1/persons
```

## Lizenz

Copyright (C) 2026 Cedric Oswald und Christian Oswald

Nehemia ist freie Software unter der GNU Affero General Public License, Version 3 oder einer späteren Version
(`AGPL-3.0-or-later`), siehe [`LICENSE`](LICENSE). Wer Nehemia verändert und anderen zur Verfügung stellt, auch als
Webdienst, muss ihnen den Quellcode seiner Fassung unter derselben Lizenz anbieten.

Die meisten Skills unter `.claude/skills/` stammen aus [mattpocock/skills](https://github.com/mattpocock/skills) und
stehen unter der MIT-Lizenz, siehe [`.claude/skills/THIRD_PARTY.md`](.claude/skills/THIRD_PARTY.md).
