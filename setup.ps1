<#
.SYNOPSIS
  Interactive setup & upgrade script for CampusFind (Windows PowerShell).
  Installs/upgrades Node.js, Git, optional local MongoDB, npm dependencies,
  and configures Option A / Option B choices for Database and Email.
#>

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

$RootDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$BackendDir = Join-Path $RootDir 'backend'
$FrontendDir = Join-Path $RootDir 'frontend'

function Write-Step($msg) {
  Write-Host "`n==> $msg" -ForegroundColor Cyan
}

function Ensure-WingetPackage($id, $name) {
  if (-not (Get-Command winget -ErrorAction SilentlyContinue)) {
    Write-Warning "winget is not available. Please install or upgrade $name manually."
    return
  }

  $installed = winget list --id $id --exact 2>$null | Out-String
  if ($installed -match [regex]::Escape($id)) {
    Write-Host "$name is already installed. Checking for upgrades..." -ForegroundColor Green
    winget upgrade --id $id --exact --accept-package-agreements --accept-source-agreements
  } else {
    Write-Host "Installing $name..." -ForegroundColor Yellow
    winget install --id $id --exact --accept-package-agreements --accept-source-agreements
  }
}

Write-Host "=== CampusFind Setup & Upgrade ===" -ForegroundColor Green

# 1. Core system tools (Node.js LTS & Git)
Write-Step "Checking Node.js and Git"
Ensure-WingetPackage -id 'OpenJS.NodeJS.LTS' -name 'Node.js LTS'
Ensure-WingetPackage -id 'Git.Git' -name 'Git'

# Refresh PATH in current session in case Node/Git was just installed
$env:Path = [System.Environment]::GetEnvironmentVariable('Path', 'Machine') + ';' +
            [System.Environment]::GetEnvironmentVariable('Path', 'User')

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  throw "Node.js is required but was not found on PATH. Restart your terminal and re-run setup.ps1."
}

# 2. Database choice: Option A (Atlas) or Option B (Local MongoDB)
Write-Step "Database Setup"
Write-Host "  [A] MongoDB Atlas (cloud cluster - no local install needed)"
Write-Host "  [B] Local MongoDB Community Server (install/upgrade locally via winget)"
do {
  $dbChoice = (Read-Host "Choose Database option (A or B)").Trim().ToUpper()
} while ($dbChoice -notin @('A', 'B'))

if ($dbChoice -eq 'B') {
  Ensure-WingetPackage -id 'MongoDB.Server' -name 'MongoDB Community Server'
} else {
  Write-Host "Selected Option A (MongoDB Atlas). Make sure MONGODB_URI in backend/.env points to your Atlas cluster." -ForegroundColor Green
}

# 3. Install & upgrade npm packages
Write-Step "Installing and upgrading backend npm packages"
Push-Location $BackendDir
try {
  npm install
  npm update
} finally {
  Pop-Location
}

Write-Step "Installing and upgrading frontend npm packages"
Push-Location $FrontendDir
try {
  npm install
  npm update
} finally {
  Pop-Location
}

# 4. Email / OTP provider choice: Option A (Resend) or Option B (SMTP + nodemailer)
Write-Step "Email / OTP Provider Setup"
Write-Host "  [A] Resend HTTPS API (uses built-in fetch, no extra package)"
Write-Host "  [B] SMTP / Gmail (installs/upgrades nodemailer in backend/)"
do {
  $mailChoice = (Read-Host "Choose Email option (A or B)").Trim().ToUpper()
} while ($mailChoice -notin @('A', 'B'))

if ($mailChoice -eq 'B') {
  Write-Host "Installing/upgrading nodemailer in backend/..." -ForegroundColor Yellow
  Push-Location $BackendDir
  try {
    npm install nodemailer@latest
  } finally {
    Pop-Location
  }
} else {
  Write-Host "Selected Option A (Resend API). Set RESEND_API_KEY and EMAIL_FROM in backend/.env (or OTP_DEV_MODE=true for local dev)." -ForegroundColor Green
}

# 5. Create backend/.env if missing
Write-Step "Checking backend/.env"
$envPath = Join-Path $BackendDir '.env'
$envExamplePath = Join-Path $BackendDir '.env.example'
if (-not (Test-Path $envPath)) {
  if (Test-Path $envExamplePath) {
    Copy-Item $envExamplePath $envPath
    Write-Host "Created backend/.env from .env.example. Fill in your secrets before starting the server." -ForegroundColor Yellow
  }
} else {
  Write-Host "backend/.env already exists (left untouched)." -ForegroundColor Green
}

Write-Host "`nSetup complete!" -ForegroundColor Green
Write-Host "Next steps:"
Write-Host "  1. Verify values in backend/.env (MONGODB_URI, JWT_SECRET, ADMIN_USERNAME, ADMIN_PASSWORD_HASH, and Email/OTP settings)"
Write-Host "  2. Start backend:  cd backend; npm run dev"
Write-Host "  3. Start frontend: cd frontend; npm run dev"
