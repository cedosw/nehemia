---
name: starten
description: "Die ganze Anwendung (Postgres, Keycloak, Mailpit, API, Web-App) lokal unter einem Hostnamen starten, z. B. devbox, damit sie auch von anderen Geräten erreichbar ist. Aufruf: /starten [host] [ref], Standard localhost und origin/main. Auch für: Anwendung neu starten, anderen Branch oder PR ausprobieren."
---

# Anwendung starten

Startet die Anwendung in einem eigenen Worktree `.claude/worktrees/lauf` auf dem Stand von `ref`. Standard ist
`origin/main`, ein PR-Branch geht als `origin/<branch>`. Der Haupt-Checkout bleibt unberührt. Die mechanischen Schritte
erledigt `.claude/skills/starten/lauf.sh`. Mit diesem Skill werden API und Web-App als zwei eigene
Hintergrund-Aufgaben gestartet, damit sie sich einzeln beenden und neu starten lassen.

## Warum alles am Hostnamen hängt

Die Anmeldung läuft über Keycloak, und ein Token gilt nur für den Aussteller, über den sich der Browser angemeldet
hat (`http://<host>:8180/realms/nehemia`). Deshalb bekommen Web-App und API `KEYCLOAK_ISSUER` mit genau diesem Host.
Sie rufen Keycloak darüber auch selbst auf. Der Host muss also auf diesem Rechner auf `127.0.0.1` zeigen. Eine
Tailscale- oder LAN-IP reicht nicht, weil der Rechner sich selbst darüber nicht erreicht. Die Anmeldung funktioniert
danach nur über diesen Host, nicht zusätzlich über `localhost`.

## Ablauf

1. Host und Ref aus den Argumenten nehmen, Standard `localhost` und `origin/main`.
2. Laufen API oder Web-App aus einem früheren Start dieser Session, diese Hintergrund-Aufgaben beenden. Fremde
   Prozesse auf den Ports 3000 und 8000 nicht beenden, sondern den Nutzer fragen.
3. `.claude/skills/starten/lauf.sh prepare <host> [ref]` ausführen. Das Skript:
   - prüft, ob der Host auf `127.0.0.1` zeigt und ob die Ports 3000 und 8000 frei sind,
   - setzt den Worktree auf den Ref (bricht bei lokalen Änderungen ab),
   - schreibt `apps/web/.env.local`. Die Secrets liegen dauerhaft unter `~/.local/state/nehemia-lauf/`, damit
     Sitzungen und persönliche Links einen Neustart überstehen,
   - startet Postgres, Mailpit und Keycloak mit `docker compose`, wenn sie nicht schon laufen,
   - trägt `http://<host>:3000` in Keycloak beim Client `nehemia-web` als erlaubte Weiterleitung und als Ziel von
     „Zurück zu Nehemia“ ein,
   - legt in einem schon vorhandenen Realm den Client `nehemia-api` samt Rechten an, mit dem die API Konten einrichtet,
   - trägt in einem schon vorhandenen Realm Theme und Sprache der Anmeldeseite, Theme der E-Mails, Gültigkeit des
     Links zum Zurücksetzen und, falls keiner eingestellt ist, den Mailserver (Mailpit) ein,
   - installiert die Abhängigkeiten und generiert `@repo/api-client`.
   Bricht es mit `FEHLER:` ab, die Meldung dem Nutzer weitergeben, besonders den Hinweis zu `/etc/hosts`, der `sudo`
   braucht.
4. Zwei Hintergrund-Aufgaben starten (Bash mit `run_in_background`):
   - `.claude/skills/starten/lauf.sh api <host>`
   - `.claude/skills/starten/lauf.sh web`
5. `.claude/skills/starten/lauf.sh check <host>` ausführen. Das Skript wartet auf API und Web-App, meldet sich als
   Testkonto an und lädt eine Seite. Schlägt die Prüfung fehl, die Ausgaben der beiden Hintergrund-Aufgaben lesen
   und den Fehler benennen.
6. Dem Nutzer melden: Adressen, Stand (Commit), Testkonto und was nicht läuft.

| Dienst | Adresse |
|---|---|
| Web-App | `http://<host>:3000`, Testkonto `planer@nehemia.local` / `planer` |
| API | `http://<host>:8000` |
| Keycloak | `http://<host>:8180`, Admin-Konsole `admin` / `admin0815` |
| Mailpit | `http://<host>:8025` |

## Grenzen

- Laufen Postgres und Keycloak schon, bleibt das Keycloak-Image, wie es ist. Ändert der Ref die Anmeldeseite oder die
  E-Mails, zeigt erst `docker compose up -d --build keycloak` im Worktree des Containers den neuen Stand. Den Nutzer darauf hinweisen.

- Die Expo-App startet nicht mit, sie braucht ein Gerät oder einen Emulator.
- Docker-Container werden nie gestoppt oder entfernt, Docker bleibt beim Beenden unverändert.
