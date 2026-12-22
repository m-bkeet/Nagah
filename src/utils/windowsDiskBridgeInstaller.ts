/**
 * Windows Hard-Drive Auto-Sync Service (Localhost Loopback Bridge)
 * Runs silently in Windows background on http://127.0.0.1:47890 (no admin rights required)
 * and writes every platform & lab exam backup directly to C:\Nagah_Local_Storage
 * completely independent of browser cache, refresh, or cloud quotas.
 */

export const WINDOWS_DISK_BRIDGE_URL = 'http://127.0.0.1:47890';

export const NAGAH_DISK_BRIDGE_PS1 = String.raw`$ErrorActionPreference = 'SilentlyContinue'
$port = 47890
$baseDir = 'C:\Nagah_Local_Storage'
try {
  if (-not (Test-Path $baseDir)) { New-Item -ItemType Directory -Path $baseDir -Force | Out-Null }
  $probe = Join-Path $baseDir '.write_test'
  [System.IO.File]::WriteAllText($probe, 'ok')
  Remove-Item $probe -Force
} catch {
  $baseDir = Join-Path $env:USERPROFILE 'Nagah_Local_Storage'
  if (-not (Test-Path $baseDir)) { New-Item -ItemType Directory -Path $baseDir -Force | Out-Null }
}
$dailyDir = Join-Path $baseDir 'Daily'
$labDir = Join-Path $baseDir 'Lab_Exams'
if (-not (Test-Path $dailyDir)) { New-Item -ItemType Directory -Path $dailyDir -Force | Out-Null }
if (-not (Test-Path $labDir)) { New-Item -ItemType Directory -Path $labDir -Force | Out-Null }

function Write-AtomicBytes([string]$targetPath, [byte[]]$bytes) {
  $tmp = $targetPath + '.tmp'
  [System.IO.File]::WriteAllBytes($tmp, $bytes)
  Move-Item -Path $tmp -Destination $targetPath -Force
}

function Sanitize-Part([string]$val, [string]$fallback) {
  if ([string]::IsNullOrWhiteSpace($val)) { return $fallback }
  $clean = [System.Text.RegularExpressions.Regex]::Replace($val, '[^a-zA-Z0-9_\-]', '_')
  if ($clean.Length -gt 48) { $clean = $clean.Substring(0, 48) }
  if ([string]::IsNullOrWhiteSpace($clean)) { return $fallback }
  return $clean
}

$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://127.0.0.1:$port/")
$listener.Start()

while ($listener.IsListening) {
  $ctx = $null
  try {
    $ctx = $listener.GetContext()
    $req = $ctx.Request
    $res = $ctx.Response

    $origin = $req.Headers['Origin']
    if (-not [string]::IsNullOrEmpty($origin)) {
      $res.AddHeader('Access-Control-Allow-Origin', $origin)
      $res.AddHeader('Vary', 'Origin')
    } else {
      $res.AddHeader('Access-Control-Allow-Origin', '*')
    }
    $res.AddHeader('Access-Control-Allow-Private-Network', 'true')
    $res.AddHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
    $res.AddHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With')
    $res.AddHeader('Access-Control-Max-Age', '86400')

    if ($req.HttpMethod -eq 'OPTIONS') {
      $res.StatusCode = 204
      $res.Close()
      continue
    }

    $path = $req.Url.AbsolutePath.ToLowerInvariant()
    $ms = New-Object System.IO.MemoryStream
    if ($req.HasEntityBody) {
      $req.InputStream.CopyTo($ms)
    }
    $bodyBytes = $ms.ToArray()
    $ms.Dispose()

    $outBytes = $null
    if ($path -eq '/health') {
      $fixedPath = Join-Path $baseDir 'Nagah_MS_Fixed_Backup.json'
      $fixedExists = Test-Path $fixedPath
      $fixedUpdated = ''
      if ($fixedExists) {
        $fixedUpdated = (Get-Item $fixedPath).LastWriteTimeUtc.ToString('o')
      }
      $labFiles = @(Get-ChildItem -Path $labDir -Filter '*.json' -ErrorAction SilentlyContinue).Count
      $statusObj = @{
        ok = $true
        port = $port
        dir = $baseDir
        fixedExists = $fixedExists
        fixedUpdatedAt = $fixedUpdated
        labFilesCount = $labFiles
      } | ConvertTo-Json -Compress
      $outBytes = [System.Text.Encoding]::UTF8.GetBytes($statusObj)
    }
    elseif ($path -eq '/save-full' -and $bodyBytes.Length -gt 2) {
      $fixedPath = Join-Path $baseDir 'Nagah_MS_Fixed_Backup.json'
      Write-AtomicBytes $fixedPath $bodyBytes
      $dayStamp = (Get-Date).ToString('yyyy-MM-dd')
      $dailyPath = Join-Path $dailyDir ("Nagah_Backup_$dayStamp.json")
      Write-AtomicBytes $dailyPath $bodyBytes
      $respObj = @{ ok = $true; file = $fixedPath; dir = $baseDir; savedAt = (Get-Date).ToUniversalTime().ToString('o') } | ConvertTo-Json -Compress
      $outBytes = [System.Text.Encoding]::UTF8.GetBytes($respObj)
    }
    elseif ($path -eq '/save-session' -and $bodyBytes.Length -gt 2) {
      $sessPath = Join-Path $baseDir 'Nagah_Local_Data.json'
      Write-AtomicBytes $sessPath $bodyBytes
      $respObj = @{ ok = $true; file = $sessPath; savedAt = (Get-Date).ToUniversalTime().ToString('o') } | ConvertTo-Json -Compress
      $outBytes = [System.Text.Encoding]::UTF8.GetBytes($respObj)
    }
    elseif ($path -eq '/save-lab' -and $bodyBytes.Length -gt 2) {
      $labAllPath = Join-Path $labDir 'Nagah_Lab_Exam_Backup.json'
      Write-AtomicBytes $labAllPath $bodyBytes
      $examPart = Sanitize-Part $req.QueryString['examId'] 'exam'
      $codePart = Sanitize-Part $req.QueryString['code'] 'student'
      $studentFile = Join-Path $labDir ("Student_" + $codePart + "_" + $examPart + ".json")
      Write-AtomicBytes $studentFile $bodyBytes
      $respObj = @{ ok = $true; file = $labAllPath; studentFile = $studentFile; savedAt = (Get-Date).ToUniversalTime().ToString('o') } | ConvertTo-Json -Compress
      $outBytes = [System.Text.Encoding]::UTF8.GetBytes($respObj)
    }
    elseif ($path -eq '/read-full') {
      $fixedPath = Join-Path $baseDir 'Nagah_MS_Fixed_Backup.json'
      if (Test-Path $fixedPath) {
        $outBytes = [System.IO.File]::ReadAllBytes($fixedPath)
      } else {
        $res.StatusCode = 404
        $outBytes = [System.Text.Encoding]::UTF8.GetBytes('{"ok":false,"error":"not_found"}')
      }
    }
    else {
      $res.StatusCode = 404
      $outBytes = [System.Text.Encoding]::UTF8.GetBytes('{"ok":false,"error":"unknown_route"}')
    }

    $res.ContentType = 'application/json; charset=utf-8'
    $res.ContentLength64 = $outBytes.Length
    $res.OutputStream.Write($outBytes, 0, $outBytes.Length)
    $res.OutputStream.Close()
    $res.Close()
  } catch {
    try { if ($ctx -and $ctx.Response) { $ctx.Response.Abort() } } catch {}
  }
}
`;

export function buildWindowsDiskBridgeInstallerBat(): string {
  const b64 = typeof btoa === 'function' ? btoa(NAGAH_DISK_BRIDGE_PS1) : '';
  const chunks: string[] = [];
  for (let i = 0; i < b64.length; i += 100) {
    chunks.push(`echo ${b64.slice(i, i + 100)}>>"%B64_FILE%"`);
  }

  const lines = [
    '@echo off',
    'title Nagah Hard-Drive Auto-Save Setup',
    'color 0A',
    'echo ==========================================================',
    'echo   Nagah MS - Permanent Windows Hard-Drive Auto-Save Setup',
    'echo ==========================================================',
    'echo.',
    'set "INSTALL_DIR=%LOCALAPPDATA%\\NagahDiskBridge"',
    'set "PS_FILE=%INSTALL_DIR%\\NagahDiskBridge.ps1"',
    'set "VBS_FILE=%INSTALL_DIR%\\StartNagahDiskBridge.vbs"',
    'set "B64_FILE=%TEMP%\\nagah_disk_bridge.b64"',
    'if not exist "%INSTALL_DIR%" mkdir "%INSTALL_DIR%"',
    'if exist "%B64_FILE%" del /f /q "%B64_FILE%"',
    ...chunks,
    'echo [1/4] Stopping any previous Nagah disk bridge...',
    'powershell -NoProfile -ExecutionPolicy Bypass -Command "Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -like \'*NagahDiskBridge.ps1*\' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }"',
    'echo [2/4] Installing silent Windows hard-drive service...',
    'powershell -NoProfile -ExecutionPolicy Bypass -Command "$b64 = (Get-Content -Raw -Path $env:B64_FILE) -replace \'\\s+\',\'\'; $bytes = [Convert]::FromBase64String($b64); [System.IO.File]::WriteAllBytes($env:PS_FILE, $bytes)"',
    'del /f /q "%B64_FILE%" >nul 2>&1',
    '(',
    '  echo Set sh = CreateObject^("WScript.Shell"^)',
    '  echo ps = sh.ExpandEnvironmentStrings^("%%LOCALAPPDATA%%\\NagahDiskBridge\\NagahDiskBridge.ps1"^)',
    '  echo sh.Run "powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File """ ^& ps ^& """", 0, False',
    ') > "%VBS_FILE%"',
    'echo [3/4] Registering automatic startup with Windows...',
    'powershell -NoProfile -ExecutionPolicy Bypass -Command "Set-ItemProperty -Path \'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run\' -Name \'NagahDiskBridge\' -Value (\'wscript.exe \\"\' + $env:VBS_FILE + \'\\"\')"',
    'echo [4/4] Starting hard-drive service and testing C:\\Nagah_Local_Storage...',
    'start "" wscript.exe "%VBS_FILE%"',
    'timeout /t 2 /nobreak >nul',
    'powershell -NoProfile -ExecutionPolicy Bypass -Command "try { $r = Invoke-RestMethod -Uri \'http://127.0.0.1:47890/health\' -TimeoutSec 4; Write-Host (\'[OK] Service is RUNNING! Folder: \' + $r.dir) -ForegroundColor Green; Start-Process explorer.exe $r.dir } catch { Write-Host \'[WARN] Please run again or allow PowerShell.\' -ForegroundColor Yellow }"',
    'echo.',
    'echo Done! You can close this window. Every platform change and lab exam',
    'echo will now save automatically straight to your Windows hard drive.',
    'pause'
  ];

  return lines.join('\r\n');
}

export function downloadWindowsDiskBridgeInstaller(): string {
  const filename = 'Nagah_HardDrive_AutoSave_Setup.bat';
  const content = buildWindowsDiskBridgeInstallerBat();
  if (typeof document !== 'undefined') {
    const blob = new Blob([content], { type: 'application/x-bat;charset=ascii' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }
  return filename;
}
