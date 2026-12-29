#!/usr/bin/env bash
# Die Funktionen werden indirekt über `pruefe` aufgerufen, das erkennt shellcheck nicht.
# shellcheck disable=SC2317,SC2329
# Prüft in einem Wegwerf-Repo, welche Änderungen eines Pull Requests als betroffen gelten. Braucht `yq`.
set -uo pipefail

skript=$(cd "$(dirname "$0")/.." && pwd)/ci/pfade-betroffen.sh
tmp=$(mktemp -d) || exit 1
trap 'rm -rf "${tmp:?}"' EXIT
fehler=0

pruefe() {
    local beschreibung=$1
    shift
    if "$@"; then
        echo "ok: $beschreibung"
    else
        echo "FEHLER: $beschreibung"
        sed 's/^/    /' "$tmp/ausgabe"
        fehler=1
    fi
}
scheitert() { ! "$@"; }

repo=$tmp/repo
im_repo() {
    git -C "$repo" -c user.name=test -c user.email=test@example.org -c commit.gpgsign=false "$@"
}
committen() { im_repo add --all && im_repo commit --quiet --no-verify --message="$1"; }

git init --quiet --initial-branch=main "$repo"
mkdir "$repo/api" "$repo/docs"
echo "Inhalt, an dem Git eine Umbenennung erkennen würde" >"$repo/api/Alt.kt"
echo "on: { push: { paths: ['api/**', '**/Dockerfile'] } }" >"$repo/workflow.yml"
echo "on: { push: { paths: ['api/**', '!api/docs/**'] } }" >"$repo/ausschluss.yml"
echo "on: { push: {} }" >"$repo/ohne-pfade.yml"
committen basis

# Baut wie GitHub den Merge-Commit eines Pull Requests, der die übergebene Änderung enthält.
pull_request() {
    im_repo checkout --quiet main
    im_repo branch --quiet --force pr main
    im_repo checkout --quiet pr
    (cd "$repo" && eval "$1") || exit 1
    committen aenderung
    im_repo checkout --quiet --detach main
    im_repo merge --quiet --no-ff --no-verify --message=merge pr
}
entscheiden() { (cd "$repo" && "$skript" "${1:-workflow.yml}") >"$tmp/ausgabe" 2>&1; }
ergibt() { entscheiden && [[ $(<"$tmp/ausgabe") == "betroffen=$1" ]]; }

pull_request 'echo x >docs/x.md'
pruefe "nur Doku ist nicht betroffen" ergibt false
pull_request 'echo x >api/Neu.kt'
pruefe "eine Datei unter api ist betroffen" ergibt true
pull_request 'mkdir -p api/a/b && echo x >api/a/b/Tief.kt'
pruefe "auch tief verschachtelt" ergibt true
pull_request 'echo x >Dockerfile'
pruefe "ein Glob trifft in der Wurzel" ergibt true
pull_request 'mkdir -p a/b && echo x >a/b/Dockerfile'
pruefe "und in Unterverzeichnissen" ergibt true
pull_request 'echo x >Dockerfile.md'
pruefe "aber nur den ganzen Dateinamen" ergibt false
pull_request 'mkdir -p docs && git mv api/Alt.kt docs/Alt.kt'
pruefe "eine Verschiebung aus api heraus ist betroffen" ergibt true
pull_request 'git rm --quiet api/Alt.kt'
pruefe "eine Löschung ist betroffen" ergibt true

pruefe "Ausschlüsse werden nicht stillschweigend übergangen" scheitert entscheiden ausschluss.yml
pruefe "ein Workflow ohne Pfade bricht ab" scheitert entscheiden ohne-pfade.yml
pruefe "ein fehlender Workflow bricht ab" scheitert entscheiden fehlt.yml
im_repo checkout --quiet main
pruefe "ohne Merge-Commit bricht es ab" scheitert entscheiden

exit $fehler
