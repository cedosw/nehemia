---
name: next
description: "Überblick über die Agenten-Tickets: welche frei sind, welche in Arbeit (bei wem, mit welchem PR), welche auf eine Entscheidung warten, jeweils mit fertigem Startbefehl für /ticket. Aufruf: /next"
disable-model-invocation: true
---

# /next

Nur lesen, nichts ändern.

## Abfragen

```bash
gh issue list --state open --label agent:sonnet --limit 100 \
  --json number,title,labels,assignees \
  --jq '.[] | {number, title, labels: [.labels[].name], assignees: [.assignees[].login]}'
```

Für jedes Issue die offenen Blocker und einen offenen PR dazu holen:

```bash
gh api repos/{owner}/{repo}/issues/<nr>/dependencies/blocked_by --jq '[.[] | select(.state == "open") | .number]'
gh pr list --state open --search "<nr> in:body" --json number,isDraft,headRefName,url
```

## Einordnen

- **Wartet auf Entscheidung:** Label `needs-decision`. Die Frage steht im letzten Kommentar am Issue.
- **In Arbeit:** Ein Assignee ist eingetragen, ohne `needs-decision`.
- **Frei:** kein Assignee, keine offenen Blocker, kein `needs-decision`. Gibt es trotzdem einen Branch oder PR, weil jemand das Ticket freigegeben hat, erwähnen.
- **Blockiert:** offene Blocker. Nur zählen, nicht einzeln auflisten, außer auf Nachfrage.

Reihenfolge innerhalb einer Gruppe: die der Sub-Issues im Map-Issue des Vorhabens, sonst nach Nummer.

```bash
gh issue list --state open --label wayfinder:map --json number,title
gh api repos/{owner}/{repo}/issues/<map>/sub_issues --jq '.[] | .number'
```

Tickets mit `agent:sonnet`, die zu keinem Map-Issue gehören, am Ende als „ohne Map" melden.

## Ausgabe

Eine kurze Liste pro Gruppe, Tickets mit Titel als Link.

- Bei **frei**: den Startbefehl, einmal für headless und einmal interaktiv:
  ```
  claude --permission-mode auto -p "/ticket <nr>"
  claude   # dann: /ticket <nr>
  ```
- Bei **in Arbeit**: Person, PR-Link, ob Draft, und falls der PR offene Review-Kommentare hat, den Befehl zum Fortsetzen.
- Bei **wartet auf Entscheidung**: die Frage in einem Satz.

Dann eine Zeile mit der Zahl der blockierten Tickets.
