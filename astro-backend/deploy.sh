#!/usr/bin/env bash
# One-time / post-pull setup: create the virtualenv (if missing) and install deps.
# Run this after `git pull` whenever requirements.txt changes.
#   Usage:  ./deploy.sh        (or:  PYTHON=python3.12 ./deploy.sh)
set -euo pipefail

cd "$(dirname "$0")"

PYTHON="${PYTHON:-python3}"

echo ">> Using interpreter: $($PYTHON --version 2>&1)"
echo ">> NOTE: requires Python 3.9-3.12 for the pinned dependency versions."

if [ ! -d "venv" ]; then
  echo ">> Creating virtualenv ..."
  "$PYTHON" -m venv venv
fi

# shellcheck disable=SC1091
source venv/bin/activate

python -m pip install --upgrade pip
pip install -r requirements.txt

echo ""
echo ">> Setup complete."
if [ ! -f ".env" ]; then
  echo ">> ACTION REQUIRED: create .env (cp .env.example .env, then fill in real values)."
fi
echo ">> Start the app with:  pm2 start ecosystem.config.js"
