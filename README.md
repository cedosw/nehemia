# Nehemia

Gemeindeverwaltung der FeG Saarbrücken.

| Teil | Ort | Prüfung |
|---|---|---|
| API (Kotlin, Ktor) | `api/` | `cd api && ./gradlew check` |
| Web-App (Next.js) | `apps/web/` | `pnpm turbo run check-types lint test --filter=web` |
| Geteilte TS-Konfiguration | `packages/` | |

## Lokal starten

```bash
docker compose up -d        # Postgres und MinIO
cd api && ./gradlew run     # API auf http://localhost:8000
pnpm install && pnpm dev    # Web-App auf http://localhost:3000
```

Begriffe: `CONTEXT.md`. Entscheidungen: `docs/adr/`. Arbeitsablauf mit Claude Code: `docs/agents/issue-tracker.md`.
