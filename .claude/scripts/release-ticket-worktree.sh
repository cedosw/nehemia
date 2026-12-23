#!/usr/bin/env bash
set -euo pipefail

fail() { echo "release-ticket-worktree: $1" >&2; exit 1; }

nr="${1:-}"
[[ "$nr" =~ ^[0-9]+$ ]] || fail "Aufruf: .claude/scripts/release-ticket-worktree.sh <issue-nr>"

repo_root=$(dirname "$(git rev-parse --path-format=absolute --git-common-dir)")
worktree="$repo_root/.claude/worktrees/ticket-$nr"
if [[ ! -d "$worktree" ]]; then
    echo "release-ticket-worktree: kein Worktree $worktree, nichts zu tun"
    exit 0
fi

branch=$(git -C "$worktree" symbolic-ref --quiet --short HEAD) || fail "im Worktree ist kein Branch ausgecheckt"
[[ "$branch" =~ ^(api|web|app|docs|betrieb)/$nr-[a-z0-9-]+$ ]] || fail "Branch '$branch' ist kein Ticket-Branch für #$nr"

[[ -z "$(git -C "$worktree" status --porcelain)" ]] || fail "Worktree hat nicht committete Änderungen, erst committen und pushen"

git -C "$worktree" fetch --quiet origin
git -C "$worktree" rev-parse --verify --quiet "origin/$branch" > /dev/null || fail "Branch '$branch' gibt es auf origin nicht, noch nicht gepusht oder nach dem Merge gelöscht"
[[ "$(git -C "$worktree" rev-parse HEAD)" == "$(git -C "$worktree" rev-parse "origin/$branch")" ]] \
    || fail "lokaler Stand von '$branch' weicht von origin ab, erst pushen"

git -C "$repo_root" worktree remove "$worktree"
echo "Worktree $worktree entfernt. Branch '$branch' bleibt lokal und auf origin und lässt sich jetzt im Haupt-Checkout auschecken."
