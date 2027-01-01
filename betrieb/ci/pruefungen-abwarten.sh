#!/usr/bin/env bash
# Wartet auf die Prüfungen `api`, `ts` und `betrieb` und scheitert, wenn eine nicht grün ist. Je Prüfung zählt der jüngste
# Lauf auf main bis zum Commit, ob durch Push oder von Hand gestartet: Hat ihr Pfadfilter den Commit ausgeschlossen,
# steckt der zuletzt geprüfte Code trotzdem in seinen Images (bei `betrieb` nur Konfiguration und Images, der Stack läuft
# nicht bei jeder Codeänderung).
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
# Der jüngste Lauf steht zuerst.
laeufe_auf_main() {
    gh api "repos/$repository/actions/workflows/$1.yml/runs?per_page=100${2:-}" --paginate \
        --jq '.workflow_runs[] | select((.event == "push" or .event == "workflow_dispatch") and .head_branch == "main")
            | "\(.run_number) \(.head_sha) \(.status) \(.conclusion)"' |
        sort --numeric-sort --reverse | cut --delimiter=' ' --fields=2-
}

juengster_gepruefter_commit() {
    awk 'NR == FNR { geprueft[$1]; next } $1 in geprueft { print; exit }' <(echo "$1") <(echo "$historie")
}

juengster_lauf_zu() { grep --max-count=1 "^$1 " <<<"$2"; }

deployment_ablehnen() {
    local pruefung=$1 commit=$2 meldung=$3 neustart=""
    if [[ $pruefung == betrieb ]]; then
        neustart=" Neu starten: gh workflow run betrieb.yml --ref main. Ist der Lauf grün, das Deployment neu starten:
gh run rerun ${GITHUB_RUN_ID:-<id>}. Steht main inzwischen weiter als $commit, stattdessen dessen Kennung deployen:
gh workflow run deployment.yml -f version=<commit>."
    fi
    abbrechen "$meldung, kein Deployment.$neustart"
}

for pruefung in api ts betrieb; do
    alle_laeufe=$(laeufe_auf_main "$pruefung")
    gepruefter_commit=$(juengster_gepruefter_commit "$alle_laeufe")
    if [[ -z $gepruefter_commit ]]; then
        echo "Prüfung $pruefung lief bis $commit nie."
        continue
    fi
    juengster_lauf=$(juengster_lauf_zu "$gepruefter_commit" "$alle_laeufe")
    for ((versuch = 1; ; versuch++)); do
        if [[ $juengster_lauf == *" completed "* ]]; then
            [[ $juengster_lauf == *" completed success" ]] ||
                deployment_ablehnen "$pruefung" "$commit" "Prüfung $pruefung ist für $gepruefter_commit nicht grün"
            echo "Prüfung $pruefung ist für $gepruefter_commit grün."
            break
        fi
        ((versuch < versuche)) || deployment_ablehnen "$pruefung" "$commit" "Prüfung $pruefung ist nicht fertig geworden"
        sleep "$pause"
        laeufe=$(laeufe_auf_main "$pruefung" "&head_sha=$gepruefter_commit")
        [[ -n $laeufe ]] || deployment_ablehnen "$pruefung" "$commit" "Die Läufe der Prüfung $pruefung sind verschwunden"
        juengster_lauf=$(juengster_lauf_zu "$gepruefter_commit" "$laeufe")
    done
done
