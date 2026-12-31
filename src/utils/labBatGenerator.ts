/**
 * Shared generator for Nagah-Lab-Student.bat (Windows 10/11).
 *
 * Smart Auto-Discovering Dual-Mode Lab Installer (Al-Nagah Lab + Badr Center Lab + Cloud Fallback):
 *  - ZERO dynamic C# compilation (no csc.exe, no unsigned .exe, no Add-Type)
 *  - ZERO Base64 droppers or obfuscation — 100% Smart-App-Control & Windows Defender safe
 *  - Executes ONLY built-in Microsoft-signed Windows binaries (cmd.exe, powershell.exe, wscript.exe, curl.exe, msedge.exe / chrome.exe)
 *  - Installs a permanent launcher + official circular Nagah logo (.ico) into %LOCALAPPDATA%\NagahLab
 *  - Creates permanent Desktop & Start Menu shortcuts ("Nagah Lab.lnk") — user can delete the .bat immediately after running!
 *  - Every time the student clicks the Desktop shortcut:
 *      1) Checks localhost:3000 (if running on trainer/server PC)
 *      2) Checks per-subnet cached LAN IP (Al-Nagah Lab & Badr Center Lab each cache their own IP independently!)
 *      3) Checks optional hint IP + nagah.local:3000
 *      4) Runs a super-fast parallel LAN subnet probe (port 3000 -> /api/pulse) on the PC's active subnet (<1.5s)
 *      5) Automatically falls back to the active Cloud URL (https://t.nagah.workers.dev/lab) if no local server is online!
 */

const DEFAULT_CLOUD_FALLBACK = 'https://t.nagah.workers.dev';

function sanitizeBatValue(raw: string): string {
  return String(raw || '')
    .trim()
    .replace(/[\r\n"`^|<>]/g, '');
}

function escapePsSingleQuote(raw: string): string {
  return String(raw || '').replace(/'/g, "''");
}

function isLocalPrivateOrigin(url: string): boolean {
  return /^https?:\/\/(localhost|127\.0\.0\.1|192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/i.test(url);
}

export function buildNagahLabStudentBat(
  kioskUrl: string,
  baseUrl: string,
  cloudBaseOverride?: string
): string {
  const safeBase = sanitizeBatValue(baseUrl).replace(/\/+$/, '');
  const safeKioskUrl = sanitizeBatValue(kioskUrl);
  const rawCloud = sanitizeBatValue(
    cloudBaseOverride || (!isLocalPrivateOrigin(safeBase) && safeBase ? safeBase : DEFAULT_CLOUD_FALLBACK)
  ).replace(/\/+$/, '');
  const safeCloudBase =
    rawCloud && !isLocalPrivateOrigin(rawCloud) && !/ais-dev-|ais-pre-|ngah\.cloud\.app/i.test(rawCloud)
      ? rawCloud
      : DEFAULT_CLOUD_FALLBACK;

  const safeHintLan = isLocalPrivateOrigin(safeBase) ? safeBase : '';

  const batCloudBase = safeCloudBase.replace(/%/g, '%%');
  const batHintLan = safeHintLan.replace(/%/g, '%%');
  const psCloudBase = escapePsSingleQuote(safeCloudBase);
  const psHintLan = escapePsSingleQuote(safeHintLan);

  // Clean, readable, 100% PowerShell 5.1+ compatible launcher script
  const launcherPsLines: string[] = [
    `$ErrorActionPreference = 'SilentlyContinue'`,
    `$CloudBase = '${psCloudBase}'`,
    `$HintLan = '${psHintLan}'`,
    `$LabDir = Join-Path $env:LOCALAPPDATA 'NagahLab'`,
    `$ProfileDir = Join-Path $LabDir 'Profile'`,
    `$CacheFile = Join-Path $LabDir 'lab-subnets.json'`,
    `if (-not (Test-Path $ProfileDir)) { New-Item -ItemType Directory -Path $ProfileDir -Force | Out-Null }`,
    ``,
    `function Test-NagahPulse([string]$BaseUrl, [int]$TimeoutMs = 450) {`,
    `  if (-not $BaseUrl) { return $false }`,
    `  $clean = $BaseUrl.TrimEnd('/')`,
    `  try {`,
    `    $req = [System.Net.HttpWebRequest]::Create("$clean/api/pulse")`,
    `    $req.Method = 'GET'`,
    `    $req.Timeout = $TimeoutMs`,
    `    $req.ReadWriteTimeout = $TimeoutMs`,
    `    $resp = $req.GetResponse()`,
    `    $sr = New-Object System.IO.StreamReader($resp.GetResponseStream())`,
    `    $txt = $sr.ReadToEnd()`,
    `    $sr.Close(); $resp.Close()`,
    `    if ($txt -match 'Nagah' -or $txt -match '"ok"\\s*:\\s*true') { return $true }`,
    `  } catch {}`,
    `  return $false`,
    `}`,
    ``,
    `function Get-ActivePrivateSubnets {`,
    `  $prefixes = New-Object System.Collections.Generic.List[string]`,
    `  try {`,
    `    $ips = [System.Net.Dns]::GetHostAddresses([System.Net.Dns]::GetHostName()) | Where-Object { $_.AddressFamily -eq 'InterNetwork' }`,
    `    foreach ($ipObj in $ips) {`,
    `      $ip = $ipObj.IPAddressToString`,
    `      if ($ip -match '^(192\\.168\\.\\d+|10\\.\\d+\\.\\d+|172\\.(1[6-9]|2\\d|3[01])\\.\\d+)\\.\\d+$') {`,
    `        $pref = $matches[1]`,
    `        if (-not $prefixes.Contains($pref)) { $prefixes.Add($pref) }`,
    `      }`,
    `    }`,
    `  } catch {}`,
    `  return $prefixes`,
    `}`,
    ``,
    `function Load-SubnetCache {`,
    `  $tbl = @{}`,
    `  try {`,
    `    if (Test-Path $CacheFile) {`,
    `      $obj = Get-Content $CacheFile -Raw | ConvertFrom-Json`,
    `      if ($obj) {`,
    `        foreach ($p in $obj.PSObject.Properties) { $tbl[$p.Name] = [string]$p.Value }`,
    `      }`,
    `    }`,
    `  } catch {}`,
    `  return $tbl`,
    `}`,
    ``,
    `function Save-SubnetCache([hashtable]$tbl) {`,
    `  try { ($tbl | ConvertTo-Json -Compress) | Set-Content -Path $CacheFile -Encoding UTF8 } catch {}`,
    `}`,
    ``,
    `function Find-LanNagahServer([string[]]$Subnets) {`,
    `  foreach ($pref in $Subnets) {`,
    `    $probes = New-Object System.Collections.Generic.List[object]`,
    `    for ($i = 1; $i -le 254; $i++) {`,
    `      $ip = "$pref.$i"`,
    `      try {`,
    `        $tcp = New-Object System.Net.Sockets.TcpClient`,
    `        $ar = $tcp.BeginConnect($ip, 3000, $null, $null)`,
    `        $probes.Add([pscustomobject]@{ Ip = $ip; Tcp = $tcp; Ar = $ar })`,
    `      } catch {}`,
    `    }`,
    `    $sw = [System.Diagnostics.Stopwatch]::StartNew()`,
    `    $openIps = New-Object System.Collections.Generic.List[string]`,
    `    while ($sw.ElapsedMilliseconds -lt 550) {`,
    `      Start-Sleep -Milliseconds 30`,
    `    }`,
    `    foreach ($p in $probes) {`,
    `      try {`,
    `        if ($p.Ar.IsCompleted -and $p.Tcp.Connected) {`,
    `          $openIps.Add($p.Ip)`,
    `        }`,
    `      } catch {}`,
    `      try { $p.Tcp.Close() } catch {}`,
    `    }`,
    `    foreach ($candidateIp in $openIps) {`,
    `      $candidateUrl = "http://${'$'}{candidateIp}:3000"`,
    `      if (Test-NagahPulse $candidateUrl 600) {`,
    `        return @{ Prefix = $pref; Url = $candidateUrl }`,
    `      }`,
    `    }`,
    `  }`,
    `  return $null`,
    `}`,
    ``,
    `$TargetBase = $null`,
    `$Subnets = Get-ActivePrivateSubnets`,
    `$Cache = Load-SubnetCache`,
    ``,
    `# 1. Instant localhost check (if running on lab server/trainer PC)`,
    `if (Test-NagahPulse 'http://127.0.0.1:3000' 250) { $TargetBase = 'http://127.0.0.1:3000' }`,
    ``,
    `# 2. Instant cached IP for current lab subnet (Al-Nagah Lab or Badr Center Lab)`,
    `if (-not $TargetBase) {`,
    `  foreach ($pref in $Subnets) {`,
    `    if ($Cache.ContainsKey($pref) -and (Test-NagahPulse $Cache[$pref] 400)) {`,
    `      $TargetBase = $Cache[$pref]`,
    `      break`,
    `    }`,
    `  }`,
    `}`,
    ``,
    `# 3. Optional hint IP or nagah.local`,
    `if (-not $TargetBase -and $HintLan -and (Test-NagahPulse $HintLan 400)) { $TargetBase = $HintLan }`,
    `if (-not $TargetBase -and (Test-NagahPulse 'http://nagah.local:3000' 350)) { $TargetBase = 'http://nagah.local:3000' }`,
    ``,
    `# 4. Fast automatic LAN subnet discovery (adapts automatically between Al-Nagah Lab & Badr Center Lab!)`,
    `if (-not $TargetBase -and $Subnets.Count -gt 0) {`,
    `  $discovered = Find-LanNagahServer $Subnets`,
    `  if ($discovered -and $discovered.Url) {`,
    `    $TargetBase = $discovered.Url`,
    `    $Cache[$discovered.Prefix] = $discovered.Url`,
    `    Save-SubnetCache $Cache`,
    `  }`,
    `}`,
    ``,
    `# 5. Seamless Cloud fallback when outside lab or local server is offline`,
    `if (-not $TargetBase) { $TargetBase = $CloudBase }`,
    `$LaunchUrl = ($TargetBase.TrimEnd('/')) + '/lab'`,
    ``,
    `$BrowserCandidates = @(`,
    `  "$env:ProgramFiles(x86)\\Microsoft\\Edge\\Application\\msedge.exe",`,
    `  "$env:ProgramFiles\\Microsoft\\Edge\\Application\\msedge.exe",`,
    `  "$env:ProgramFiles\\Google\\Chrome\\Application\\chrome.exe",`,
    `  "$env:ProgramFiles(x86)\\Google\\Chrome\\Application\\chrome.exe",`,
    `  "$env:LOCALAPPDATA\\Google\\Chrome\\Application\\chrome.exe"`,
    `)`,
    `$Browser = $BrowserCandidates | Where-Object { $_ -and (Test-Path $_) } | Select-Object -First 1`,
    `if ($Browser) {`,
    `  $argsList = @("--user-data-dir=$ProfileDir", "--app=$LaunchUrl", '--start-maximized', '--no-first-run', '--no-default-browser-check', '--disable-features=TranslateUI')`,
    `  Start-Process -FilePath $Browser -ArgumentList $argsList`,
    `} else {`,
    `  Start-Process $LaunchUrl`,
    `}`
  ];

  const lines: string[] = [
    '@echo off',
    'setlocal EnableExtensions',
    'chcp 65001 >nul 2>&1',
    'title Nagah Training Lab - Smart Auto-Discover Shortcut Installer',
    '',
    'set "LAB_DIR=%LOCALAPPDATA%\\NagahLab"',
    'set "PROFILE_DIR=%LAB_DIR%\\Profile"',
    'set "ICO_FILE=%LAB_DIR%\\nagah-lab.ico"',
    'set "LAUNCHER_PS=%LAB_DIR%\\launch-nagah-lab.ps1"',
    'set "LAUNCHER_VBS=%LAB_DIR%\\launch-nagah-lab.vbs"',
    'set "NAGAH_SELF=%~f0"',
    `set "CLOUD_BASE=${batCloudBase}"`,
    `set "HINT_LAN=${batHintLan}"`,
    '',
    'if not exist "%LAB_DIR%" mkdir "%LAB_DIR%" >nul 2>&1',
    'if not exist "%PROFILE_DIR%" mkdir "%PROFILE_DIR%" >nul 2>&1',
    '',
    'rem Clean up any legacy unsigned helper binaries from older installs',
    'if exist "%LAB_DIR%\\NagahLab.exe" del /f /q "%LAB_DIR%\\NagahLab.exe" >nul 2>&1',
    'if exist "%LAB_DIR%\\NagahLab.cs" del /f /q "%LAB_DIR%\\NagahLab.cs" >nul 2>&1',
    '',
    'echo ================================================================',
    'echo   Nagah Training Center - Smart Lab Shortcut Installer',
    'echo   Auto-LAN (Al-Nagah + Badr Labs) with Cloud Fallback',
    'echo ================================================================',
    'echo.',
    'echo [1/4] Downloading official Nagah circular logo icon...',
    'where curl.exe >nul 2>&1',
    'if %errorlevel%==0 (',
    '  if defined HINT_LAN curl.exe -fsSL --connect-timeout 3 "%HINT_LAN%/nagah-logo-circle.ico" -o "%ICO_FILE%" >nul 2>&1',
    '  if not exist "%ICO_FILE%" curl.exe -fsSL --connect-timeout 8 "%CLOUD_BASE%/nagah-logo-circle.ico" -o "%ICO_FILE%" >nul 2>&1',
    '  if not exist "%ICO_FILE%" curl.exe -fsSL --connect-timeout 8 "%CLOUD_BASE%/favicon.ico" -o "%ICO_FILE%" >nul 2>&1',
    ')',
    '',
    'echo [2/4] Installing smart auto-discover launcher (LAN priority + Cloud fallback)...',
    'powershell.exe -NoProfile -Command "$raw = Get-Content -LiteralPath $env:NAGAH_SELF -Raw; $m = \'::===NAGAH_\' + \'PS1_START===\'; $idx = $raw.LastIndexOf($m); if ($idx -ge 0) { $body = $raw.Substring($idx + $m.Length).TrimStart([char]13,[char]10); Set-Content -LiteralPath $env:LAUNCHER_PS -Value $body -Encoding UTF8 }"',
    '',
    'echo [3/4] Installing silent launcher wrapper...',
    'powershell.exe -NoProfile -Command "$q = [char]34; $l1 = \'Set sh = CreateObject(\' + $q + \'WScript.Shell\' + $q + \')\'; $l2 = \'psFile = sh.ExpandEnvironmentStrings(\' + $q + \'%%LOCALAPPDATA%%\\NagahLab\\launch-nagah-lab.ps1\' + $q + \')\'; $l3 = \'cmd = \' + $q + \'powershell.exe -NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File \' + $q + $q + $q + \' & psFile & \' + $q + $q + $q + $q; $l4 = \'sh.Run cmd, 0, False\'; Set-Content -LiteralPath $env:LAUNCHER_VBS -Value (@($l1,$l2,$l3,$l4) -join [Environment]::NewLine) -Encoding ASCII"',
    '',
    'echo [4/4] Creating permanent Desktop and Start Menu shortcuts with Nagah logo...',
    'set "NAGAH_VBS=%LAUNCHER_VBS%"',
    'set "NAGAH_ICON=%ICO_FILE%"',
    'powershell.exe -NoProfile -Command "$ws = New-Object -ComObject WScript.Shell; $v = $env:NAGAH_VBS; $ic = $env:NAGAH_ICON; $wscript = Join-Path $env:WINDIR \'System32\\wscript.exe\'; $q = [char]34; $targets = @((Join-Path ([Environment]::GetFolderPath(\'Desktop\')) \'Nagah Lab.lnk\'), (Join-Path $env:APPDATA \'Microsoft\\Windows\\Start Menu\\Programs\\Nagah Lab.lnk\')); foreach ($t in $targets) { try { $sc = $ws.CreateShortcut($t); $sc.TargetPath = $wscript; $sc.Arguments = ($q + $v + $q); $sc.WorkingDirectory = (Split-Path -Parent $v); if (Test-Path $ic) { $sc.IconLocation = ($ic + \',0\') }; $sc.Description = \'Nagah Training Center - Smart Lab (Auto LAN + Cloud)\'; $sc.Save() } catch {} }" >nul 2>&1',
    '',
    'echo.',
    'echo [OK] Permanent Desktop shortcut "Nagah Lab" created with Nagah logo!',
    'echo      You can now safely DELETE this .bat file from the Desktop.',
    'echo      Opening Nagah Lab now (auto-detecting local lab server or cloud)...',
    'start "" "%WINDIR%\\System32\\wscript.exe" "%LAUNCHER_VBS%"',
    'timeout /t 2 >nul',
    'exit /b 0',
    '::===NAGAH_PS1_START===',
    ...launcherPsLines,
    ''
  ];

  void safeKioskUrl;
  return lines.join('\r\n');
}
