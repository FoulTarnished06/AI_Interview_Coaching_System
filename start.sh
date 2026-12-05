#!/usr/bin/env bash
# Interview Coach: start the backend and frontend. Press Ctrl+C to stop both.
ROOT="$(cd "$(dirname "$0")" && pwd)"
[ -d "$ROOT/backend/.venv" ] || { echo "Run setup first: bash setup.sh"; exit 1; }
(cd "$ROOT/backend" && .venv/bin/python -m uvicorn app.main:app --port 8000) &
BACKEND=$!
trap 'kill $BACKEND 2>/dev/null' EXIT
echo "Backend: http://localhost:8000   Frontend: http://localhost:5173"
cd "$ROOT/frontend" && npm run dev
