# Nehemia

Gemeindeverwaltung der FeG Saarbrücken.

| Teil | Ort | Prüfung |
|---|---|---|
| API (Kotlin, Ktor) | `api/` | `cd api && ./gradlew check` |
| Web-App (Next.js) | `apps/web/` | `pnpm turbo run check-types lint test --filter=web` |
| Geteilte TS-Konfiguration | `packages/` | |

## Lokal starten

```bash
docker compose up -d        # Postgres, MinIO und Keycloak
cd api && ./gradlew run     # API auf http://localhost:8000
pnpm install && pnpm dev    # Web-App auf http://localhost:3000
```

Begriffe: `CONTEXT.md`. Entscheidungen: `docs/adr/`. Arbeitsablauf mit Claude Code: `docs/agents/issue-tracker.md`.

## Anmeldung (Keycloak)

Die API verlangt für `/api/v1/*` ein Bearer-Token eines Kontozugangs aus Keycloak (`docs/adr/0004-*`). `docker compose up`
startet Keycloak auf http://localhost:8180 (Admin-Konsole: `admin` / `admin0815`) und importiert den Entwicklungs-Realm
`nehemia` aus `keycloak/nehemia-realm.json`: Client `nehemia-web`, Selbstregistrierung aus, Testkonto
`planer@nehemia.local` mit Passwort `planer`.

Die API liest die Einstellungen aus Umgebungsvariablen:

| Variable | Bedeutung | Standard (lokal) |
|---|---|---|
| `KEYCLOAK_ISSUER` | Issuer des Realms, daraus ergibt sich die Adresse der Schlüssel | `http://localhost:8180/realms/nehemia` |
| `KEYCLOAK_CLIENT_ID` | Client, dessen Access-Tokens die API annimmt (`azp`) | `nehemia-web` |
| `NEHEMIA_ADMIN_EMAIL` | Kontozugang mit dieser (verifizierten) E-Mail hat alle Berechtigungen, Person und Nutzer werden beim ersten Aufruf angelegt | nicht gesetzt, lokal `NEHEMIA_ADMIN_EMAIL=planer@nehemia.local ./gradlew run` |
| `NEHEMIA_LINK_KEY` | Schlüssel für die gespeicherten persönlichen Links, 32 Zufallsbytes als Base64, Pflicht | einmal mit `openssl rand -base64 32` erzeugen und dauerhaft setzen, z. B. in `.env`. Ein neuer Schlüssel pro Start macht gespeicherte Links unlesbar (`GET` antwortet dann `404`, der Fehler steht im Log) |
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
