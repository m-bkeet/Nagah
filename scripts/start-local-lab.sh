#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

if [ ! -f "server.cjs" ]; then
  echo "Building application first..."
  npm run build
fi

export NODE_ENV=production
export PORT="${PORT:-3000}"
export DEFAULT_APP_PORT="$PORT"

echo "========================================================"
echo "  Nagah Training Center - Local Lab Server (LAN)"
echo "========================================================"
echo "Trainer URL: http://127.0.0.1:${PORT}/"
echo "Student Kiosk URLs:"
hostname -I 2>/dev/null | tr ' ' '\n' | grep -E '^[0-9]+\.' | while read -r ip; do
  echo "  -> http://${ip}:${PORT}/?view=kiosk"
done
echo ""
exec node server.cjs
