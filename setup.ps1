# Interview Coach: one-command setup for Windows.
# Run from the project folder:
#   powershell -ExecutionPolicy Bypass -File setup.ps1
# Add -SkipModels to skip downloading the speech models now (they download on first use instead).

param([switch]$SkipModels)
$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot

function Step($text) { Write-Host "`n==> $text" -ForegroundColor Cyan }
function Fail($text) { Write-Host "`n$text" -ForegroundColor Red; exit 1 }

Step 'Checking Python and Node.js'
$python = Get-Command python -ErrorAction SilentlyContinue
if (-not $python) { Fail 'Python is not installed. Install Python 3.11 or later from https://www.python.org/downloads/ and tick "Add python.exe to PATH".' }
$pyVersion = (& python -c "import sys; print(f'{sys.version_info[0]}.{sys.version_info[1]}')")
if ([version]$pyVersion -lt [version]'3.11') { Fail "Python $pyVersion found, but 3.11 or later is needed." }
Write-Host "Python $pyVersion"
$node = Get-Command node -ErrorAction SilentlyContinue
if (-not $node) { Fail 'Node.js is not installed. Install Node.js 20 or later (LTS) from https://nodejs.org/' }
$nodeMajor = [int]((& node --version).TrimStart('v').Split('.')[0])
if ($nodeMajor -lt 20) { Fail "Node.js $(& node --version) found, but version 20 or later is needed." }
Write-Host "Node.js $(& node --version)"

Step 'Creating the Python environment (backend\.venv)'
Set-Location "$root\backend"
if (-not (Test-Path '.venv')) { python -m venv .venv }
$venvPython = "$root\backend\.venv\Scripts\python.exe"

Step 'Installing backend packages from backend\requirements-dev.txt'
& $venvPython -m pip install --upgrade pip --quiet
& $venvPython -m pip install -r requirements-dev.txt
if ($LASTEXITCODE -ne 0) { Fail 'Installing backend packages failed. Read the error above.' }

if (-not (Test-Path '.env')) {
  Copy-Item '.env.example' '.env'
  Write-Host 'Created backend\.env from .env.example. Add your API keys and database link there.'
}

if (-not $SkipModels) {
  Step 'Downloading the speech models (about 500 MB, only once)'
  & $venvPython -c "from app.services import speech, voice; speech._get_model(); print('Speech-to-text model ready'); voice._get_kokoro(); print('Interviewer voice model ready')"
  if ($LASTEXITCODE -ne 0) { Write-Host 'Model download failed. The app will try again the first time it needs them.' -ForegroundColor Yellow }
}

Step 'Installing frontend packages from frontend\package.json'
Set-Location "$root\frontend"
npm install
if ($LASTEXITCODE -ne 0) { Fail 'Installing frontend packages failed. Read the error above.' }

Set-Location $root
Write-Host "`nSetup complete. Start the app with:" -ForegroundColor Green
Write-Host '  powershell -ExecutionPolicy Bypass -File start.ps1'
