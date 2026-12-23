#!/usr/bin/env bash
# Wartet auf die Prüfungen `api`, `ts` und `betrieb` und scheitert, wenn eine nicht grün ist. Je Prüfung zählt der jüngste
# Push-Lauf auf main bis zum Commit: Hat ihr Pfadfilter den Commit ausgeschlossen, steckt der zuletzt geprüfte Code
# trotzdem in seinen Images (bei `betrieb` nur Konfiguration und Images, der Stack läuft nicht bei jeder Codeänderung).
# Aufruf nach dem Bauen der Images, dann sind die Läufe zum Push sicher angelegt.
# Läuft in einem Checkout mit vollständiger Historie.
set -euo pipefail

abbrechen() { echo "$*" >&2; exit 1; }

commit=${1:?Aufruf: pruefungen-abwarten.sh <commit>}
[[ $commit =~ ^[0-9a-f]{40}$ ]] || abbrechen "'$commit' ist keine vollständige Commit-Kennung."
repository=${GITHUB_REPOSITORY:?}
pause=${PAUSE_SEKUNDEN:-20}
versuche=${VERSUCHE:-180}

unvollstaendig=$(git rev-parse --is-shallow-repository)
[[ $unvollstaendig == false ]] || abbrechen "Der Checkout hat nicht die vollständige Historie."
# Nachfahren stehen vor ihren Vorfahren, der Commit selbst zuerst.
historie=$(git rev-list --topo-order "$commit")

# Ohne Filter in der Anfrage, weil GitHub gefilterte Listen nach 1000 Läufen abschneidet.
push_laeufe_auf_main() {
    gh api "repos/$repository/actions/workflows/$1.yml/runs?per_page=100${2:-}" --paginate \
        --jq '.workflow_runs[] | select(.event == "push" and .head_branch == "main") | "\(.head_sha) \(.status) \(.conclusion)"'
}

juengster_gepruefter_commit() {
    awk 'NR == FNR { geprueft[$1]; next } $1 in geprueft { print; exit }' <(echo "$1") <(echo "$historie")
}

for pruefung in api ts betrieb; do
    alle_laeufe=$(push_laeufe_auf_main "$pruefung")
    gepruefter_commit=$(juengster_gepruefter_commit "$alle_laeufe")
    if [[ -z $gepruefter_commit ]]; then
        echo "Prüfung $pruefung lief bis $commit nie."
        continue
    fi
    laeufe=$(grep "^$gepruefter_commit " <<<"$alle_laeufe")
    for ((versuch = 1; ; versuch++)); do
        if ! grep -qv " completed " <<<"$laeufe"; then
            if grep -qv " completed success$" <<<"$laeufe"; then
                abbrechen "Prüfung $pruefung ist für $gepruefter_commit nicht grün, kein Deployment."
            fi
            echo "Prüfung $pruefung ist für $gepruefter_commit grün."
            break
        fi
        ((versuch < versuche)) || abbrechen "Prüfung $pruefung ist nicht fertig geworden, kein Deployment."
        sleep "$pause"
        laeufe=$(push_laeufe_auf_main "$pruefung" "&head_sha=$gepruefter_commit")
        [[ -n $laeufe ]] || abbrechen "Die Läufe der Prüfung $pruefung sind verschwunden, kein Deployment."
    done
done
