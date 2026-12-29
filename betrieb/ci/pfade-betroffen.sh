#!/usr/bin/env bash
# Schreibt `betroffen=true|false`: Ändert der Pull Request Pfade, die der Push-Trigger des Workflows nennt? Ein `paths:` am
# Trigger `pull_request` geht nicht, weil eine Pflichtprüfung, die nie startet, den Pull Request für immer blockiert.
# Läuft in einem Checkout des Merge-Commits mit `fetch-depth: 2`, dessen erster Elternteil der Basis-Branch ist.
set -euo pipefail

abbrechen() { echo "$*" >&2; exit 1; }

workflow=${1:?Aufruf: pfade-betroffen.sh <workflow.yml>}
git rev-parse --verify --quiet "HEAD^2" >/dev/null || abbrechen "HEAD ist kein Merge-Commit eines Pull Requests."

muster=$(yq -r '.on.push.paths[]' "$workflow")
[[ -n $muster ]] || abbrechen "$workflow nennt unter on.push.paths keine Pfade."
# Wer dieses Skript ändert, ändert die Entscheidung aller Workflows, dann laufen alle Prüfungen.
pfade=("betrieb/ci/pfade-betroffen.sh")
while read -r pfad; do
    [[ $pfad != '!'* ]] || abbrechen "Ausschlüsse wie '$pfad' werden nicht unterstützt."
    pfade+=(":(glob)$pfad")
done <<<"$muster"

# Ohne Umbenennungserkennung zählt beim Verschieben auch der alte Pfad.
geaendert=$(git diff --no-renames --name-only HEAD^1 HEAD -- "${pfade[@]}")
if [[ -n $geaendert ]]; then echo "betroffen=true"; else echo "betroffen=false"; fi
