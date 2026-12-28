#!/bin/zsh
set -e
cd "${0:A:h}"
export PATH="$PATH:/opt/homebrew/bin:/usr/local/bin"
if ! command -v node >/dev/null || ! node -e 'process.exit(Number(process.versions.node.split(".")[0]) < 24 ? 1 : 0)'; then
  echo "Install Node.js 24 or newer and try again."
  exit 1
fi
node build.mjs
address=$(ipconfig getifaddr en0 || ipconfig getifaddr en1 || true)
if [[ -n "${PETAL_HOST:-}" && "$PETAL_HOST" != "0.0.0.0" ]]; then address="$PETAL_HOST"; fi
if [[ "$address" == *:* ]]; then address="[$address]"; fi
echo "Keep this window open during the game. Press Control-C to stop."
(sleep 1; open "http://${address:-localhost}:${PORT:-4173}") &
exec node local.mjs
