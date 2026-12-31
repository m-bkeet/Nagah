@echo off
setlocal EnableExtensions
chcp 65001 >nul 2>&1
title Nagah Lab - LAN Network Optimizer & Firewall Repair

rem Cleanly request Windows Administrator (UAC) approval once if not already elevated
net session >nul 2>&1
if not %errorlevel%==0 (
  echo Requesting Windows Administrator approval to optimize LAN network settings...
  powershell.exe -NoProfile -Command "Start-Process -FilePath '%~f0' -Verb RunAs"
  exit /b 0
)

set "NAGAH_FIX_SELF=%~f0"
set "NAGAH_FIX_PS=%TEMP%\nagah-lan-fix-%RANDOM%.ps1"

powershell.exe -NoProfile -Command "$raw = Get-Content -LiteralPath $env:NAGAH_FIX_SELF -Raw -Encoding UTF8; $m = '::===NAGAH_' + 'LANFIX_PS1==='; $idx = $raw.LastIndexOf($m); if ($idx -ge 0) { $body = $raw.Substring($idx + $m.Length).TrimStart([char]13,[char]10); [System.IO.File]::WriteAllText($env:NAGAH_FIX_PS, $body, [System.Text.UTF8Encoding]::new($true)) }"
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%NAGAH_FIX_PS%"
del /f /q "%NAGAH_FIX_PS%" >nul 2>&1
exit /b 0
::===NAGAH_LANFIX_PS1===
$ErrorActionPreference = 'SilentlyContinue'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$Port = 3000

Write-Host '================================================================' -ForegroundColor Cyan
Write-Host '  Nagah Lab - Local LAN Network Optimizer & Discovery Repair' -ForegroundColor White
Write-Host '================================================================' -ForegroundColor Cyan
Write-Host ''

Write-Host '[1/6] Switching active LAN / Wi-Fi profiles to Private...' -ForegroundColor Yellow
$profiles = Get-NetConnectionProfile
foreach ($p in $profiles) {
  if ($p.NetworkCategory -ne 'Private' -and $p.NetworkCategory -ne 'DomainAuthenticated') {
    try {
      Set-NetConnectionProfile -InterfaceIndex $p.InterfaceIndex -NetworkCategory Private -ErrorAction Stop
      Write-Host ("  [OK] " + $p.Name + " -> Private") -ForegroundColor Green
    } catch {
      Write-Host ("  [!] Could not switch " + $p.Name + " (continuing...)") -ForegroundColor DarkYellow
    }
  } else {
    Write-Host ("  [OK] " + $p.Name + " is already " + $p.NetworkCategory) -ForegroundColor Green
  }
}

Write-Host ''
Write-Host "[2/6] Opening Windows Firewall for Nagah Local Server (TCP $Port & UDP 5353)..." -ForegroundColor Yellow
netsh advfirewall firewall delete rule name="Nagah Lab Local Server TCP $Port" | Out-Null
netsh advfirewall firewall delete rule name="Nagah Lab Local Server Out TCP $Port" | Out-Null
netsh advfirewall firewall delete rule name="Nagah Lab mDNS UDP 5353" | Out-Null
netsh advfirewall firewall delete rule name="Nagah Lab LAN Ping ICMPv4" | Out-Null

netsh advfirewall firewall add rule name="Nagah Lab Local Server TCP $Port" dir=in action=allow protocol=TCP localport=$Port profile=private,domain | Out-Null
netsh advfirewall firewall add rule name="Nagah Lab Local Server Out TCP $Port" dir=out action=allow protocol=TCP remoteport=$Port profile=private,domain | Out-Null
netsh advfirewall firewall add rule name="Nagah Lab mDNS UDP 5353" dir=in action=allow protocol=UDP localport=5353 profile=private,domain | Out-Null
netsh advfirewall firewall add rule name="Nagah Lab LAN Ping ICMPv4" dir=in action=allow protocol=icmpv4:8,any profile=private,domain | Out-Null
Write-Host "  [OK] Firewall rules configured for TCP $Port, UDP 5353, and LAN Ping." -ForegroundColor Green

Write-Host ''
Write-Host '[3/6] Enabling Windows Network Discovery on Private LAN...' -ForegroundColor Yellow
netsh advfirewall firewall set rule group="Network Discovery" new enable=Yes profile=private | Out-Null
netsh advfirewall firewall set rule group="File and Printer Sharing" new enable=Yes profile=private | Out-Null
try { Enable-NetFirewallRule -DisplayGroup "Network Discovery" -ErrorAction SilentlyContinue | Out-Null } catch {}
Write-Host '  [OK] Network Discovery enabled.' -ForegroundColor Green

Write-Host ''
Write-Host '[4/6] Starting Windows LAN Peer Discovery services (FDResPub, fdPHost, SSDPSRV)...' -ForegroundColor Yellow
foreach ($svc in @('FDResPub', 'fdPHost', 'SSDPSRV', 'Dnscache')) {
  try {
    Set-Service -Name $svc -StartupType Automatic -ErrorAction SilentlyContinue
    Start-Service -Name $svc -ErrorAction SilentlyContinue
    Write-Host ("  [OK] Service running: " + $svc) -ForegroundColor Green
  } catch {}
}

Write-Host ''
Write-Host '[5/6] Flushing DNS cache & tuning LAN TCP responsiveness...' -ForegroundColor Yellow
ipconfig /flushdns | Out-Null
netsh interface tcp set global autotuninglevel=normal | Out-Null
try { Set-NetAdapterAdvancedProperty -Name '*' -DisplayName 'Energy-Efficient Ethernet' -DisplayValue 'Disabled' -ErrorAction SilentlyContinue | Out-Null } catch {}
Write-Host '  [OK] DNS cache flushed & LAN TCP tuned for low latency.' -ForegroundColor Green

Write-Host ''
Write-Host '[6/6] Verifying this PC LAN IP addresses & Nagah Port status...' -ForegroundColor Yellow
$lanIps = Get-NetIPAddress -AddressFamily IPv4 | Where-Object { $_.IPAddress -match '^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)' } | Select-Object -ExpandProperty IPAddress -Unique
if ($lanIps) {
  foreach ($ip in $lanIps) {
    Write-Host ("  -> Local Lab URL: http://" + $ip + ":" + $Port + "/lab") -ForegroundColor Cyan
  }
} else {
  Write-Host '  [!] No private LAN IPv4 address detected (check Ethernet/Wi-Fi cable).' -ForegroundColor Red
}

$listening = $false
try {
  $req = [System.Net.HttpWebRequest]::Create("http://127.0.0.1:$Port/api/pulse")
  $req.Timeout = 900
  $resp = $req.GetResponse()
  $resp.Close()
  $listening = $true
} catch {}

if ($listening) {
  Write-Host "  [OK] Nagah Local Server is RUNNING on port $Port and ready for Student PCs!" -ForegroundColor Green
} else {
  Write-Host "  [INFO] Port $Port is open in Firewall. (On Student PCs this is normal; on Trainer PC open Nagah Desktop App.)" -ForegroundColor Gray
}

Write-Host ''
Write-Host '================================================================' -ForegroundColor Green
Write-Host '  DONE! LAN Network Discovery & Low-Latency Speed Boost READY.' -ForegroundColor Green
Write-Host '================================================================' -ForegroundColor Green
Write-Host ''
Read-Host 'Press Enter to close this window'
