# Creates a full backup of the Neon database using the DATABASE_URL from .env
# Usage (from the project root):
#   powershell -ExecutionPolicy Bypass -File scripts/backup.ps1
param()

$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $PSScriptRoot
$envFile = Join-Path $root '.env'

if (-not (Test-Path $envFile)) {
    Write-Host "ERROR: .env not found. Copy .env.example to .env first." -ForegroundColor Red
    exit 1
}

$line = (Get-Content $envFile | Where-Object { $_ -match '^DATABASE_URL=' } | Select-Object -First 1)
if (-not $line) {
    Write-Host "ERROR: DATABASE_URL not found in .env" -ForegroundColor Red
    exit 1
}

$url = $line.Substring('DATABASE_URL='.Length).Trim().Trim('"')

$backupFile = Join-Path $root ("backup_" + (Get-Date -Format 'yyyyMMdd_HHmmss') + ".sql")

if (-not (Get-Command pg_dump -ErrorAction SilentlyContinue)) {
    Write-Host "ERROR: pg_dump is not installed." -ForegroundColor Red
    Write-Host "Install PostgreSQL tools, e.g.: winget install PostgreSQL.PostgreSQL" -ForegroundColor Yellow
    Write-Host "Then add the bin directory to PATH and re-run this script." -ForegroundColor Yellow
    exit 1
}

Write-Host "Backing up database to $backupFile ..." -ForegroundColor Cyan
& pg_dump $url --no-owner --no-privileges -f $backupFile

if ($LASTEXITCODE -ne 0) {
    Write-Host "ERROR: backup failed." -ForegroundColor Red
    exit 1
}

Write-Host "Backup created: $backupFile" -ForegroundColor Green
Write-Host "Restore later with:  psql `"$url`" -f `"$backupFile`"" -ForegroundColor Green
