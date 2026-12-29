@echo off
chcp 65001 >nul
setlocal

:: Run with Administrator rights to clean stale Public Desktop shortcut & install latest Nagah Desktop cleanly
net session >nul 2>&1
if %errorlevel% neq 0 (
  powershell -NoProfile -ExecutionPolicy Bypass -Command "Start-Process -FilePath '%~f0' -Verb RunAs"
  exit /b
)

:: 1. Remove orphaned All-Users shortcut pointing to deleted C:\Program Files\Nagah\Nagah.exe
if exist "C:\Users\Public\Desktop\النجاح للتدريب والاستشارات.lnk" (
  del /f /q "C:\Users\Public\Desktop\النجاح للتدريب والاستشارات.lnk"
)

:: 2. Install latest downloaded Nagah Desktop installer into stable per-user directory if present
set "UPDATER_SETUP=%LOCALAPPDATA%\nagah-updater\pending\Nagah-Setup-1.4.18.exe"
set "TARGET_DIR=%LOCALAPPDATA%\Programs\Nagah"

for /f "delims=" %%F in ('dir /b /o-d "%LOCALAPPDATA%\nagah-updater\pending\Nagah-Setup-*.exe" 2^>nul') do (
  set "UPDATER_SETUP=%LOCALAPPDATA%\nagah-updater\pending\%%F"
  goto :FOUND_SETUP
)

:FOUND_SETUP
if exist "%UPDATER_SETUP%" (
  echo Installing Nagah Desktop from "%UPDATER_SETUP%" ...
  start "" "%UPDATER_SETUP%"
) else if exist "%TARGET_DIR%\Nagah.exe" (
  powershell -NoProfile -ExecutionPolicy Bypass -Command "$sh = New-Object -ComObject WScript.Shell; $lnk = $sh.CreateShortcut([Environment]::GetFolderPath('Desktop') + '\النجاح للتدريب والاستشارات.lnk'); $lnk.TargetPath = '%TARGET_DIR%\Nagah.exe'; $lnk.WorkingDirectory = '%TARGET_DIR%'; $lnk.IconLocation = '%TARGET_DIR%\Nagah.exe,0'; $lnk.Save()"
)

echo Done! Stale Public Desktop shortcut cleaned.
timeout /t 2 >nul
