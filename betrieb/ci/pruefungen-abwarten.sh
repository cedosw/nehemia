#!/usr/bin/env bash
# Wartet auf die Prüfungen `api` und `ts` zum Commit und scheitert, wenn eine nicht grün ist. Eine Prüfung ohne Lauf
# hat ihr Pfadfilter ausgeschlossen. Aufruf nach dem Bauen der Images, dann sind die Läufe zum Push sicher angelegt.
set -euo pipefail

commit=${1:?Aufruf: pruefungen-abwarten.sh <commit>}
[[ $commit =~ ^[0-9a-f]{40}$ ]] || { echo "'$commit' ist keine vollständige Commit-Kennung." >&2; exit 1; }
repository=${GITHUB_REPOSITORY:?}
pause=${PAUSE_SEKUNDEN:-20}
versuche=${VERSUCHE:-180}

for pruefung in api ts; do
    for ((versuch = 1; ; versuch++)); do
        laeufe=$(gh api "repos/$repository/actions/workflows/$pruefung.yml/runs?head_sha=$commit&event=push" \
            --jq '.workflow_runs[] | "\(.status) \(.conclusion)"')
        if [[ -z $laeufe ]]; then
            echo "Prüfung $pruefung lief für $commit nicht."
            break
        fi
        if ! grep -qv '^completed ' <<<"$laeufe"; then
            if grep -qvx 'completed success' <<<"$laeufe"; then
                echo "Prüfung $pruefung ist nicht grün, kein Deployment." >&2
                exit 1
            fi
            echo "Prüfung $pruefung ist grün."
            break
        fi
        if ((versuch >= versuche)); then
            echo "Prüfung $pruefung ist nicht fertig geworden, kein Deployment." >&2
            exit 1
        fi
        sleep "$pause"
    done
done
