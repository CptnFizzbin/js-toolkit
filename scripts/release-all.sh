#!/usr/bin/env bash
# Publishes every public workspace package whose version is not yet released.
set -euo pipefail

yarn workspaces list --no-private --json | while read -r line; do
  name=$(node -e 'console.log(JSON.parse(process.argv[1]).name)' "$line")
  yarn ci:release "$name"
done
