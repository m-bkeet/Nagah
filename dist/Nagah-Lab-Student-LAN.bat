@echo off
setlocal EnableExtensions
chcp 65001 >nul 2>&1
title Nagah Lab - Student Shortcut Installer

set "BASE_URL=http://192.168.1.2:3000"
set "KIOSK_URL=%BASE_URL%/lab"
set "LAB_DIR=%LOCALAPPDATA%\NagahLab"
set "PROFILE_DIR=%LAB_DIR%\Profile"
set "ICO_FILE=%LAB_DIR%\nagah-lab.ico"

if not exist "%LAB_DIR%" mkdir "%LAB_DIR%" >nul 2>&1
if not exist "%PROFILE_DIR%" mkdir "%PROFILE_DIR%" >nul 2>&1

echo ======================================================
echo   Nagah Training Center - Student Lab Shortcut Setup
echo ======================================================
echo.
echo [1/3] Downloading Nagah Lab icon...
curl.exe -fsSL --connect-timeout 6 "%BASE_URL%/nagah-lab.ico" -o "%ICO_FILE%" >nul 2>&1
if not exist "%ICO_FILE%" curl.exe -fsSL --connect-timeout 6 "%BASE_URL%/favicon.ico" -o "%ICO_FILE%" >nul 2>&1

echo [2/3] Finding Microsoft Edge or Google Chrome...
set "BROWSER="
if exist "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" set "BROWSER=%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
if not defined BROWSER if exist "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" set "BROWSER=%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"
if not defined BROWSER if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" set "BROWSER=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
if not defined BROWSER if exist "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" set "BROWSER=%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"
if not defined BROWSER if exist "%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe" set "BROWSER=%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe"

if not defined BROWSER (
  start "" "%KIOSK_URL%"
  exit /b 0
)

echo [3/3] Creating permanent Desktop shortcut...
set "NAGAH_BROWSER=%BROWSER%"
set "NAGAH_PROFILE=%PROFILE_DIR%"
set "NAGAH_ICON=%ICO_FILE%"
set "NAGAH_URL=%KIOSK_URL%"
powershell.exe -NoProfile -Command "$ws = New-Object -ComObject WScript.Shell; $q = [char]34; $b = $env:NAGAH_BROWSER; $p = $env:NAGAH_PROFILE; $ic = $env:NAGAH_ICON; $u = $env:NAGAH_URL; $a = '--user-data-dir=' + $q + $p + $q + ' --app=' + $q + $u + $q + ' --start-maximized --no-first-run --no-default-browser-check --disable-features=TranslateUI'; $targets = @((Join-Path ([Environment]::GetFolderPath('Desktop')) 'Nagah Lab.lnk'), (Join-Path $env:APPDATA 'Microsoft\Windows\Start Menu\Programs\Nagah Lab.lnk')); foreach ($t in $targets) { try { $sc = $ws.CreateShortcut($t); $sc.TargetPath = $b; $sc.Arguments = $a; $sc.WorkingDirectory = (Split-Path -Parent $b); if (Test-Path $ic) { $sc.IconLocation = ($ic + ',0') }; $sc.Description = 'Nagah Training Center - Student Lab (Local LAN)'; $sc.Save() } catch {} }" >nul 2>&1

echo [OK] Desktop shortcut "Nagah Lab" created! You can now delete this .bat file safely.
start "" "%BROWSER%" --user-data-dir="%PROFILE_DIR%" --app="%KIOSK_URL%" --start-maximized --no-first-run --no-default-browser-check --disable-features=TranslateUI
exit /b 0