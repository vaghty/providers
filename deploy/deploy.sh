#!/usr/bin/env bash
#
# Build, guard, publish.
#
#   ./deploy/deploy.sh
#
# Deliberately smaller than the landing's deploy script: this app's documents
# are served `no-cache` and its assets are content-hashed, so there is no
# stable-URL cache to purge at the edge beyond the shell itself.
#
# The localhost guard is the load-bearing part. `loadEnv` layers
# .env.production over .env, so an absent or misnamed .env.production means the
# build quietly reads the dev values, satisfies vite.config.ts's REQUIRED_ENV,
# builds green, and ships a bundle pointing at a machine that is not on the
# internet. Nothing else in the pipeline notices.

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
TARGET="${VAGHTY_PROVIDERS_ROOT:-/var/www/vaghty/providers}"

cd "$ROOT"

echo "==> build"
yarn build

echo "==> guard: no localhost in dist"
# Matches an ORIGIN (`//localhost`), not the bare word. The first version of
# this guard grepped for `localhost` and fired on an HTML comment that merely
# explained what the dev value points at — and a guard that cries wolf is a
# guard someone deletes.
if grep -rqIE '//localhost' dist/; then
  echo "    FAIL: a localhost origin appears in dist/ — this build read .env, not .env.production."
  grep -rlIE '//localhost' dist/ | sed 's/^/      /'
  exit 1
fi

echo "==> publish to ${TARGET}"
# --delete is deliberate: orphaned files from previous deploys are how a URL
# that should 404 keeps answering 200 for months.
rsync -a --delete dist/ "${TARGET}/"

echo "==> done"
