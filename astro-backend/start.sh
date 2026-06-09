#!/usr/bin/env bash
# Launches the FastAPI backend using the project's virtualenv.
# This is the script PM2 runs (see ecosystem.config.js).
# Assumes ./deploy.sh has already created venv/ and installed deps.
set -euo pipefail

# Always run from the repo root (directory of this script).
cd "$(dirname "$0")"

HOST="${HOST:-0.0.0.0}"
PORT="${PORT:-8000}"

if [ ! -d "venv" ]; then
  echo "ERROR: venv/ not found. Run ./deploy.sh first (creates venv + installs deps)." >&2
  exit 1
fi

if [ ! -f ".env" ]; then
  echo "WARNING: .env not found in $(pwd). Copy .env.example to .env and fill values." >&2
fi

# shellcheck disable=SC1091
source venv/bin/activate

# exec so uvicorn replaces bash and becomes the process PM2 tracks (clean signals/restarts).
exec uvicorn app.main:app --host "$HOST" --port "$PORT"
