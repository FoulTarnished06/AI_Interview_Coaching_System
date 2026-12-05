# Interview Coach: start the backend and frontend, then open the app.
# Run from the project folder:
#   powershell -ExecutionPolicy Bypass -File start.ps1

$root = $PSScriptRoot
if (-not (Test-Path "$root\backend\.venv")) {
  Write-Host 'Run setup first: powershell -ExecutionPolicy Bypass -File setup.ps1' -ForegroundColor Red
  exit 1
}

Start-Process powershell -ArgumentList '-NoExit', '-Command', "Set-Location '$root\backend'; .\.venv\Scripts\python.exe -m uvicorn app.main:app --port 8000"
Start-Process powershell -ArgumentList '-NoExit', '-Command', "Set-Location '$root\frontend'; npm run dev"

Write-Host 'Backend: http://localhost:8000   Frontend: http://localhost:5173'
Write-Host 'Two windows opened. Close them to stop the app.'
Start-Sleep -Seconds 6
Start-Process 'http://localhost:5173'
