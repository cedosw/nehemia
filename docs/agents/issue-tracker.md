# Issue tracker: GitHub

Issues and specs for this repo live as GitHub issues. Use the `gh` CLI for all operations.

## Conventions

- **Create an issue**: `gh issue create --title "..." --body "..."`. Use a heredoc for multi-line bodies.
- **Read an issue**: `gh issue view <number> --comments`, filtering comments by `jq` and also fetching labels.
- **List issues**: `gh issue list --state open --json number,title,body,labels,comments --jq '[.[] | {number, title, body, labels: [.labels[].name], comments: [.comments[].body]}]'` with appropriate `--label` and `--state` filters.
- **Comment on an issue**: `gh issue comment <number> --body "..."`
- **Apply / remove labels**: `gh issue edit <number> --add-label "..."` / `--remove-label "..."`
- **Close**: `gh issue close <number> --comment "..."`

Infer the repo from `git remote -v`; `gh` does this automatically when run inside a clone.

## Pull requests as a triage surface

**PRs as a request surface: no.** _(Set to `yes` if this repo treats external PRs as feature requests; `/triage` reads this flag.)_

When set to `yes`, PRs run through the same labels and states as issues, using the `gh pr` equivalents:

- **Read a PR**: `gh pr view <number> --comments` and `gh pr diff <number>` for the diff.
- **List external PRs for triage**: `gh pr list --state open --json number,title,body,labels,author,authorAssociation,comments` then keep only `authorAssociation` of `CONTRIBUTOR`, `FIRST_TIME_CONTRIBUTOR`, or `NONE` (drop `OWNER`/`MEMBER`/`COLLABORATOR`).
- **Comment / label / close**: `gh pr comment`, `gh pr edit --add-label`/`--remove-label`, `gh pr close`.

GitHub shares one number space across issues and PRs, so a bare `#42` may be either: resolve with `gh pr view 42` and fall back to `gh issue view 42`.

## When a skill says "publish to the issue tracker"

Create a GitHub issue. Tickets immer als Sub-Issue des passenden Map-Issues anlegen und die Blocker als native Dependencies setzen (siehe „Tickets für Agenten"). Danach das Map-Issue aktualisieren: erledigte Fog-Punkte nach „Decisions so far" (eine Zeile plus Link).

## When a skill says "fetch the relevant ticket"

Run `gh issue view <number> --comments`.

## Wayfinding operations

Used by `/wayfinder`. The **map** is a single issue with **child** issues as tickets.

- **Map**: a single issue labelled `wayfinder:map`, holding the Notes / Decisions-so-far / Fog body. `gh issue create --label wayfinder:map`.
- **Child ticket**: an issue linked to the map as a GitHub sub-issue (`gh api` on the sub-issues endpoint). Where sub-issues aren't enabled, add the child to a task list in the map body and put `Part of #<map>` at the top of the child body. Labels: `wayfinder:<type>` (`research`/`prototype`/`grilling`/`task`). Once claimed, the ticket is assigned to the driving dev.
- **Blocking**: GitHub's **native issue dependencies**, the canonical, UI-visible representation. Add an edge with `gh api --method POST repos/<owner>/<repo>/issues/<child>/dependencies/blocked_by -F issue_id=<blocker-db-id>`, where `<blocker-db-id>` is the blocker's numeric **database id** (`gh api repos/<owner>/<repo>/issues/<n> --jq .id`, _not_ the `#number` or `node_id`). GitHub reports `issue_dependencies_summary.blocked_by` (open blockers only, the live gate). Where dependencies aren't available, fall back to a `Blocked by: #<n>, #<n>` line at the top of the child body. A ticket is unblocked when every blocker is closed.
- **Frontier query**: list the map's open children (`gh issue list --state open`, scoped to the map's sub-issues / task list), drop any with an open blocker (`issue_dependencies_summary.blocked_by > 0`, or an open issue in the `Blocked by` line) or an assignee; first in map order wins.
- **Claim**: `gh issue edit <n> --add-assignee @me`, the session's first write.
- **Resolve**: `gh issue comment <n> --body "<answer>"`, then `gh issue close <n>`, then append a context pointer (gist + link) to the map's Decisions-so-far.

## Ablauf (Nehemia)

Drei Arten von Sessions, jede mit eigenem, kurzem Kontext:

1. **Planung, lokal im Dialog.** Ein Thema pro Session, z. B. mit `/grill-with-docs`. Ergebnisse sind Doku (`CONTEXT.md`, `docs/adr/`) und Tickets per `/to-tickets` direkt als Issue, nie als lokale Datei. Die Session begleitet die Umsetzung nicht. Einstieg für ein größeres Vorhaben ist sein Map-Issue (`wayfinder:map`).
2. **Umsetzung, ein Ticket pro Session**, lokal:
   ```
   claude --permission-mode auto -p "/ticket <nr>"
   ```
   Der Skill läuft immer als Sonnet-Subagent und legt sich einen eigenen Worktree `.claude/worktrees/ticket-<nr>` an, unabhängig vom Modell der aufrufenden Session. Derselbe Befehl setzt angefangene Arbeit fort und arbeitet Review-Kommentare am PR ab. Details: `.claude/skills/ticket/SKILL.md`.

   **Mehrere Tickets parallel aus einem Chat:** Ein Skill mit `context: fork` läuft nur einmal gleichzeitig im Hintergrund. Ein zweites `/ticket`, während das erste noch läuft, blockiert den Chat bis zum Ende. Für parallele Tickets startet die Session deshalb pro Ticket einen Subagenten `ticket` (`.claude/agents/ticket.md`), z. B. „Starte die Tickets 12, 13 und 14“. Er arbeitet `SKILL.md` unverändert ab, mit Sonnet, im Hintergrund und im eigenen Worktree. Die Session bleibt Ansprechpartner: Sie sammelt die Rückmeldungen, gibt Nachfragen an einzelne Agenten weiter und zeigt deren Berechtigungsanfragen.
3. **Überblick** per `/next`: freie Tickets mit Startbefehl, Tickets in Arbeit, Tickets mit `needs-decision`.

**Review in drei Stufen:**

1. **Der Agent selbst** lässt vor `gh pr ready` `/code-review` laufen und postet das Ergebnis als PR-Kommentar `## Code-Review <sha>`. Ein PreToolUse-Hook (`.claude/hooks/require-code-review.sh`, eingebunden in `SKILL.md` und `.claude/agents/ticket.md`) lehnt `gh pr ready` ab, solange zum aktuellen Head kein solcher Kommentar existiert.
2. **Die startende Session als Supervisor**, bei parallelen Tickets mit dem stärkeren Modell. Nach der Rückmeldung eines Agenten lässt sie `/code-review` auf dem Ticket-Branch (`origin/<branch>`) gegen `origin/main` laufen, unabhängig vom Review des Agenten, und prüft gezielt, was dort als „bleibt, weil …“ markiert ist. Befunde postet sie als Review am PR (`gh pr review <pr> --comment`, inline wo möglich) und startet den Agenten mit demselben Ticket neu. Er arbeitet sie nach Schritt 5 des Skills ab. Ohne Befunde meldet sie den PR als merge-reif.
3. **Ein Mensch** reviewt und merged auf GitHub. Wünsche kommen als Review-Kommentare an den PR, danach wieder `/ticket <nr>`.

**Pushen** Agenten nur über `.claude/scripts/push-ticket-branch.sh <nr>`. Das Skript pusht ausschließlich den Branch `<bereich>/<nr>-…` im Worktree `ticket-<nr>`, mit `--force-with-lease`, und ist in `.claude/settings.json` freigegeben. Der Aufruf muss allein stehen (ohne `cd`, `&&` oder Pipe), sonst greift die Freigabe nicht und der Auto-Modus lehnt den Force-Push ab.

**Haupt-Checkout geschützt:** Ein zweiter PreToolUse-Hook (`.claude/hooks/guard-main-checkout.sh`, eingebunden wie der Review-Hook) lehnt Git-Befehle, die Branch, Index oder Dateien ändern, außerhalb von `.claude/worktrees/` ab. So kann ein Agent, dessen `git worktree add` gescheitert ist, nicht im Haupt-Checkout rebasen.

**Worktree freigeben** Agenten am Ende jedes Laufs mit `.claude/scripts/release-ticket-worktree.sh <nr>`, ebenfalls allein stehend. Das Skript entfernt `.claude/worktrees/ticket-<nr>` nur, wenn er sauber ist und der Branch dem Stand auf origin entspricht. Der Branch bleibt und lässt sich danach im Haupt-Checkout auschecken, etwa für die Prüfung im Browser. Der nächste Lauf legt den Worktree neu an. Ist der Branch dann noch im Haupt-Checkout ausgecheckt, hört der Agent auf und meldet das.

## Pflichtprüfungen auf main

Das Ruleset `main` verlangt für jeden PR die Prüfungen `api`, `ts`, `betrieb` und `betrieb-stack`. Es wird vom
Repo-Admin im Browser gepflegt, die Namen sind die der Jobs unter `.github/workflows/`.
`betrieb` und `betrieb-stack` sind zwei Jobs des Workflows `betrieb`.

Eine Pflichtprüfung, die nie startet, blockiert den PR für immer. Ein Workflow für PRs läuft deshalb bei jedem
`pull_request` ohne `paths:`-Filter. Jeder Job stellt in seinem Schritt `pfade` mit `betrieb/ci/pfade-betroffen.sh` fest,
ob der PR die unter `on.push.paths` genannten Pfade ändert, und sonst werden alle weiteren Schritte per `if:`
übersprungen. Der Job endet dann erfolgreich, nach einem Abbruch dagegen als abgebrochen. Eine `if:`-Bedingung am ganzen
Job gibt es nicht, weil GitHub einen übersprungenen Job als bestandene Pflichtprüfung wertet. Ausgeführt wird die Fassung
des Skripts vom Basis-Branch. Neue Workflows für PRs folgen demselben Muster, mit über alle Workflows eindeutigen
Jobnamen.

## Tickets für Agenten

- **Labels nur, wenn sie etwas steuern oder einen Fehler kennzeichnen:** `agent:sonnet` (ein Agent setzt es um), `needs-decision` (setzt nur `/ticket` bei einer blockierenden Frage), `wayfinder:map` (Map-Issue) und `bug` für echte Fehler. Keine weiteren Labels, auch keine Art oder keinen Bereich. Den Bereich zeigen Titel und Branch-Präfix.
- **Titel:** `<Bereich>: <Name>`, z. B. „API: Diensteinteilung bestätigen“ oder „Web: Personenliste“. Keine Kennbuchstaben oder laufenden Nummern im Titel. Kennung eines Tickets ist seine Issue-Nummer, auch in Doku, Blocker-Listen und anderen Tickets (`#64`).
- **Blocker** immer als native Dependencies (siehe Wayfinding operations, Blocking).
- **Bis zum Livegang keine Bestandsdaten** (`CLAUDE.md`, Projekt): Ein Ticket verlangt weder die Behandlung vorhandener Daten noch Startlisten oder Abwärtskompatibilität.
- **Map-Issue:** Jedes Ticket ist Sub-Issue des Map-Issues (`wayfinder:map`) seines Vorhabens, z. B. „Dienstplanung". Sub-Issues nutzen, keine Task-Liste im Map-Issue:
  ```bash
  id=$(gh api repos/<owner>/<repo>/issues/<ticket> --jq .id)
  gh api --method POST repos/<owner>/<repo>/issues/<map>/sub_issues -F sub_issue_id=$id
  ```
  Die Reihenfolge der Sub-Issues ist die Umsetzungsreihenfolge. Gibt es für ein neues Vorhaben noch kein Map-Issue, legt die Planungs-Session zuerst eines an (Aufbau: Notes, Decisions so far, Tickets, Fog).
- **Aufbau des Bodys:**
  - `## Ziel`: ein Absatz, mit Begriffen aus `CONTEXT.md` und Verweisen auf die ADRs. Bei `web` die Routen und die API-Endpunkte, die das Ticket nutzt. Das Verhalten der Seiten steht vollständig im Ticket, eine UI-Spec gibt es nicht.
  - `## Umfang`: Tabellen, Endpunkte, Regeln, Konfiguration
  - `## Akzeptanzkriterien`: Checkboxen, jede als Test prüfbar
  - `## Nicht Teil dieses Tickets`
  - `## Freigabeliste`: die neuen Kanten in `FEATURE_DEPENDENCIES`, oder „Keine neuen Kanten" (nur `api`)
  - Letzte Zeile: `Umsetzung mit /ticket <nr>.`
- **Mockups** nennt ein Ticket nur mit ihrer Kennung aus `docs/ui/README.md`, z. B. `G-Personen`. Maße, Farben und Schriftgrößen stehen nicht im Ticket, sondern in `packages/design-tokens/DESIGN.md`. Das Ticket nennt die Bausteine und ihre Varianten.
- **Keine Migrationsnummern vergeben.** `/ticket` nimmt beim Fertigmachen die nächste freie.
- **Assignment:** Wer ein Ticket bearbeitet, steht als Assignee drin (die Person hinter dem lokalen `gh`-Login, nicht der Claude-Account). Übernehmen nur ausdrücklich per `/ticket <nr> übernehmen`, abgeben per `/ticket <nr> freigeben`.
- **Sichtbarkeit:** Angefangene Arbeit liegt immer als gepushter Branch mit Draft-PR vor, nie nur lokal.
