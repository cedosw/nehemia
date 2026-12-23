---
name: ticket
description: "Ein Nehemia-Ticket (GitHub-Issue) umsetzen, fortsetzen oder Review-Kommentare am PR abarbeiten, bis ein fertiger PR steht. Aufruf: /ticket <nr> [übernehmen|freigeben]. Läuft interaktiv oder headless (claude -p)."
context: fork
model: sonnet
hooks:
  PreToolUse:
    - matcher: "Bash"
      hooks:
        - type: command
          command: "\"$(git rev-parse --show-toplevel)\"/.claude/hooks/require-code-review.sh"
        - type: command
          command: "\"$(git rev-parse --show-toplevel)\"/.claude/hooks/guard-main-checkout.sh"
---

# /ticket <nr> [übernehmen|freigeben]

Ein Ticket von „offen" bis „PR bereit zum Review". Derselbe Aufruf setzt angefangene Arbeit fort und arbeitet Review-Kommentare ab. Der Ablauf ist in `docs/agents/issue-tracker.md` beschrieben, Abschnitt „Ablauf".

Du läufst oft headless: Niemand beantwortet Rückfragen. Entscheide selbst, was durch `CONTEXT.md`, `docs/adr/`, bei `api` durch `api/CLAUDE.md`, bei `web` durch `apps/web/CLAUDE.md` und bei `app` durch `apps/mobile/CLAUDE.md` gedeckt ist. Was nicht gedeckt ist und die Umsetzung blockiert, behandelst du wie in Schritt 8.

## Harte Regeln

- Dateien ändern, committen und Prozesse starten nur im Worktree des Tickets (Schritt 3), nie im Haupt-Checkout.
- Git-Befehle, die Branch, Index oder Dateien ändern (`rebase`, `checkout`, `commit` …), lehnt ein Hook außerhalb von `.claude/worktrees/` ab (`.claude/hooks/guard-main-checkout.sh`). Rufe Git im Worktree immer mit `git -C <worktree> …` auf, dann hängt nichts davon ab, wo die Shell gerade steht.
- Nie mergen. Gepusht wird ausschließlich mit `.claude/scripts/push-ticket-branch.sh <nr>`, nie mit `git push` direkt. Das Skript pusht nur den Branch im Worktree deines Tickets, mit `--force-with-lease`, und geht deshalb auch nach einem Rebase.
- Push-Skript, Freigabe-Skript (`.claude/scripts/release-ticket-worktree.sh`) und `gh pr create|edit|comment|ready` laufen jeweils als **einzelner Bash-Aufruf**, ohne `cd`, `&&`, `;`, Pipe oder Umleitung, z. B. genau `.claude/scripts/push-ticket-branch.sh 65`. Nur so greifen die Freigaben in `.claude/settings.json`, sonst entscheidet der Auto-Modus und lehnt ab. Texte für `--body-file` legst du vorher mit dem Write-Werkzeug im Scratchpad an.
- Abgelehnte Aufrufe nicht umgehen, sondern in der Rückmeldung nennen.
- Keine Prozesse oder Container beenden, die du nicht selbst gestartet hast. Beenden nur per PID, nie per `pkill`/`killall`. Laufende Container aus dem Haupt-Checkout (`docker compose`) nicht anfassen.
- Keine Architektur-, Lint- oder Testregeln aufweichen, um grün zu werden.
- Kommentare nur nach der Regel in `CLAUDE.md` („Namen statt Kommentare").

## 1. Ticket und Zustand lesen

```bash
gh issue view <nr> --comments --json number,title,body,labels,assignees,state
gh api repos/{owner}/{repo}/issues/<nr>/dependencies/blocked_by --jq '.[] | "#\(.number) \(.state)"'
gh pr list --state open --search "<nr> in:body" --json number,headRefName,isDraft,url
git fetch origin && git branch -r | grep "/<nr>-"
```

- Issue geschlossen: melden und aufhören.
- Offener Blocker: melden und aufhören.
- Label `needs-decision` ohne Antwort im letzten Kommentar: melden und aufhören.

## 2. Assignment

- **Nicht zugewiesen:** `gh issue edit <nr> --add-assignee @me`. Das ist der erste Schreibzugriff.
- **Mir zugewiesen:** weiter.
- **Jemand anderem zugewiesen:** Ohne Argument `übernehmen` aufhören und melden: „in Arbeit bei <login>, Branch/PR: …". Mit `übernehmen`: `--remove-assignee <login> --add-assignee @me`, danach am Issue kommentieren: „Übernommen von <ich>, weiter auf Branch <branch>."
- **Argument `freigeben`:** Zuerst alle offenen Änderungen auf dem Ticket-Branch committen (auch unfertig, Commit-Message „wip: …") und pushen. Gibt es noch keinen PR, einen Draft-PR öffnen (siehe Schritt 6). Danach `--remove-assignee @me` und am Issue kommentieren: Branch, Draft-PR, was fertig ist und was fehlt. Dann aufhören. Die Prüfung aus Schritt 7 muss dafür nicht grün sein. Der Kommentar nennt ihren Stand.

## 3. Worktree und Branch

Jedes Ticket hat genau einen Worktree, solange daran gearbeitet wird. Am Ende jedes Laufs wird er freigegeben (Schritt 9), damit der Branch im Haupt-Checkout ausgecheckt werden kann. Ein Branch kann nur in einem Worktree ausgecheckt sein.

- Ist der Ticket-Branch laut `git worktree list` in `.claude/worktrees/ticket-<nr>` ausgecheckt: dorthin wechseln, dann `git rebase origin/main`.
- Ist er an anderer Stelle ausgecheckt, etwa im Haupt-Checkout: aufhören und melden „Branch <branch> ist in <pfad> ausgecheckt, bitte dort einen anderen Branch auschecken“. Nie dort arbeiten.
- Gibt es den Branch, aber keinen Worktree dafür: `git worktree add .claude/worktrees/ticket-<nr> <branch>` (nur remote: `git worktree add -b <branch> .claude/worktrees/ticket-<nr> origin/<branch>`) und dorthin wechseln. Liegt `origin/<branch>` vor dem lokalen Branch, weil dort jemand etwas gepusht hat: `git merge --ff-only origin/<branch>`. Dann `git rebase origin/main`. Abhängigkeiten sind im neuen Worktree nicht installiert, für `web` also zuerst `pnpm install --frozen-lockfile`.
- Sonst neu: `git worktree add -b <bereich>/<nr>-<slug> .claude/worktrees/ticket-<nr> origin/main` und dorthin wechseln. `<bereich>` ist `api`, `web`, `app` (`apps/mobile`), `betrieb` (Images, Server, Deployment) oder `docs`. `<slug>` sind zwei bis drei Wörter aus dem Titel, kebab-case.

Scheitert `git worktree add`, ist kein Worktree entstanden: Mach nicht weiter, als stündest du darin. Häufigster Grund ist ein lokaler Branch, den es schon gibt. Dann gilt der Fall „Gibt es den Branch, aber keinen Worktree dafür“ (ohne `-b`). Lässt sich der Grund nicht beheben, aufhören und melden.

Prüfe danach mit `git -C .claude/worktrees/ticket-<nr> rev-parse --show-toplevel`, dass der Worktree existiert und den Ticket-Branch hat (`git -C … branch --show-current`).

Ab hier laufen alle Befehle im Worktree. Dateien liest und bearbeitest du über ihren absoluten Pfad im Worktree.

## 4. Kontext lesen

Immer: `CLAUDE.md`, `CONTEXT.md` und die im Ticket genannten ADRs. Danach je nach Bereich:

- **`api`:** `api/CLAUDE.md`, `docs/adr/0001-api-architektur-feature-pakete.md` und `docs/adr/0002-teststrategie.md`, außerdem den bestehenden Code des Features und der Features, die es laut Freigabeliste nutzt.
- **`web`:** `apps/web/CLAUDE.md` und `apps/web/AGENTS.md` (Next.js-Doku unter `node_modules/next/dist/docs/` vor dem ersten Code), `docs/adr/0002-teststrategie.md` (Abschnitt Web-App), außerdem den bestehenden Code der berührten Features unter `apps/web/src/`. Fehlt in der API etwas, das das Ticket braucht, ist das eine blockierende Frage (Schritt 8), kein Grund, an der API vorbei zu arbeiten.
- **`app`:** `apps/mobile/CLAUDE.md`, `apps/mobile/DESIGN.md` und `packages/design-tokens/DESIGN.md`, `docs/adr/0002-teststrategie.md` (Abschnitt App), außerdem den bestehenden Code unter `apps/mobile/src/`. Für die API gilt dasselbe wie bei `web`.
- **`betrieb`:** die im Ticket genannten Entscheidungs-Issues, `README.md`, `docker-compose.yml`, die Workflows unter `.github/workflows/` und die Konfiguration der berührten Teile (`api/src/main/resources/application.yaml`).

## 5. Offene Review-Kommentare zuerst

Gibt es schon einen PR:

```bash
gh api repos/{owner}/{repo}/pulls/<pr>/comments --jq '.[] | {id, path, line, body, in_reply_to_id}'
gh pr view <pr> --json reviews --jq '.reviews[] | {state, body}'
gh pr view <pr> --json comments --jq '.comments[] | {author: .author.login, createdAt, body}'
```

Wünsche kommen als Inline-Kommentar, als Review-Text oder als normaler Kommentar im PR-Verlauf, alle drei zählen. Ein Inline-Kommentar ist offen, wenn noch keine Antwort mit „Umgesetzt in" existiert. Ein Review-Text oder ein Kommentar im Verlauf ist offen, wenn danach kein Kommentar im Verlauf mit „Umgesetzt in" folgt, der ihn zitiert oder verlinkt. Jeden offenen Kommentar umsetzen und danach beantworten:

```bash
gh api repos/{owner}/{repo}/pulls/<pr>/comments/<id>/replies -f body="Umgesetzt in <sha>."
gh pr comment <pr> --body "Umgesetzt in <sha>: <Link oder Zitat des Kommentars>, <was geändert wurde>."
```

Gibt es keine offenen Kommentare und ist der PR bereit, aber der Branch liegt hinter `origin/main` (`git rev-list --count HEAD..origin/main` größer 0), weiter mit Schritt 7: Rebase, Prüfung, Push. Danach PR-Beschreibung aktualisieren, falls sich Nachweise oder Abweichungen geändert haben. Erst wenn der Branch aktuell ist und nichts offen ist: melden und aufhören.

Betrifft ein Wunsch auch Doku oder Begriffe, etwa eine Umbenennung, ziehst du ihn überall nach: Code, `CONTEXT.md`, `api/CLAUDE.md` bzw. `apps/web/CLAUDE.md`. Danach weiter mit Schritt 7.

## 6. Umsetzen

- Test-first nach ADR 0002.
  - **`api`:** Jedes Akzeptanzkriterium ist ein Integrationstest über HTTP (`…IntegrationTest`, erbt von `BaseTest`). Reine Logik bekommt Unit-Tests. Assertions nur mit Strikt.
  - **`web`:** Jedes Akzeptanzkriterium, das ohne Browser prüfbar ist, ist ein Vitest-Test mit React Testing Library, die API kommt über MSW. `vi.mock` nur für Module, die in jsdom nicht laufen. Was nur im Browser prüfbar ist (Login, Layout bei verschiedenen Breiten), wird ein Punkt der Browser-Checkliste im PR.
  - **`app`:** Jedes Akzeptanzkriterium, das ohne Gerät prüfbar ist, ist ein Jest-Test mit React Native Testing Library, die API kommt über `fakeApi`. Was nur auf dem Gerät prüfbar ist (Development Build, Kamera, Universal Links, Push), wird ein Punkt der Checkliste im PR.
  - **`betrieb`:** Jedes Akzeptanzkriterium wird durch Ausführen geprüft, z. B. Image bauen und starten, Skript in einem Wegwerf-Repo laufen lassen. Befehl und Ergebnis stehen als Nachweis im PR. Was nur auf dem Server prüfbar ist, wird ein Punkt der Checkliste im PR.
- Nach dem **ersten Commit** pushen und einen Draft-PR öffnen, damit die Arbeit sichtbar und übergebbar ist (zwei getrennte Aufrufe):
  ```bash
  .claude/scripts/push-ticket-branch.sh <nr>
  gh pr create --draft --title "<Issue-Titel>" --body "Closes #<nr>

  In Arbeit."
  ```
- Nach jedem grünen Zwischenschritt committen und mit dem Push-Skript pushen.
- Commits auf Deutsch im Stil des Repos (`api: …`, `web: …`, `app: …`, `betrieb: …`, `docs: …`). Jede Commit-Message endet mit einer `Co-Authored-By`-Zeile für das Modell, mit dem du läufst.
- In gemeinsam genutzten Dateien (`Codebase.kt`, `core/configureDependencyInjection.kt`, `api/CLAUDE.md`, `docker-compose.yml`, `apps/web/CLAUDE.md`, `apps/web/src/app/layout.tsx`, `pnpm-lock.yaml`) nur die Zeilen ändern, die das Ticket braucht.
- Neue Begriffe gehören in `CONTEXT.md`, neue Tabellen und Klassen in die Tabelle „Fachbegriff → Code“ in `api/CLAUDE.md`.

## 7. Fertig machen

1. `git fetch origin && git rebase origin/main`. Konflikte löst du, indem du beide Seiten behältst. **Migrationsnummer prüfen:** Gibt es in `main` schon eine Migration mit deiner Nummer, auf die nächste freie umbenennen.
2. `/code-review` gegen `origin/main` über das Skill-Werkzeug, mit seinen beiden Subagenten (Standards, Spec). Eine eigene Durchsicht des Diffs ersetzt ihn nicht. Befunde beheben. Zwischendurch prüfst du nur gezielt: `./gradlew verify` (ohne Docker) und die berührten Testklassen, z. B. `./gradlew integrationTest --tests '*PersonControllerIntegrationTest'`.
3. Lokal nur schnell und gezielt prüfen, wenn alle Änderungen gemacht sind. Den vollen Lauf mit allen Integrationstests macht die CI (Punkt 6), nicht du.
   - **`api`:** Hast du Routen, Request- oder Model-Typen geändert, zuerst `cd api && ./gradlew exportOpenApi` und `api/openapi.json` mit committen. Dann `cd api && ./gradlew spotlessApply && ./gradlew verify` (Format, detekt, Architektur, Unit-Tests, ohne Docker), dazu nur die Integrationstests, die du angelegt hast oder deren Code du berührt hast (bei Routenänderungen auch `*OpenApiSpecIntegrationTest`): `./gradlew integrationTest --tests '*PersonControllerIntegrationTest'`. Kein `./gradlew check` und nicht alle Integrationstests.
   - **`web`** und **`app`**: `pnpm install --frozen-lockfile && pnpm turbo run check-types lint test --filter=<paket>` für die berührten Pakete.
   - **`betrieb`**: `docker compose config` für geänderte Compose-Dateien, `bash -n` für geänderte Skripte, geänderte Images bauen. Ist auch Code unter `api/`, `apps/` oder `packages/` berührt, gilt zusätzlich die Prüfung des jeweiligen Bereichs.
   - Prüfbefehle nie in eine Pipe (`| tail`, `| grep`) oder mit `-q` verkürzen: Der Exit-Code wäre dann der des letzten Befehls in der Pipe. Grün ist nur, was mit Exit 0 und `BUILD SUCCESSFUL` endet. Für lange Läufe die Ausgabe per `> datei 2>&1` umleiten und danach Exit-Code und Ende der Datei lesen.
   - Wiederhole die Prüfung nur, wenn sich danach Code geändert hat, nicht für Doku, PR-Texte oder Kommentare.
4. Pushen: `.claude/scripts/push-ticket-branch.sh <nr>`.
5. Review-Kommentar posten: `gh pr comment <pr> --body-file <datei>`. Die erste Zeile ist `## Code-Review <sha>` mit `git rev-parse --short=7 HEAD` des gerade gepushten Stands. Darunter je Achse (Standards, Spec) die Befunde, jeweils „behoben in <sha>“ oder „bleibt, weil …“. `gh pr ready` wird von einem Hook abgelehnt, solange zum aktuellen Head des PRs kein solcher Kommentar existiert. Nach jedem weiteren Push braucht es also einen neuen Review-Kommentar.
6. CI abwarten: `gh pr checks <pr> --watch`. Ist ein Check rot, liest du den Fehler mit `gh run view <run-id> --log-failed`, behebst ihn und machst mit Punkt 3 weiter. Weiter geht es erst, wenn alle Checks zum aktuellen Head grün sind. Die CI ist die einzige volle Prüfung, eine lokal grüne Prüfung ersetzt sie nicht.
7. PR-Beschreibung per `gh pr edit <pr> --body-file …` schreiben:
   - `Closes #<nr>` in der ersten Zeile
   - Zusammenfassung
   - **Nachweise** pro Akzeptanzkriterium: welcher Test oder welcher manuelle Schritt
   - bei `web`: **Im Browser prüfen**, eine Checkliste mit allem, was kein Test abdeckt, jeweils mit Ausgangszustand, Schritten und erwartetem Ergebnis
   - **Offen gelassene Entscheidungen**: was das Ticket nicht festlegte und wie du entschieden hast
   - **Abweichungen** vom Ticket, mit Begründung
   - Link auf den Review-Kommentar aus Punkt 5
   - am Ende `🤖 Generated with [Claude Code](https://claude.com/claude-code)`
8. `gh pr ready <pr>`.

## 8. Blockierende Frage

Ist eine Frage nicht durch Doku gedeckt und blockiert die Umsetzung, oder widerspricht sie einem ADR:

1. Den bisherigen Stand committen und pushen, der Draft-PR bleibt Draft.
2. Am Issue kommentieren: die Frage, zwei bis drei Optionen und deine Empfehlung.
3. `gh issue edit <nr> --add-label needs-decision`.
4. Aufhören. Das Assignment bleibt.

Nach der Antwort (neuer Kommentar am Issue) entfernt der nächste `/ticket <nr>`-Lauf das Label und macht weiter.

## 9. Worktree freigeben und Rückmeldung

Als letzten Befehl jedes Laufs, ob fertig, `freigeben`, `needs-decision` oder abgebrochen, sobald alles committet und gepusht ist: `.claude/scripts/release-ticket-worktree.sh <nr>`, als einzelner Bash-Aufruf. Das Skript entfernt den Worktree nur, wenn er sauber ist und der Branch genau dem Stand auf origin entspricht. Der Branch selbst bleibt. Lehnt es ab, behebst du den Grund (committen, pushen) und rufst es erneut auf. Gelingt das nicht, nennst du den Grund in der Rückmeldung. Danach keine Befehle mehr im Worktree, er existiert nicht mehr.

Die Rückmeldung ist kurz, höchstens zehn Zeilen: PR-URL, Status (bereit, Draft wegen `needs-decision`, abgebrochen und warum), Ergebnis der Prüfung aus Schritt 7 und der CI, Link auf den Review-Kommentar, die wichtigsten offenen Entscheidungen. Die Details stehen im PR, nicht in der Rückmeldung.

Danach reviewt die Session, die dich gestartet hat, den PR ein zweites Mal (`docs/agents/issue-tracker.md`, Ablauf). Ihre Befunde kommen als Review-Kommentare und werden mit dem nächsten `/ticket <nr>` nach Schritt 5 abgearbeitet.
