/**
 * Shared generator for Nagah-Lab-Student.bat (Windows 10/11).
 *
 * Clean, 100% Smart-App-Control-safe design:
 *  - ZERO dynamic C# compilation (no csc.exe, no unsigned NagahLab.exe, no Add-Type)
 *  - ZERO Base64 dropper / obfuscation (no .b64, no -ExecutionPolicy Bypass, no -WindowStyle Hidden)
 *  - Executes ONLY built-in Microsoft-signed Windows binaries (cmd.exe, curl.exe, msedge.exe / chrome.exe)
 *  - Cleans up any legacy unsigned NagahLab.exe from earlier installs
 *  - Downloads the circular Nagah .ico icon, creates Desktop & Start Menu shortcuts pointing directly
 *    to Edge/Chrome in isolated app-kiosk profile mode, and opens the student lab immediately.
 */

function sanitizeBatValue(raw: string): string {
  // Strip CR/LF and dangerous shell metacharacters while preserving valid URL characters
  return String(raw || '')
    .trim()
    .replace(/[\r\n"`^|<>]/g, '');
}

function escapePsSingleQuote(raw: string): string {
  return String(raw || '').replace(/'/g, "''");
}

export function buildNagahLabStudentBat(kioskUrl: string, baseUrl: string): string {
  const safeBase = sanitizeBatValue(baseUrl).replace(/\/+$/, '');
  const safeKioskUrl = sanitizeBatValue(kioskUrl);
  const icoUrl = `${safeBase}/nagah-lab.ico`;
  const fallbackIcoUrl = `${safeBase}/favicon.ico`;

  // Escape '%' as '%%' for .bat literal assignment
  const batKioskUrl = safeKioskUrl.replace(/%/g, '%%');
  const batIcoUrl = icoUrl.replace(/%/g, '%%');
  const batFallbackIcoUrl = fallbackIcoUrl.replace(/%/g, '%%');

  const psKioskUrl = escapePsSingleQuote(safeKioskUrl);

  const lines: string[] = [
    '@echo off',
    'setlocal EnableExtensions',
    'chcp 65001 >nul 2>&1',
    'title Nagah Training Lab - Student Station',
    '',
    'set "LAB_DIR=%LOCALAPPDATA%\\NagahLab"',
    'set "PROFILE_DIR=%LAB_DIR%\\Profile"',
    'set "ICO_FILE=%LAB_DIR%\\nagah-lab.ico"',
    `set "KIOSK_URL=${batKioskUrl}"`,
    `set "ICO_URL=${batIcoUrl}"`,
    `set "FALLBACK_ICO_URL=${batFallbackIcoUrl}"`,
    '',
    'if not exist "%LAB_DIR%" mkdir "%LAB_DIR%" >nul 2>&1',
    'if not exist "%PROFILE_DIR%" mkdir "%PROFILE_DIR%" >nul 2>&1',
    '',
    'rem Remove any legacy unsigned helper binaries from older installs',
    'if exist "%LAB_DIR%\\NagahLab.exe" del /f /q "%LAB_DIR%\\NagahLab.exe" >nul 2>&1',
    'if exist "%LAB_DIR%\\NagahLab.cs" del /f /q "%LAB_DIR%\\NagahLab.cs" >nul 2>&1',
    '',
    'echo ======================================================',
    'echo   Nagah Training Center - Student Lab Setup',
    'echo ======================================================',
    'echo.',
    'echo [1/3] Preparing Nagah Lab icon...',
    'where curl.exe >nul 2>&1',
    'if %errorlevel%==0 (',
    '  curl.exe -fsSL --connect-timeout 8 "%ICO_URL%" -o "%ICO_FILE%" >nul 2>&1',
    '  if not exist "%ICO_FILE%" curl.exe -fsSL --connect-timeout 8 "%FALLBACK_ICO_URL%" -o "%ICO_FILE%" >nul 2>&1',
    ')',
    '',
    'echo [2/3] Locating Microsoft Edge or Google Chrome...',
    'set "BROWSER="',
    'if exist "%ProgramFiles(x86)%\\Microsoft\\Edge\\Application\\msedge.exe" set "BROWSER=%ProgramFiles(x86)%\\Microsoft\\Edge\\Application\\msedge.exe"',
    'if not defined BROWSER if exist "%ProgramFiles%\\Microsoft\\Edge\\Application\\msedge.exe" set "BROWSER=%ProgramFiles%\\Microsoft\\Edge\\Application\\msedge.exe"',
    'if not defined BROWSER if exist "%ProgramFiles%\\Google\\Chrome\\Application\\chrome.exe" set "BROWSER=%ProgramFiles%\\Google\\Chrome\\Application\\chrome.exe"',
    'if not defined BROWSER if exist "%ProgramFiles(x86)%\\Google\\Chrome\\Application\\chrome.exe" set "BROWSER=%ProgramFiles(x86)%\\Google\\Chrome\\Application\\chrome.exe"',
    'if not defined BROWSER if exist "%LOCALAPPDATA%\\Google\\Chrome\\Application\\chrome.exe" set "BROWSER=%LOCALAPPDATA%\\Google\\Chrome\\Application\\chrome.exe"',
    '',
    'if not defined BROWSER (',
    '  echo Opening Nagah Lab in default browser...',
    '  start "" "%KIOSK_URL%"',
    '  exit /b 0',
    ')',
    '',
    'echo [3/3] Creating Desktop and Start Menu shortcuts...',
    'set "NAGAH_BROWSER=%BROWSER%"',
    'set "NAGAH_PROFILE=%PROFILE_DIR%"',
    'set "NAGAH_ICON=%ICO_FILE%"',
    `powershell.exe -NoProfile -Command "$ws = New-Object -ComObject WScript.Shell; $q = [char]34; $b = $env:NAGAH_BROWSER; $p = $env:NAGAH_PROFILE; $ic = $env:NAGAH_ICON; $u = '${psKioskUrl}'; $a = '--user-data-dir=' + $q + $p + $q + ' --app=' + $q + $u + $q + ' --start-maximized --no-first-run --no-default-browser-check --disable-features=TranslateUI'; $targets = @((Join-Path ([Environment]::GetFolderPath('Desktop')) 'Nagah Lab.lnk'), (Join-Path $env:APPDATA 'Microsoft\\Windows\\Start Menu\\Programs\\Nagah Lab.lnk')); foreach ($t in $targets) { try { $sc = $ws.CreateShortcut($t); $sc.TargetPath = $b; $sc.Arguments = $a; $sc.WorkingDirectory = (Split-Path -Parent $b); if (Test-Path $ic) { $sc.IconLocation = ($ic + ',0') }; $sc.Description = 'Nagah Training Center - Student Lab'; $sc.Save() } catch {} }" >nul 2>&1`,
    '',
    'echo Launching Nagah Lab Student Station...',
    'start "" "%BROWSER%" --user-data-dir="%PROFILE_DIR%" --app="%KIOSK_URL%" --start-maximized --no-first-run --no-default-browser-check --disable-features=TranslateUI',
    'exit /b 0',
    ''
  ];

  return lines.join('\r\n');
}
