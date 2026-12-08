#!/usr/bin/env bash
# Stop-Hook: Bevor ein Agent fertig ist, muss `./gradlew verify` in api/ grün sein.
# Läuft nur, wenn es unter api/ uncommittete Änderungen gibt. Exit 2 gibt die Ausgabe an den Agenten zurück.
set -euo pipefail

input=$(cat)
project_dir=$(git rev-parse --show-toplevel)

if [ -z "$(git -C "$project_dir" status --porcelain -- api)" ]; then
  exit 0
fi

# Schutz vor Endlosschleifen: höchstens 3 Nachbesserungsrunden pro Session.
session_id=$(printf '%s' "$input" | sed -n 's/.*"session_id" *: *"\([^"]*\)".*/\1/p')
counter_file="${TMPDIR:-/tmp}/nehemia-api-verify-${session_id:-default}"
max_attempts=3

if output=$(cd "$project_dir/api" && ./gradlew verify --quiet --console=plain 2>&1); then
  rm -f "$counter_file"
  exit 0
fi

attempts=$(( $(cat "$counter_file" 2>/dev/null || echo 0) + 1 ))
echo "$attempts" > "$counter_file"
if [ "$attempts" -gt "$max_attempts" ]; then
  rm -f "$counter_file"
  echo "api: ./gradlew verify schlägt nach $max_attempts Runden weiter fehl. Stoppe, bitte manuell prüfen." >&2
  exit 0
fi

{
  echo "api: ./gradlew verify ist rot (Runde $attempts/$max_attempts). Bitte beheben, bevor du fertig meldest."
  echo "Formatierung: ./gradlew spotlessApply. Architektur-Regeln: api/src/architectureTest/."
  echo
  printf '%s\n' "$output" | grep -vE '^\s+at |^WARNING:' | tail -n 80
} >&2
exit 2
