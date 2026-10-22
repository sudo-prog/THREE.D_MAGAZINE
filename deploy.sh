#!/usr/bin/env bash
# THREE.D MAGAZINE MAKE — deploy to Cloudflare Pages.
#
# Target: the Pages project that serves the MAKE app.
#         -> https://threed-magazine-make.pages.dev
# NOTE: "threed-magazine" is a DIFFERENT project — it serves the compiled
#       magazine HTML shell, NOT the MAKE app. Deploying there was a bug.
# The project is CLI-only (no git integration), so `git push` does NOT publish.
# The app lives in the subfolder THREE.D_MAGAZINE_MAKE/ and is served from
# the Pages project ROOT, so index.html must be reachable at "/".
#
# Usage:  env -u CLOUDFLARE_API_TOKEN bash deploy.sh
set -euo pipefail

ROOT="/home/thinkpad/Data/20_Projects/20.35_THREE.D_MAGAZINE"
APP="$ROOT/THREE.D_MAGAZINE_MAKE"
PROJECT="threed-magazine-make"
TOKEN_FILE="/tmp/cf_token.txt"

if [ -z "${CLOUDFLARE_API_TOKEN:-}" ]; then
  if [ ! -f "$TOKEN_FILE" ]; then
    echo "ERROR: no CLOUDFLARE_API_TOKEN and no $TOKEN_FILE" >&2
    exit 1
  fi
  export CLOUDFLARE_API_TOKEN="$(cat "$TOKEN_FILE")"
fi

# Stage into a clean dir so the Pages root is the app, not the repo.
STAGE="$ROOT/.deploy-stage"
rm -rf "$STAGE"
mkdir -p "$STAGE"

# Copy the app, excluding dev-only artefacts (never delete from the source tree).
rsync -a \
  --exclude 'e2e/' \
  --exclude 'evidence/' \
  --exclude 'README.md' \
  --exclude 'player_assets/' \
  "$APP/" "$STAGE/"

echo "--- staged payload ---"
( cd "$STAGE" && find . -type f | sort | sed 's|^\./||' )
echo "--- index.html at root? ---"
[ -f "$STAGE/index.html" ] || { echo "ERROR: index.html missing from stage root" >&2; exit 1; }
echo "yes"

cd "$ROOT"
echo "--- deploying ---"
wrangler pages deploy "$STAGE" \
  --project-name="$PROJECT" \
  --branch=main \
  --commit-dirty=true

echo "--- live check ---"
sleep 3
curl -s -o /dev/null -w 'root=%{http_code}\n' "https://$PROJECT.pages.dev/"
