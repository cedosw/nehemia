# Nehemia

Gemeindeverwaltung der FeG Saarbrücken.

| Teil | Ort | Prüfung |
|---|---|---|
| API (Kotlin, Ktor) | `api/` | `cd api && ./gradlew check` |
| Web-App (Next.js) | `apps/web/` | `pnpm turbo run check-types lint test --filter=web` |
| Geteilte TS-Konfiguration | `packages/` | |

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

## Anmeldung (Keycloak)

Die API verlangt für `/api/v1/*` ein Bearer-Token eines Kontozugangs aus Keycloak (`docs/adr/0004-*`). `docker compose up`
startet Keycloak auf http://localhost:8180 (Admin-Konsole: `admin` / `admin0815`) und importiert den Entwicklungs-Realm
`nehemia` aus `keycloak/nehemia-realm.json`: Client `nehemia-web`, Selbstregistrierung aus, Testkonto
`planer@nehemia.local` mit Passwort `planer`.

Die API liest die Einstellungen aus Umgebungsvariablen:

| Variable | Bedeutung | Standard (lokal) |
|---|---|---|
| `APPLICATION_VERSION` | Version, die `GET /health` nennt | `development` |
| `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD` | Verbindung zu Postgres | `localhost`, `5432`, `feg_sb`, `feg_sb`, `feg_sb` |
| `KEYCLOAK_ISSUER` | Issuer des Realms, daraus ergibt sich die Adresse der Schlüssel | `http://localhost:8180/realms/nehemia` |
| `KEYCLOAK_CLIENT_ID` | Client, dessen Access-Tokens die API annimmt (`azp`) | `nehemia-web` |
| `NEHEMIA_ADMIN_EMAIL` | Kontozugang mit dieser (verifizierten) E-Mail hat alle Berechtigungen, Person und Nutzer werden beim ersten Aufruf angelegt | nicht gesetzt, lokal `NEHEMIA_ADMIN_EMAIL=planer@nehemia.local ./gradlew run` |
| `NEHEMIA_LINK_KEY` | Schlüssel für die gespeicherten persönlichen Links, 32 Zufallsbytes als Base64, Pflicht | einmal mit `openssl rand -base64 32` erzeugen und dauerhaft setzen, z. B. in `.env`. Ein neuer Schlüssel pro Start macht gespeicherte Links unlesbar (`GET` antwortet dann `404`, der Fehler steht im Log) |
| `NEHEMIA_SMTP_HOST`, `NEHEMIA_SMTP_PORT` | SMTP-Server für Benachrichtigungen | `localhost`, `1025` (Mailpit aus `docker compose`, Oberfläche http://localhost:8025) |
| `NEHEMIA_SMTP_USER`, `NEHEMIA_SMTP_PASSWORD` | Anmeldung am SMTP-Server, mit Benutzer nutzt die API Anmeldung und STARTTLS | nicht gesetzt |
| `NEHEMIA_SMTP_FROM` | Absenderadresse | `nehemia@localhost` |
| `NEHEMIA_EXPO_ACCESS_TOKEN` | Zugangstoken des Expo Push Service (Push-Benachrichtigungen an die App) | nicht gesetzt, der Dienst nimmt dann nur Pushes ohne erweiterte Sicherheit an |
| `NEHEMIA_EXPO_PUSH_BASE_URL` | Basisadresse der Expo-API, die API hängt `/push/send` und `/push/getReceipts` an | `https://exp.host/--/api/v2` |
| `NEHEMIA_WEB_URL` | Adresse der Web-App für persönliche Links (`…/l/{token}`) | `http://localhost:3000` |

`directAccessGrantsEnabled` und `sslRequired: none` im Realm sind nur für die Entwicklung und müssen in Produktion aus
sein.

Token des Testkontos holen und die API aufrufen:

```bash
TOKEN=$(curl -s http://localhost:8180/realms/nehemia/protocol/openid-connect/token \
  -d grant_type=password -d client_id=nehemia-web \
  -d username=planer@nehemia.local -d password=planer | jq -r .access_token)
curl -H "Authorization: Bearer $TOKEN" http://localhost:8000/api/v1/persons
```
