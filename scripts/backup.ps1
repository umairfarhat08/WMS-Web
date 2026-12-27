$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

$day = Get-Date -Format "yyyy-MM-dd"
$folder = Join-Path $root "backups\$day"
New-Item -ItemType Directory -Force -Path $folder | Out-Null

npx --yes supabase db dump --remote -f (Join-Path $folder "schema.sql")
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
npx --yes supabase db dump --remote -f (Join-Path $folder "data.sql") --data-only --use-copy
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Output "Backup saved in backups\$day. Copy that folder off this computer."
