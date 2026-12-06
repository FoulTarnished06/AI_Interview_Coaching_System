#!/usr/bin/env bash
# Interview Coach: one-command setup for macOS and Linux.
# Run from the project folder:  bash setup.sh
# Add --skip-models to skip downloading the speech models now.
set -e
ROOT="$(cd "$(dirname "$0")" && pwd)"

command -v python3 >/dev/null || { echo "Install Python 3.11 or later: https://www.python.org/downloads/"; exit 1; }
command -v node >/dev/null || { echo "Install Node.js 20 or later: https://nodejs.org/"; exit 1; }
python3 -c 'import sys; sys.exit(0 if sys.version_info >= (3, 11) else 1)' || { echo "Python 3.11 or later is needed."; exit 1; }
[ "$(node -p 'process.versions.node.split(".")[0]')" -ge 20 ] || { echo "Node.js 20 or later is needed."; exit 1; }

echo "==> Backend packages"
cd "$ROOT/backend"
[ -d .venv ] || python3 -m venv .venv
.venv/bin/python -m pip install --upgrade pip --quiet
.venv/bin/python -m pip install -r requirements-dev.txt
[ -f .env ] || { cp .env.example .env; echo "Created backend/.env. Add your keys there."; }

if [ "$1" != "--skip-models" ]; then
  echo "==> Downloading speech models (about 500 MB, only once)"
  .venv/bin/python -c "from app.services import speech, voice; speech._get_model(); voice._get_kokoro()" || echo "Model download failed; the app will retry on first use."
fi

echo "==> Frontend packages"
cd "$ROOT/frontend"
npm install

echo "Setup complete. Start the app with: bash start.sh"
