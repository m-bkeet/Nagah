const { execFile } = require('child_process');
const path = require('path');
const fs = require('fs');
const { ensureDataDir, appendDiagnosticLog } = require('./connectionManager.cjs');

function runPowerShell(script, timeoutMs = 8000) {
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

const WIN32_MOUSE_TYPE_DEF = `
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public class NagahWin32Input {
  [DllImport("user32.dll")] public static extern bool SetCursorPos(int X, int Y);
  [DllImport("user32.dll")] public static extern void mouse_event(uint dwFlags, uint dx, uint dy, uint cButtons, uint dwExtraInfo);
  [DllImport("user32.dll")] public static extern int GetSystemMetrics(int nIndex);
}
"@
`;

/**
 * Executes remote mouse movement inside the interactive Windows desktop session (never Session 0).
 */
async function moveMouseNormalized(xNorm, yNorm) {
  const x = Math.max(0, Math.min(1, Number(xNorm) || 0));
  const y = Math.max(0, Math.min(1, Number(yNorm) || 0));
  const ps = `
${WIN32_MOUSE_TYPE_DEF}
$w = [NagahWin32Input]::GetSystemMetrics(0)
$h = [NagahWin32Input]::GetSystemMetrics(1)
$px = [int]($w * ${x.toFixed(4)})
$py = [int]($h * ${y.toFixed(4)})
[NagahWin32Input]::SetCursorPos($px, $py) | Out-Null
Write-Output "$px,$py"
`;
  const res = await runPowerShell(ps, 4000);
  appendDiagnosticLog('INFO', 'InteractiveHelper', `moveMouse(${x}, ${y}) -> ${res.ok ? 'OK' : res.stderr}`);
  return res;
}

async function clickMouseNormalized(xNorm, yNorm, button = 'left', doubleClick = false) {
  const x = Math.max(0, Math.min(1, Number(xNorm) || 0));
  const y = Math.max(0, Math.min(1, Number(yNorm) || 0));
  const downFlag = button === 'right' ? '0x0008' : '0x0002';
  const upFlag = button === 'right' ? '0x0010' : '0x0004';
  const clicks = doubleClick ? 2 : 1;
  const ps = `
${WIN32_MOUSE_TYPE_DEF}
$w = [NagahWin32Input]::GetSystemMetrics(0)
$h = [NagahWin32Input]::GetSystemMetrics(1)
$px = [int]($w * ${x.toFixed(4)})
$py = [int]($h * ${y.toFixed(4)})
[NagahWin32Input]::SetCursorPos($px, $py) | Out-Null
for ($i = 0; $i -lt ${clicks}; $i++) {
  [NagahWin32Input]::mouse_event(${downFlag}, 0, 0, 0, 0)
  Start-Sleep -Milliseconds 30
  [NagahWin32Input]::mouse_event(${upFlag}, 0, 0, 0, 0)
  Start-Sleep -Milliseconds 50
}
Write-Output "clicked:$px,$py:${button}"
`;
  const res = await runPowerShell(ps, 4000);
  appendDiagnosticLog('INFO', 'InteractiveHelper', `clickMouse(${x}, ${y}, ${button}) -> ${res.ok ? 'OK' : res.stderr}`);
  return res;
}

async function sendInteractiveKeys(keysText) {
  const safe = String(keysText || '').slice(0, 120).replace(/'/g, "''");
  const ps = `
Add-Type -AssemblyName System.Windows.Forms
[System.Windows.Forms.SendKeys]::SendWait('${safe}')
Write-Output "keys_sent"
`;
  const res = await runPowerShell(ps, 4000);
  appendDiagnosticLog('INFO', 'InteractiveHelper', `sendKeys -> ${res.ok ? 'OK' : res.stderr}`);
  return res;
}

/**
 * Launches only allowlisted application or file inside the interactive user desktop session.
 */
async function launchApprovedApplication(appExecutable, argPath, allowedApps = []) {
  const cleanExe = path.basename(String(appExecutable || '').trim());
  const normalizedAllow = Array.isArray(allowedApps)
    ? allowedApps.map((a) => String(a || '').trim().toLowerCase())
    : [];
  if (normalizedAllow.length > 0 && !normalizedAllow.includes(cleanExe.toLowerCase())) {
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
 * Captures real Windows active user desktop thumbnail as base64 JPEG when running on Windows.
 */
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

module.exports = {
  moveMouseNormalized,
  clickMouseNormalized,
  sendInteractiveKeys,
  launchApprovedApplication,
  captureInteractiveScreenJpeg
};
