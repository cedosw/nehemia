#!/usr/bin/env bash
# PreToolUse-Hook der Ticket-Agenten: `gh pr ready` nur, wenn am PR ein Kommentar
# „## Code-Review <sha>“ zum aktuellen Head des PRs steht (SKILL.md, Schritt 7).
set -euo pipefail

input=$(cat)

if ! printf '%s' "$input" | grep -q 'gh pr ready'; then
  exit 0
fi

deny() {
  local reason=${1//\"/\'}
  printf '{"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"deny","permissionDecisionReason":"%s"}}\n' "$reason"
  exit 0
}

pr=$(printf '%s' "$input" | sed -n 's/.*gh pr ready \([0-9][0-9]*\).*/\1/p')
[[ -n "$pr" ]] || deny "gh pr ready nur mit PR-Nummer aufrufen, als einzelnen Befehl: gh pr ready <pr>."

head_sha=$(gh pr view "$pr" --json headRefOid --jq .headRefOid) || deny "PR $pr nicht lesbar."
short_sha=${head_sha:0:7}

if gh pr view "$pr" --json comments --jq '.comments[].body' \
  | grep -qE "^## Code-Review ${short_sha}"; then
  exit 0
fi

deny "Am PR $pr fehlt der Kommentar '## Code-Review ${short_sha}' zum gepushten Head ${head_sha}. Erst /code-review gegen origin/main laufen lassen, Befunde beheben, pushen, dann das Ergebnis als PR-Kommentar posten (SKILL.md, Schritt 7). Danach erneut gh pr ready $pr."
