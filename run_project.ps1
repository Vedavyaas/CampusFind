<#
.SYNOPSIS
  Starts both the CampusFind backend (port 5000) and frontend (port 3000)
  from a single terminal. Press Ctrl+C to stop both.
#>

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

$RootDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$BackendDir = Join-Path $RootDir 'backend'
$FrontendDir = Join-Path $RootDir 'frontend'

if (-not (Test-Path (Join-Path $BackendDir 'node_modules')) -or
    -not (Test-Path (Join-Path $FrontendDir 'node_modules'))) {
  Write-Error "Dependencies missing. Run .\setup.ps1 first."
}

if (-not (Test-Path (Join-Path $BackendDir '.env'))) {
  Write-Warning "backend/.env not found. Run .\setup.ps1 or copy backend/.env.example to backend/.env."
}

Write-Host "Starting CampusFind..." -ForegroundColor Green
Write-Host "  Backend:  http://localhost:5000" -ForegroundColor Cyan
Write-Host "  Frontend: http://localhost:3000" -ForegroundColor Cyan
Write-Host "  Admin:    http://localhost:3000/admin/login" -ForegroundColor Cyan
Write-Host "Press Ctrl+C to stop both servers.`n" -ForegroundColor Yellow

$backendProc = $null
$frontendProc = $null

try {
  $backendProc = Start-Process -FilePath 'cmd.exe' `
    -ArgumentList '/c', 'npm run dev' `
    -WorkingDirectory $BackendDir `
    -NoNewWindow -PassThru

  $frontendProc = Start-Process -FilePath 'cmd.exe' `
    -ArgumentList '/c', 'npm run dev' `
    -WorkingDirectory $FrontendDir `
    -NoNewWindow -PassThru

  while (-not $backendProc.HasExited -and -not $frontendProc.HasExited) {
    Start-Sleep -Milliseconds 500
  }
} finally {
  Write-Host "`nStopping CampusFind servers..." -ForegroundColor Yellow
  if ($backendProc -and -not $backendProc.HasExited) {
    & taskkill /PID $backendProc.Id /T /F 2>$null | Out-Null
  }
  if ($frontendProc -and -not $frontendProc.HasExited) {
    & taskkill /PID $frontendProc.Id /T /F 2>$null | Out-Null
  }
  Write-Host "Stopped." -ForegroundColor Green
}
