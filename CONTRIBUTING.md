# Mitwirken

Beiträge sind willkommen. Fehler und Wünsche bitte als [Issue](https://github.com/cedosw/nehemia/issues) melden,
Sicherheitslücken vertraulich nach [`SECURITY.md`](SECURITY.md).

## Ablauf

1. Vor größeren Änderungen ein Issue anlegen oder in einem bestehenden kurz abstimmen.
2. Branch von `main`, Änderung mit Tests, Pull Request auf `main`.
3. Die Prüfungen `api`, `ts`, `betrieb` und `betrieb-stack` müssen grün sein. Lokal prüft man mit den Befehlen aus der
   Tabelle in der [`README.md`](README.md).

PRs von Forks starten die Prüfungen erst, wenn ein Betreuer sie freigibt.

## Regeln

- Projektsprache ist Deutsch: Oberfläche, Doku, Commits und Issues. Code-Bezeichner sind Englisch,
  ausgenommen die Skripte unter `betrieb/`, die durchgehend deutsch benannt sind.
- Verbindliche Begriffe stehen in [`CONTEXT.md`](CONTEXT.md), Entscheidungen in [`docs/adr/`](docs/adr/).
- Vor Änderungen an einem Teil dessen `CLAUDE.md` lesen (`api/`, `apps/web/`, `apps/mobile/`). Die Dateien richten
  sich an Claude Code, gelten aber genauso für Menschen.
- Designregeln und Bausteine: [`packages/design-tokens/DESIGN.md`](packages/design-tokens/DESIGN.md).
- Keine Gender-Sonderzeichen, Namen statt Kommentare (Root-[`CLAUDE.md`](CLAUDE.md)).

## KI-Unterstützung

Nehemia entsteht zu einem großen Teil mit Claude Code, der Ablauf steht in
[`docs/agents/issue-tracker.md`](docs/agents/issue-tracker.md). Beiträge mit KI-Unterstützung sind willkommen. Wer
einen PR stellt, hat ihn gelesen, verstanden und geprüft und steht für ihn ein.

## Lizenz

Mit einem Beitrag stimmst du zu, dass er unter der Lizenz des Projekts steht, `AGPL-3.0-or-later`
([`LICENSE`](LICENSE)). Du bestätigst damit auch, dass du die Rechte daran hast.
