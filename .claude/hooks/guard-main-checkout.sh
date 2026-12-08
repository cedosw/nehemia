#!/usr/bin/env bash
# PreToolUse-Hook der Ticket-Agenten: Git-Befehle, die Branch, Index oder Arbeitsverzeichnis ändern, laufen nur in
# einem Worktree unter .claude/worktrees/, nie im Haupt-Checkout (SKILL.md, Harte Regeln). Ohne diesen Schutz lief ein
# Rebase im Haupt-Checkout, nachdem `git worktree add` gescheitert war und der Agent nicht im Worktree stand.
set -euo pipefail

input=$(cat)
command=$(printf '%s' "$input" | jq -r '.tool_input.command // empty')
cwd=$(printf '%s' "$input" | jq -r '.cwd // empty')

changing_subcommands='rebase|checkout|switch|reset|merge|commit|cherry-pick|revert|stash|pull|restore|am|clean|add|rm|mv'
changing_git_call="(^|[;&|(]|[[:space:]])git([[:space:]]+-C[[:space:]]+[^[:space:]]+)?[[:space:]]+(${changing_subcommands})([[:space:]]|$)"

if ! printf '%s' "$command" | grep -qE "$changing_git_call"; then
  exit 0
fi

deny() {
  local reason=${1//\"/\'}
  printf '{"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"deny","permissionDecisionReason":"%s"}}\n' "$reason"
  exit 0
}

target_dir=$(printf '%s' "$command" | sed -nE 's/.*git[[:space:]]+-C[[:space:]]+([^[:space:]]+).*/\1/p' | tr -d "\"'")
if [[ -z "$target_dir" ]]; then
  target_dir=$(printf '%s' "$command" | grep -oE "(^|[;&|(][[:space:]]*)cd[[:space:]]+[^[:space:];&|]+" | tail -n 1 | sed -E 's/.*cd[[:space:]]+//' | tr -d "\"'" || true)
fi
[[ -n "$target_dir" ]] || target_dir=$cwd
[[ "$target_dir" == /* ]] || target_dir="$cwd/$target_dir"

case "$target_dir" in
  */.claude/worktrees/*) exit 0 ;;
esac

deny "Git-Befehl, der Branch oder Dateien ändert, außerhalb eines Ticket-Worktrees (Ziel: $target_dir). Ticket-Agenten arbeiten nur in .claude/worktrees/ticket-<nr> (SKILL.md, Schritt 3). Prüfe mit 'git worktree list', ob dein Worktree existiert, und rufe Git dort auf, z. B. 'git -C <repo>/.claude/worktrees/ticket-<nr> rebase origin/main'. Ist 'git worktree add' gescheitert, den Grund beheben oder aufhören und melden."
