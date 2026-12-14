#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DEST="$ROOT/engine"
REV=c2452ed24238ede7525fd623bdb33a49562eefbd
if [ ! -d "$DEST/.git" ]; then
  git init "$DEST"
  git -C "$DEST" remote add origin https://github.com/openfrontio/OpenFrontIO.git
fi
git -C "$DEST" fetch --depth 1 origin "$REV"
git -C "$DEST" checkout --detach "$REV"
node "$ROOT/scripts/patch.mjs" "$DEST"
cd "$DEST"
npm run inst
npm run build-prod
