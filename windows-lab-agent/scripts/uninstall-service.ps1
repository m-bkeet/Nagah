param(
  [string]$ProcessName = "Nagah Lab"
)
$ErrorActionPreference = "SilentlyContinue"
$taskName = "NagahLabAgentBackgroundTask"

# Gracefully stop ONLY the Nagah companion process — NEVER close student files or external apps
Stop-Process -Name $ProcessName -ErrorAction SilentlyContinue
Stop-Process -Name "Nagah Lab Agent" -ErrorAction SilentlyContinue
Unregister-ScheduledTask -TaskName $taskName -Confirm:$false -ErrorAction SilentlyContinue

Write-Output "Nagah companion service stopped cleanly (student files and workspace preserved)."
