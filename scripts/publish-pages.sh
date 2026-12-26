#!/usr/bin/env bash
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$REPO_ROOT"

npm run build:pages
touch dist-pages/.nojekyll

TMP_DIR="$(mktemp -d)"
trap 'rm -rf "$TMP_DIR"' EXIT

cp -R dist-pages/. "$TMP_DIR/"

REMOTE_URL="$(git remote get-url origin)"
git -C "$TMP_DIR" init -b gh-pages >/dev/null
git -C "$TMP_DIR" add -A
git -C "$TMP_DIR" commit -m "deploy: publish Arcade de Arturo ($(date -u '+%Y-%m-%d %H:%M UTC'))" >/dev/null
git -C "$TMP_DIR" remote add origin "$REMOTE_URL"
git -C "$TMP_DIR" push --force origin gh-pages

echo "✅ Publicado en la rama gh-pages."
