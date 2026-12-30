@echo off
setlocal EnableExtensions
chcp 65001 >nul 2>&1
title Nagah Local Server Launcher

set "PROJECT_DIR=C:\Users\m_bke\antigravity\Nagah-M-S"
set "SERVER_FILE=%PROJECT_DIR%\server.cjs"
if not exist "%SERVER_FILE%" set "SERVER_FILE=%PROJECT_DIR%\dist\server.cjs"
set "PORT=3000"
set "URL=http://127.0.0.1:%PORT%/"

set "NODE_EXE=C:\Program Files\nodejs\node.exe"
if not exist "%NODE_EXE%" set "NODE_EXE=node"

if not exist "%PROJECT_DIR%" (
  echo [ERROR] Project folder not found: %PROJECT_DIR%
  pause
  exit /b 1
)

if not exist "%SERVER_FILE%" (
  echo [INFO] Building server.cjs first...
  cd /d "%PROJECT_DIR%"
  call npm run build
  if errorlevel 1 (
    echo [ERROR] Build failed.
    pause
    exit /b 1
  )
  set "SERVER_FILE=%PROJECT_DIR%\server.cjs"
)

powershell -NoProfile -Command "try { $r = Invoke-WebRequest -UseBasicParsing -Uri 'http://127.0.0.1:3000/api/health' -TimeoutSec 2; if ($r.StatusCode -ge 200 -and $r.StatusCode -lt 400) { exit 0 } else { exit 1 } } catch { exit 1 }" >nul 2>&1
if not errorlevel 1 goto OPEN_BROWSER

echo [INFO] Starting Nagah Local Server on %URL% ...
set "NODE_ENV=production"
set "PORT=3000"
set "DEFAULT_APP_PORT=3000"
set "NAGAH_HYBRID_SYNC=0"
set "NAGAH_PAUSE_EXTERNAL_CLOUD_SYNC=1"
start "Nagah Local Server" /min /D "%PROJECT_DIR%" "%NODE_EXE%" "%SERVER_FILE%"

set /a TRIES=0
:WAIT_LOOP
powershell -NoProfile -Command "try { $r = Invoke-WebRequest -UseBasicParsing -Uri 'http://127.0.0.1:3000/api/health' -TimeoutSec 2; if ($r.StatusCode -ge 200 -and $r.StatusCode -lt 400) { exit 0 } else { exit 1 } } catch { exit 1 }" >nul 2>&1
if not errorlevel 1 goto OPEN_BROWSER
set /a TRIES+=1
if %TRIES% GEQ 25 goto OPEN_BROWSER
timeout /t 1 /nobreak >nul
goto WAIT_LOOP

:OPEN_BROWSER
start "" "%URL%"
exit /b 0