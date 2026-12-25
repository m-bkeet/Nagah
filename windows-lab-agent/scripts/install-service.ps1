param(
  [string]$InstallDir = "C:\Users\Public\Nagah Lab",
  [string]$ExeName = "Nagah Lab.exe"
)
$ErrorActionPreference = "SilentlyContinue"

$dataDir = Join-Path $env:ProgramData "NagahLabAgent"
New-Item -ItemType Directory -Force -Path $dataDir | Out-Null
New-Item -ItemType Directory -Force -Path (Join-Path $dataDir "logs") | Out-Null

# Only register background Lab Scheduled Task for Nagah Lab (not Nagah TR trainer/accountant personal machines unless explicitly desired)
if ($ExeName -like "*TR*") {
  Write-Output "Nagah TR installed in interactive tray mode (background lab kiosk service skipped)."
  exit 0
}

$exePath = Join-Path $InstallDir $ExeName
$taskName = "NagahLabAgentBackgroundTask"

$action = New-ScheduledTaskAction -Execute $exePath -Argument "--background-service"
$trigger = New-ScheduledTaskTrigger -AtLogOn
$settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -RestartCount 3 -RestartInterval (New-TimeSpan -Minutes 1) -StartWhenAvailable
Register-ScheduledTask -TaskName $taskName -Action $action -Trigger $trigger -Settings $settings -RunLevel Limited -Force | Out-Null

Write-Output "Nagah Lab startup & recovery task configured cleanly for $ExeName."
