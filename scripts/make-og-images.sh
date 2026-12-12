#!/usr/bin/env bash
# Renders the 1200 x 630 social share cards (src/og/OgCard.tsx) into public/og/
# with headless Chrome. Run the dev server first:  npm run dev -- --port 5179
set -euo pipefail

PORT="${PORT:-5179}"
CHROME="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
OUT="public/og"
PROFILE="$(mktemp -d)"
trap 'rm -rf "$PROFILE"' EXIT

mkdir -p "$OUT"
for site in hub linux networking docker kubernetes terraform postgres opentelemetry prometheus observability sre mcp; do
  "$CHROME" --headless=new --user-data-dir="$PROFILE" --no-first-run --no-default-browser-check \
    --disable-gpu --hide-scrollbars --force-device-scale-factor=1 --window-size=1200,630 \
    --virtual-time-budget=10000 --screenshot="$OUT/$site.png" "http://localhost:$PORT/?og=$site" >/dev/null 2>&1
  sips -s format jpeg -s formatOptions 88 "$OUT/$site.png" --out "$OUT/$site.jpg" >/dev/null
  rm "$OUT/$site.png"
  echo "public/og/$site.jpg"
done
