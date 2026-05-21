#!/usr/bin/env bash
# Local development setup (skeleton)
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

echo "==> Backend"
cd "$ROOT/backend"
python3 -m venv .venv
# shellcheck disable=SC1091
source .venv/bin/activate
pip install -r requirements.txt
[ -f .env ] || cp .env.example .env

echo "==> Frontend"
cd "$ROOT/frontend"
npm install
[ -f .env.local ] || cp .env.example .env.local

echo "Done. Start Postgres (docker compose up db), then:"
echo "  backend:  uvicorn app.main:app --reload"
echo "  frontend: npm run dev  # http://localhost:3000"
