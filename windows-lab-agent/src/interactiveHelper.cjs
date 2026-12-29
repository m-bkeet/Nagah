const { execFile, spawn } = require('child_process');
const path = require('path');
const fs = require('fs');
const { ensureDataDir, appendDiagnosticLog } = require('./connectionManager.cjs');

// =========================================================================
// Persistent PowerShell Win32 Input Worker (<3ms latency vs ~800ms per spawn!)
// Compiles NagahWin32Input ONCE inside the interactive user desktop session.
// =========================================================================
const PERSISTENT_INPUT_SCRIPT = `
Add-Type -AssemblyName System.Windows.Forms
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public class NagahWin32Input {
  [DllImport("user32.dll")] public static extern bool SetCursorPos(int X, int Y);
  [DllImport("user32.dll")] public static extern void mouse_event(uint dwFlags, uint dx, uint dy, int dwData, uint dwExtraInfo);
  [DllImport("user32.dll")] public static extern int GetSystemMetrics(int nIndex);
}
"@
[Console]::InputEncoding = [System.Text.Encoding]::UTF8
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
while ($true) {
  $line = [Console]::ReadLine()
  if ($null -eq $line) { break }
  if (-not $line.Trim()) { continue }
  try {
    $cmd = $line | ConvertFrom-Json
    $op = [string]$cmd.op
    $w = [NagahWin32Input]::GetSystemMetrics(0)
    $h = [NagahWin32Input]::GetSystemMetrics(1)
    if ($op -eq "move") {
      $px = [int]($w * [double]$cmd.x)
      $py = [int]($h * [double]$cmd.y)
      [NagahWin32Input]::SetCursorPos($px, $py) | Out-Null
    } elseif ($op -eq "click") {
      $px = [int]($w * [double]$cmd.x)
      $py = [int]($h * [double]$cmd.y)
      [NagahWin32Input]::SetCursorPos($px, $py) | Out-Null
      $btn = [string]$cmd.btn
      $down = if ($btn -eq "right") { 0x0008 } elseif ($btn -eq "middle") { 0x0020 } else { 0x0002 }
      $up   = if ($btn -eq "right") { 0x0010 } elseif ($btn -eq "middle") { 0x0040 } else { 0x0004 }
      $n = if ($cmd.dbl) { 2 } else { 1 }
      for ($i = 0; $i -lt $n; $i++) {
        [NagahWin32Input]::mouse_event($down, 0, 0, 0, 0)
        Start-Sleep -Milliseconds 15
        [NagahWin32Input]::mouse_event($up, 0, 0, 0, 0)
        if ($n -gt 1 -and $i -eq 0) { Start-Sleep -Milliseconds 35 }
      }
    } elseif ($op -eq "wheel") {
      $px = [int]($w * [double]$cmd.x)
      $py = [int]($h * [double]$cmd.y)
      [NagahWin32Input]::SetCursorPos($px, $py) | Out-Null
      $delta = [int]$cmd.delta
      [NagahWin32Input]::mouse_event(0x0800, 0, 0, $delta, 0)
    } elseif ($op -eq "keys") {
      $k = [string]$cmd.keys
      if ($k.Length -gt 0) {
        [System.Windows.Forms.SendKeys]::SendWait($k)
      }
    }
    [Console]::Out.WriteLine("OK")
    [Console]::Out.Flush()
  } catch {
    [Console]::Out.WriteLine("ERR:" + $_.Exception.Message)
    [Console]::Out.Flush()
  }
}
`;

let inputWorker = null;
let inputWorkerReady = false;

function ensureInputWorker() {
  if (process.platform !== 'win32') return null;
  if (inputWorker && !inputWorker.killed && inputWorker.stdin && !inputWorker.stdin.destroyed) {
    return inputWorker;
  }
  try {
    inputWorker = spawn(
      'powershell.exe',
      ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-STA', '-Command', PERSISTENT_INPUT_SCRIPT],
      { stdio: ['pipe', 'ignore', 'ignore'], windowsHide: true }
    );
    inputWorkerReady = true;
    inputWorker.on('exit', () => {
      inputWorker = null;
      inputWorkerReady = false;
    });
    inputWorker.on('error', () => {
      inputWorker = null;
      inputWorkerReady = false;
    });
    return inputWorker;
  } catch {
    inputWorker = null;
    inputWorkerReady = false;
    return null;
  }
}

function sendFastWorkerCommand(obj) {
  const worker = ensureInputWorker();
  if (!worker || !inputWorkerReady || !worker.stdin) return false;
  try {
    worker.stdin.write(JSON.stringify(obj) + '\n');
    return true;
  } catch {
    return false;
  }
}

function runPowerShell(script, timeoutMs = 12000) {
  return new Promise((resolve) => {
    if (process.platform !== 'win32') {
      return resolve({
        ok: false,
        requiresWindows: true,
        exitCode: 126,
        stdout: '',
        stderr: 'Interactive Windows session helper requires Windows OS.'
      });
    }
    execFile(
      'powershell.exe',
      ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-STA', '-Command', script],
      { timeout: timeoutMs, windowsHide: true },
      (error, stdout, stderr) => {
        if (error) {
          resolve({
            ok: false,
            exitCode: typeof error.code === 'number' ? error.code : 1,
            stdout: String(stdout || '').trim(),
            stderr: String(stderr || error.message || '').trim()
          });
        } else {
          resolve({
            ok: true,
            exitCode: 0,
            stdout: String(stdout || '').trim(),
            stderr: String(stderr || '').trim()
          });
        }
      }
    );
  });
}

async function moveMouseNormalized(xNorm, yNorm) {
  const x = Math.max(0, Math.min(1, Number(xNorm) || 0));
  const y = Math.max(0, Math.min(1, Number(yNorm) || 0));
  if (sendFastWorkerCommand({ op: 'move', x, y })) {
    return { ok: true, exitCode: 0, stdout: `${x.toFixed(3)},${y.toFixed(3)}`, stderr: '' };
  }
  return {
    ok: false,
    requiresWindows: process.platform !== 'win32',
    exitCode: 126,
    stdout: '',
    stderr: 'Fast input worker requires Windows OS.'
  };
}

async function clickMouseNormalized(xNorm, yNorm, button = 'left', doubleClick = false) {
  const x = Math.max(0, Math.min(1, Number(xNorm) || 0));
  const y = Math.max(0, Math.min(1, Number(yNorm) || 0));
  const btn = button === 'right' ? 'right' : button === 'middle' ? 'middle' : 'left';
  if (sendFastWorkerCommand({ op: 'click', x, y, btn, dbl: Boolean(doubleClick) })) {
    return { ok: true, exitCode: 0, stdout: `${x.toFixed(3)},${y.toFixed(3)}:${btn}`, stderr: '' };
  }
  return {
    ok: false,
    requiresWindows: process.platform !== 'win32',
    exitCode: 126,
    stdout: '',
    stderr: 'Fast input worker requires Windows OS.'
  };
}

async function scrollMouseNormalized(xNorm, yNorm, deltaY = -120) {
  const x = Math.max(0, Math.min(1, Number(xNorm) || 0.5));
  const y = Math.max(0, Math.min(1, Number(yNorm) || 0.5));
  const delta = Math.max(-1200, Math.min(1200, Math.round(Number(deltaY) || -120)));
  if (sendFastWorkerCommand({ op: 'wheel', x, y, delta })) {
    return { ok: true, exitCode: 0, stdout: `wheel:${delta}`, stderr: '' };
  }
  return {
    ok: false,
    requiresWindows: process.platform !== 'win32',
    exitCode: 126,
    stdout: '',
    stderr: 'Fast input worker requires Windows OS.'
  };
}

async function sendInteractiveKeys(keysText) {
  const keys = String(keysText || '').slice(0, 240);
  if (sendFastWorkerCommand({ op: 'keys', keys })) {
    return { ok: true, exitCode: 0, stdout: 'keys_sent', stderr: '' };
  }
  return {
    ok: false,
    requiresWindows: process.platform !== 'win32',
    exitCode: 126,
    stdout: '',
    stderr: 'Fast input worker requires Windows OS.'
  };
}

/**
 * Executes safe Windows power action (restart, shutdown, sleep) with fixed argument arrays.
 */
function executePowerAction(action) {
  return new Promise((resolve) => {
    if (process.platform !== 'win32') {
      return resolve({ ok: false, requiresWindows: true, exitCode: 126, stderr: 'Power controls require Windows OS.' });
    }
    const exe = action === 'sleep' ? 'rundll32.exe' : 'shutdown.exe';
    const args =
      action === 'restart'
        ? ['/r', '/t', '3', '/f']
        : action === 'shutdown'
        ? ['/s', '/t', '5', '/f']
        : ['powrprof.dll,SetSuspendState', '0,1,0'];
    execFile(exe, args, { windowsHide: true }, (err) => {
      if (err) resolve({ ok: false, exitCode: 1, stderr: String(err.message || err) });
      else resolve({ ok: true, exitCode: 0, stdout: `power:${action}` });
    });
  });
}

/**
 * Launches only allowlisted application or file inside the interactive user desktop session.
 */
async function launchApprovedApplication(appExecutable, argPath, allowedApps = []) {
  const cleanExe = path.basename(String(appExecutable || '').trim());
  if (!cleanExe) {
    return { ok: false, exitCode: 400, stderr: 'اسم التطبيق مطلوب.' };
  }
  const normalizedAllow = Array.isArray(allowedApps)
    ? allowedApps.map((a) => String(a || '').trim().toLowerCase())
    : [];
  const defaultSafeApps = [
    'code.exe', 'python.exe', 'scratch 3.exe', 'chrome.exe', 'msedge.exe',
    'winword.exe', 'excel.exe', 'powerpnt.exe', 'calc.exe', 'notepad.exe', 'explorer.exe'
  ];
  const effectiveAllow = Array.from(new Set([...normalizedAllow, ...defaultSafeApps]));
  if (!effectiveAllow.includes(cleanExe.toLowerCase())) {
    return {
      ok: false,
      exitCode: 403,
      stderr: `التطبيق (${cleanExe}) غير مدرج في قائمة التطبيقات المعتمدة للمعمل.`
    };
  }
  const safeExe = String(appExecutable || '').replace(/'/g, "''");
  const safeArg = argPath ? String(argPath).replace(/'/g, "''") : '';
  const ps = safeArg
    ? `Start-Process -FilePath '${safeExe}' -ArgumentList '${safeArg}'`
    : `Start-Process -FilePath '${safeExe}'`;
  return runPowerShell(ps, 6000);
}

/**
 * Safely installs a package silently via validated winget ID or HTTPS/LAN installer URL.
 */
async function installApprovedPackage({ mode = 'winget', target = '' }) {
  if (process.platform !== 'win32') {
    return { ok: false, requiresWindows: true, exitCode: 126, stderr: 'Remote package installation requires Windows OS.' };
  }
  const cleanTarget = String(target || '').trim();
  if (!cleanTarget) return { ok: false, exitCode: 400, stderr: 'معرّف الحزمة أو رابط المثبّت مطلوب.' };

  if (mode === 'winget') {
    if (!/^[A-Za-z0-9._-]{3,100}$/.test(cleanTarget)) {
      return { ok: false, exitCode: 400, stderr: 'معرّف winget غير صالح.' };
    }
    return new Promise((resolve) => {
      execFile(
        'winget',
        ['install', '--id', cleanTarget, '--silent', '--accept-package-agreements', '--accept-source-agreements'],
        { timeout: 180_000, windowsHide: true },
        (err, stdout, stderr) => {
          if (err) resolve({ ok: false, exitCode: 1, stdout: String(stdout || ''), stderr: String(stderr || err.message || '') });
          else resolve({ ok: true, exitCode: 0, stdout: String(stdout || 'installed') });
        }
      );
    });
  }

  let parsedUrl;
  try {
    parsedUrl = new URL(cleanTarget);
    if (parsedUrl.protocol !== 'https:' && parsedUrl.protocol !== 'http:') {
      return { ok: false, exitCode: 400, stderr: 'الرابط يجب أن يبدأ بـ http:// أو https://' };
    }
  } catch {
    return { ok: false, exitCode: 400, stderr: 'رابط المثبّت غير صالح.' };
  }

  const ext = path.extname(parsedUrl.pathname || '').toLowerCase() === '.msi' ? '.msi' : '.exe';
  const outPath = path.join(ensureDataDir(), `remote-pkg-${Date.now()}${ext}`);
  const safeUrl = parsedUrl.toString().replace(/'/g, "''");
  const safeOut = outPath.replace(/'/g, "''");
  const installCmd =
    ext === '.msi'
      ? `Start-Process -FilePath 'msiexec.exe' -ArgumentList '/i','${safeOut}','/qn','/norestart' -Wait`
      : `Start-Process -FilePath '${safeOut}' -ArgumentList '/S','/quiet','/norestart' -Wait`;
  const ps = `
Invoke-WebRequest -Uri '${safeUrl}' -OutFile '${safeOut}' -UseBasicParsing -TimeoutSec 90
${installCmd}
Remove-Item -Path '${safeOut}' -Force -ErrorAction SilentlyContinue
Write-Output 'installed'
`;
  const res = await runPowerShell(ps, 180_000);
  appendDiagnosticLog('INFO', 'InteractiveHelper', `installPackage(${parsedUrl.hostname}) -> ${res.ok ? 'OK' : res.stderr}`);
  return res;
}

async function captureInteractiveScreenJpeg() {
  if (process.platform !== 'win32') {
    return { ok: false, requiresWindows: true, error: 'Screen bitmap capture requires Windows OS.' };
  }
  const outFile = path.join(ensureDataDir(), 'last-screen-thumb.jpg');
  const safeOut = outFile.replace(/'/g, "''");
  const ps = `
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
$bounds = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds
$bmp = New-Object System.Drawing.Bitmap $bounds.Width, $bounds.Height
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.CopyFromScreen($bounds.Location, [System.Drawing.Point]::Empty, $bounds.Size)
$thumbW = 960
$thumbH = [int]($bounds.Height * ($thumbW / [Math]::Max(1, $bounds.Width)))
$resized = New-Object System.Drawing.Bitmap $bmp, $thumbW, $thumbH
$resized.Save('${safeOut}', [System.Drawing.Imaging.ImageFormat]::Jpeg)
$g.Dispose()
$bmp.Dispose()
$resized.Dispose()
`;
  const res = await runPowerShell(ps, 5000);
  if (!res.ok || !fs.existsSync(outFile)) {
    return { ok: false, error: res.stderr || 'Failed screen capture' };
  }
  const b64 = fs.readFileSync(outFile).toString('base64');
  return { ok: true, dataUrl: `data:image/jpeg;base64,${b64}` };
}

function stopInputWorker() {
  try {
    if (inputWorker && !inputWorker.killed) inputWorker.kill();
  } catch {}
  inputWorker = null;
  inputWorkerReady = false;
}

module.exports = {
  moveMouseNormalized,
  clickMouseNormalized,
  scrollMouseNormalized,
  sendInteractiveKeys,
  executePowerAction,
  launchApprovedApplication,
  installApprovedPackage,
  captureInteractiveScreenJpeg,
  stopInputWorker
};
