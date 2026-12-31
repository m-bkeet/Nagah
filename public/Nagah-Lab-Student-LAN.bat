@echo off
setlocal EnableExtensions
chcp 65001 >nul 2>&1
title Nagah Lab - Smart Zero-Downtime Shortcut Installer

set "LAB_DIR=%LOCALAPPDATA%\NagahLab"
set "PROFILE_DIR=%LAB_DIR%\Profile"
set "ICO_FILE=%LAB_DIR%\nagah-lab.ico"
set "LAUNCHER_PS=%LAB_DIR%\launch-nagah-lab.ps1"
set "LAUNCHER_VBS=%LAB_DIR%\launch-nagah-lab.vbs"
set "NAGAH_SELF=%~f0"
set "CLOUD_BASE=https://t.nagah.workers.dev"
set "HINT_LAN="

if not exist "%LAB_DIR%" mkdir "%LAB_DIR%" >nul 2>&1
if not exist "%PROFILE_DIR%" mkdir "%PROFILE_DIR%" >nul 2>&1

rem Clean up any legacy unsigned helper binaries from older installs
if exist "%LAB_DIR%\NagahLab.exe" del /f /q "%LAB_DIR%\NagahLab.exe" >nul 2>&1
if exist "%LAB_DIR%\NagahLab.cs" del /f /q "%LAB_DIR%\NagahLab.cs" >nul 2>&1

echo ================================================================
echo   Nagah Lab - Smart Zero-Downtime Lab Installer
echo   Auto-LAN (Al-Nagah + Badr Labs) + Smart Cloud Failover
echo   Controlled live from Admin Red Lab Control Button
echo ================================================================
echo.
echo [1/4] Downloading official Nagah circular logo icon...
where curl.exe >nul 2>&1
if %errorlevel%==0 (
  if defined HINT_LAN curl.exe -fsSL --connect-timeout 3 "%HINT_LAN%/nagah-logo-circle.ico" -o "%ICO_FILE%" >nul 2>&1
  if not exist "%ICO_FILE%" curl.exe -fsSL --connect-timeout 3 "http://127.0.0.1:3000/nagah-logo-circle.ico" -o "%ICO_FILE%" >nul 2>&1
  if not exist "%ICO_FILE%" curl.exe -fsSL --connect-timeout 8 "%CLOUD_BASE%/nagah-logo-circle.ico" -o "%ICO_FILE%" >nul 2>&1
  if not exist "%ICO_FILE%" curl.exe -fsSL --connect-timeout 8 "%CLOUD_BASE%/favicon.ico" -o "%ICO_FILE%" >nul 2>&1
)

echo [2/4] Installing smart zero-downtime lab launcher...
powershell.exe -NoProfile -Command "$raw = Get-Content -LiteralPath $env:NAGAH_SELF -Raw -Encoding UTF8; $m = '::===NAGAH_' + 'PS1_START==='; $idx = $raw.LastIndexOf($m); if ($idx -ge 0) { $body = $raw.Substring($idx + $m.Length).TrimStart([char]13,[char]10); [System.IO.File]::WriteAllText($env:LAUNCHER_PS, $body, [System.Text.UTF8Encoding]::new($true)) }"

echo [3/4] Installing silent launcher wrapper...
powershell.exe -NoProfile -Command "$q = [char]34; $l1 = 'Set sh = CreateObject(' + $q + 'WScript.Shell' + $q + ')'; $l2 = 'psFile = sh.ExpandEnvironmentStrings(' + $q + '%%LOCALAPPDATA%%\NagahLab\launch-nagah-lab.ps1' + $q + ')'; $l3 = 'cmd = ' + $q + 'powershell.exe -NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File ' + $q + $q + $q + ' & psFile & ' + $q + $q + $q + $q; $l4 = 'sh.Run cmd, 0, False'; Set-Content -LiteralPath $env:LAUNCHER_VBS -Value (@($l1,$l2,$l3,$l4) -join [Environment]::NewLine) -Encoding ASCII"

echo [4/4] Creating permanent Desktop and Start Menu shortcuts with official Nagah logo...
set "NAGAH_VBS=%LAUNCHER_VBS%"
set "NAGAH_ICON=%ICO_FILE%"
powershell.exe -NoProfile -Command "$ws = New-Object -ComObject WScript.Shell; $v = $env:NAGAH_VBS; $ic = $env:NAGAH_ICON; $wscript = Join-Path $env:WINDIR 'System32\wscript.exe'; $q = [char]34; $targets = @((Join-Path ([Environment]::GetFolderPath('Desktop')) 'Nagah Lab.lnk'), (Join-Path $env:APPDATA 'Microsoft\Windows\Start Menu\Programs\Nagah Lab.lnk')); foreach ($t in $targets) { try { $sc = $ws.CreateShortcut($t); $sc.TargetPath = $wscript; $sc.Arguments = ($q + $v + $q); $sc.WorkingDirectory = (Split-Path -Parent $v); if (Test-Path $ic) { $sc.IconLocation = ($ic + ',0') }; $sc.Description = 'Nagah Lab'; $sc.Save() } catch {} }" >nul 2>&1

echo.
echo [OK] Permanent Desktop shortcut "Nagah Lab" created with official Nagah logo!
echo      You can now safely DELETE this .bat file from the Desktop.
echo      Opening Nagah Lab now...
start "" "%WINDIR%\System32\wscript.exe" "%LAUNCHER_VBS%"
timeout /t 2 >nul
exit /b 0
::===NAGAH_PS1_START===
$ErrorActionPreference = 'SilentlyContinue'
$CloudBase = 'https://t.nagah.workers.dev'
$HintLan = ''
$LabDir = Join-Path $env:LOCALAPPDATA 'NagahLab'
$ProfileDir = Join-Path $LabDir 'Profile'
$CacheFile = Join-Path $LabDir 'lab-subnets.json'
$WaitHtmlFile = Join-Path $LabDir 'waiting-lab.html'
if (-not (Test-Path $ProfileDir)) { New-Item -ItemType Directory -Path $ProfileDir -Force | Out-Null }

function Test-NagahPulse([string]$BaseUrl, [int]$TimeoutMs = 450) {
  if (-not $BaseUrl) { return $false }
  $clean = $BaseUrl.TrimEnd('/')
  try {
    $req = [System.Net.HttpWebRequest]::Create("$clean/api/pulse")
    $req.Method = 'GET'
    $req.Timeout = $TimeoutMs
    $req.ReadWriteTimeout = $TimeoutMs
    $resp = $req.GetResponse()
    $sr = New-Object System.IO.StreamReader($resp.GetResponseStream())
    $txt = $sr.ReadToEnd()
    $sr.Close(); $resp.Close()
    if ($txt -match 'Nagah' -or $txt -match '"ok"\s*:\s*true') { return $true }
  } catch {}
  return $false
}

function Get-LabConnectionMode([string]$BaseUrl, [int]$TimeoutMs = 1100) {
  if (-not $BaseUrl) { return $null }
  $clean = $BaseUrl.TrimEnd('/')
  try {
    $req = [System.Net.HttpWebRequest]::Create("$clean/api/system/portal-control")
    $req.Method = 'GET'
    $req.Timeout = $TimeoutMs
    $req.ReadWriteTimeout = $TimeoutMs
    $resp = $req.GetResponse()
    $sr = New-Object System.IO.StreamReader($resp.GetResponseStream())
    $txt = $sr.ReadToEnd()
    $sr.Close(); $resp.Close()
    if ($txt -match '"labConnectionMode"\s*:\s*"(auto|local|cloud)"') { return $matches[1] }
  } catch {}
  return $null
}

function Get-ActivePrivateSubnets {
  $prefixes = New-Object System.Collections.Generic.List[string]
  try {
    $ips = [System.Net.Dns]::GetHostAddresses([System.Net.Dns]::GetHostName()) | Where-Object { $_.AddressFamily -eq 'InterNetwork' }
    foreach ($ipObj in $ips) {
      $ip = $ipObj.IPAddressToString
      if ($ip -match '^(192\.168\.\d+|10\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+)\.\d+$') {
        $pref = $matches[1]
        if (-not $prefixes.Contains($pref)) { $prefixes.Add($pref) }
      }
    }
  } catch {}
  return $prefixes
}

function Load-SubnetCache {
  $tbl = @{}
  try {
    if (Test-Path $CacheFile) {
      $obj = Get-Content -LiteralPath $CacheFile -Raw -Encoding UTF8 | ConvertFrom-Json
      if ($obj) {
        foreach ($p in $obj.PSObject.Properties) { $tbl[$p.Name] = [string]$p.Value }
      }
    }
  } catch {}
  return $tbl
}

function Save-SubnetCache([hashtable]$tbl) {
  try {
    $json = $tbl | ConvertTo-Json -Compress
    [System.IO.File]::WriteAllText($CacheFile, $json, [System.Text.UTF8Encoding]::new($false))
  } catch {}
}

function Find-LanNagahServer([string[]]$Subnets) {
  foreach ($pref in $Subnets) {
    $probes = New-Object System.Collections.Generic.List[object]
    for ($i = 1; $i -le 254; $i++) {
      $ip = "$pref.$i"
      try {
        $tcp = New-Object System.Net.Sockets.TcpClient
        $ar = $tcp.BeginConnect($ip, 3000, $null, $null)
        $probes.Add([pscustomobject]@{ Ip = $ip; Tcp = $tcp; Ar = $ar })
      } catch {}
    }
    $sw = [System.Diagnostics.Stopwatch]::StartNew()
    $openIps = New-Object System.Collections.Generic.List[string]
    while ($sw.ElapsedMilliseconds -lt 650) {
      Start-Sleep -Milliseconds 30
    }
    foreach ($p in $probes) {
      try {
        if ($p.Ar.IsCompleted -and $p.Tcp.Connected) {
          $openIps.Add($p.Ip)
        }
      } catch {}
      try { $p.Tcp.Close() } catch {}
    }
    foreach ($candidateIp in $openIps) {
      $candidateUrl = "http://${candidateIp}:3000"
      if (Test-NagahPulse $candidateUrl 600) {
        return @{ Prefix = $pref; Url = $candidateUrl }
      }
    }
  }
  return $null
}

function Write-WaitingLabPage([string]$SubnetsText, [string]$LastLanUrl, [string]$CloudLabUrl, [string]$ModeLabel) {
  $template = @'
<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Nagah Lab — في انتظار الاتصال</title>
  <style>
    * { box-sizing: border-box; font-family: 'Segoe UI', Tahoma, Arial, sans-serif; }
    body { margin: 0; min-height: 100vh; display: flex; align-items: center; justify-content: center; background: linear-gradient(135deg, #f0fdf4 0%, #f8fafc 50%, #eef2ff 100%); color: #0f172a; padding: 20px; }
    .card { width: 100%; max-width: 560px; background: #ffffff; border: 1px solid #d1fae5; border-radius: 24px; padding: 28px; box-shadow: 0 24px 60px rgba(15, 23, 42, 0.12); text-align: center; }
    .badge { display: inline-flex; align-items: center; gap: 8px; padding: 6px 14px; border-radius: 999px; background: #ecfdf5; color: #065f46; border: 1px solid #a7f3d0; font-size: 13px; font-weight: 800; margin-bottom: 14px; }
    .dot { width: 9px; height: 9px; border-radius: 50%; background: #f59e0b; animation: pulse 1.3s infinite; }
    @keyframes pulse { 0%, 100% { opacity: 1; transform: scale(1); } 50% { opacity: 0.4; transform: scale(0.85); } }
    h1 { margin: 0 0 8px; font-size: 22px; font-weight: 900; color: #0f172a; }
    p.sub { margin: 0 0 18px; font-size: 14px; color: #475569; line-height: 1.7; }
    .info-box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 16px; padding: 14px 16px; text-align: right; margin-bottom: 16px; font-size: 13px; color: #334155; line-height: 1.8; }
    .info-box strong { color: #0f172a; }
    .mono { font-family: Consolas, monospace; direction: ltr; display: inline-block; background: #e2e8f0; color: #0f172a; padding: 1px 7px; border-radius: 6px; font-weight: 700; font-size: 12px; }
    .manual-row { display: flex; gap: 8px; margin-bottom: 14px; }
    .manual-row input { flex: 1; padding: 10px 12px; border: 1px solid #cbd5e1; border-radius: 12px; font-size: 14px; font-family: Consolas, monospace; direction: ltr; text-align: left; }
    .btn { border: none; border-radius: 12px; padding: 11px 16px; font-size: 13px; font-weight: 800; cursor: pointer; text-decoration: none; display: inline-flex; align-items: center; justify-content: center; gap: 6px; transition: opacity 0.15s; }
    .btn:hover { opacity: 0.92; }
    .btn-primary { background: #059669; color: #ffffff; }
    .btn-secondary { background: #e2e8f0; color: #1e293b; width: 100%; margin-bottom: 10px; }
    .btn-cloud { background: #0284c7; color: #ffffff; width: 100%; font-size: 13px; padding: 10px 14px; }
    .status { font-size: 12px; font-weight: 700; color: #047857; margin-bottom: 14px; min-height: 18px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="badge"><span class="dot"></span><span>__MODE_LABEL__</span></div>
    <h1>في انتظار اتصال المعمل</h1>
    <p class="sub">لم يتم العثور على سيرفر محلي يعمل الآن على الشبكة، وتعذر الوصول التلقائي للسحابة (أو تم ضبط المعمل على الوضع المحلي فقط).</p>
    <div class="info-box">
      <div><strong>1)</strong> لتشغيل المعمل محلياً: شغّل <strong>تطبيق النجاح</strong> على جهاز المدرب أو أي جهاز سيرفر ثابت بالمعمل.</div>
      <div><strong>2)</strong> لو الأجهزة لا ترى بعضها على الشبكة المحلية، شغّل أداة <strong>Nagah-LAN-Network-Fix.bat</strong> مرة واحدة على جهاز المدرب والطلاب.</div>
      <div><strong>3)</strong> ستفتح هذه الشاشة المعمل تلقائياً فور توفر السيرفر المحلي أو الإنترنت.</div>
      <div style="margin-top:8px;">الشبكة المحلية التي تم فحصها: <span class="mono">__SUBNETS__</span></div>
      <div id="lastLanRow" style="display:none;margin-top:4px;">آخر عنوان محلي محفوظ: <span class="mono" id="lastLanText">__LAST_LAN__</span></div>
    </div>
    <div class="status" id="autoStatus">جارٍ فحص عودة السيرفر المحلي تلقائياً كل 3 ثوانٍ...</div>
    <div class="manual-row">
      <input id="manualIp" type="text" placeholder="192.168.1.50" />
      <button class="btn btn-primary" type="button" onclick="connectManual()">اتصال محلي</button>
    </div>
    <button class="btn btn-secondary" type="button" onclick="probeNow(true)">إعادة محاولة الاتصال المحلي الآن</button>
    <a class="btn btn-cloud" href="__CLOUD_URL__">فتح المعمل عبر السحابة الآن</a>
  </div>
  <script>
    var lastLan = '__LAST_LAN__';
    if (lastLan && lastLan.indexOf('http') === 0) {
      document.getElementById('lastLanRow').style.display = 'block';
    }
    var candidates = ['http://127.0.0.1:3000'];
    if (lastLan && lastLan.indexOf('http') === 0 && candidates.indexOf(lastLan) === -1) {
      candidates.push(lastLan);
    }
    var found = false;
    function testBase(base) {
      return new Promise(function(resolve) {
        var done = false;
        var img = new Image();
        var timer = setTimeout(function() { if (!done) { done = true; resolve(false); } }, 1500);
        img.onload = function() { if (!done) { done = true; clearTimeout(timer); resolve(true); } };
        img.onerror = function() { if (!done) { done = true; clearTimeout(timer); resolve(false); } };
        img.src = base.replace(/\/+$/, '') + '/icon-192.png?ping=' + Date.now();
      });
    }
    async function probeNow(manual) {
      if (found) return;
      var st = document.getElementById('autoStatus');
      if (manual) st.textContent = 'جارٍ التحقق من السيرفر المحلي...';
      for (var i = 0; i < candidates.length; i++) {
        var ok = await testBase(candidates[i]);
        if (ok) {
          found = true;
          st.textContent = 'تم العثور على السيرفر المحلي! جارٍ فتح المعمل...';
          window.location.href = candidates[i].replace(/\/+$/, '') + '/lab?pwa_app=lab';
          return;
        }
      }
      if (manual) {
        st.textContent = 'السيرفر المحلي غير مشغّل بعد — اضغط زر السحابة أو أيقونة Nagah Lab لإعادة البحث.';
      }
    }
    function connectManual() {
      var raw = (document.getElementById('manualIp').value || '').trim();
      if (!raw) return;
      var base = raw.indexOf('http') === 0 ? raw : ('http://' + raw + (raw.indexOf(':') === -1 ? ':3000' : ''));
      window.location.href = base.replace(/\/+$/, '') + '/lab?pwa_app=lab';
    }
    setInterval(function() { probeNow(false); }, 3000);
    probeNow(false);
  </script>
</body>
</html>
'@
  $html = $template.Replace('__SUBNETS__', $SubnetsText).Replace('__LAST_LAN__', $LastLanUrl).Replace('__CLOUD_URL__', $CloudLabUrl).Replace('__MODE_LABEL__', $ModeLabel)
  [System.IO.File]::WriteAllText($WaitHtmlFile, $html, [System.Text.UTF8Encoding]::new($true))
}

$TargetBase = $null
$Subnets = Get-ActivePrivateSubnets
$Cache = Load-SubnetCache
$LastKnownLan = ''
foreach ($pref in $Subnets) {
  if ($Cache.ContainsKey($pref) -and $Cache[$pref]) {
    $LastKnownLan = $Cache[$pref]
    break
  }
}
if (-not $LastKnownLan -and $HintLan) { $LastKnownLan = $HintLan }

# 1. Instant local server check (localhost, cached subnet IP, hint IP, or nagah.local)
$LocalBase = $null
if (Test-NagahPulse 'http://127.0.0.1:3000' 250) { $LocalBase = 'http://127.0.0.1:3000' }
if (-not $LocalBase) {
  foreach ($pref in $Subnets) {
    if ($Cache.ContainsKey($pref) -and (Test-NagahPulse $Cache[$pref] 400)) {
      $LocalBase = $Cache[$pref]
      break
    }
  }
}
if (-not $LocalBase -and $HintLan -and (Test-NagahPulse $HintLan 400)) { $LocalBase = $HintLan }
if (-not $LocalBase -and (Test-NagahPulse 'http://nagah.local:3000' 350)) { $LocalBase = 'http://nagah.local:3000' }

# 2. Read Admin's live Lab Connection Mode ('auto' | 'local' | 'cloud') from Red Lab Control Button
$LabMode = $null
if ($LocalBase) { $LabMode = Get-LabConnectionMode $LocalBase 600 }
if (-not $LabMode) { $LabMode = Get-LabConnectionMode $CloudBase 1200 }
if (-not $LabMode) { $LabMode = 'auto' }

# 3. Route according to Admin's mode with Zero-Downtime Failover
if ($LabMode -eq 'cloud') {
  $TargetBase = $CloudBase
} else {
  if ($LocalBase) {
    $TargetBase = $LocalBase
  } elseif ($Subnets.Count -gt 0) {
    # Fast parallel LAN subnet scan (auto-discovers Trainer PC OR Fixed Lab Host PC in Al-Nagah or Badr Center!)
    $discovered = Find-LanNagahServer $Subnets
    if ($discovered -and $discovered.Url) {
      $TargetBase = $discovered.Url
      $Cache[$discovered.Prefix] = $discovered.Url
      Save-SubnetCache $Cache
    }
  }
  # In 'auto' mode: if Trainer PC is OFF / battery died / closed, seamlessly fail over to Cloud so students NEVER stop!
  if (-not $TargetBase -and $LabMode -eq 'auto' -and (Test-NagahPulse $CloudBase 1800)) {
    $TargetBase = $CloudBase
  }
}

if ($TargetBase) {
  $LaunchUrl = ($TargetBase.TrimEnd('/')) + '/lab?pwa_app=lab'
} else {
  $SubnetsLabel = if ($Subnets.Count -gt 0) { ($Subnets | ForEach-Object { "$_.x" }) -join ' , ' } else { 'غير متصل بشبكة محلية' }
  $CloudLabUrl = ($CloudBase.TrimEnd('/')) + '/lab?pwa_app=lab'
  $ModeLabel = if ($LabMode -eq 'local') { 'وضع المعمل المحلي فقط (LAN)' } else { 'في انتظار السيرفر المحلي أو الإنترنت' }
  Write-WaitingLabPage $SubnetsLabel $LastKnownLan $CloudLabUrl $ModeLabel
  $LaunchUrl = ([System.Uri]$WaitHtmlFile).AbsoluteUri
}

$BrowserCandidates = @(
  "$env:ProgramFiles(x86)\Microsoft\Edge\Application\msedge.exe",
  "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe",
  "$env:ProgramFiles\Google\Chrome\Application\chrome.exe",
  "$env:ProgramFiles(x86)\Google\Chrome\Application\chrome.exe",
  "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe"
)
$Browser = $BrowserCandidates | Where-Object { $_ -and (Test-Path $_) } | Select-Object -First 1
if ($Browser) {
  $argsList = @("--user-data-dir=$ProfileDir", "--app=$LaunchUrl", '--start-maximized', '--no-first-run', '--no-default-browser-check', '--disable-features=TranslateUI')
  Start-Process -FilePath $Browser -ArgumentList $argsList
} else {
  Start-Process $LaunchUrl
}
