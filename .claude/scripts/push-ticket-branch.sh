#!/usr/bin/env bash
# Einziger Weg, auf dem ein Ticket-Agent pusht, auch mit --force-with-lease nach einem Rebase.
# Pusht nur den Branch, der im Worktree des Tickets ausgecheckt ist, und nur, wenn er wie ein Ticket-Branch heißt.
set -euo pipefail

fail() { echo "push-ticket-branch: $1" >&2; exit 1; }

nr="${1:-}"
[[ "$nr" =~ ^[0-9]+$ ]] || fail "Aufruf: .claude/scripts/push-ticket-branch.sh <issue-nr>"

repo_root=$(dirname "$(git rev-parse --path-format=absolute --git-common-dir)")
worktree="$repo_root/.claude/worktrees/ticket-$nr"
[[ -d "$worktree" ]] || fail "kein Worktree $worktree"

branch=$(git -C "$worktree" symbolic-ref --quiet --short HEAD) || fail "im Worktree ist kein Branch ausgecheckt"
[[ "$branch" =~ ^(api|web|app|docs|betrieb)/$nr-[a-z0-9-]+$ ]] \
  || fail "Branch '$branch' ist kein Ticket-Branch für #$nr (<bereich>/$nr-<slug>)"

git -C "$worktree" fetch --quiet origin
git -C "$worktree" push --force-with-lease -u origin "$branch"
