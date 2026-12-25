export interface DetectedUsbDrive {
  id: string;
  label: string;
  mountPath: string;
  freeBytes: number;
  totalBytes: number;
  source: 'bridge' | 'server' | 'handle';
}

export interface UsbBundleFile {
  folder: string;
  name: string;
  content: string;
}

const LOCAL_BRIDGE_URL = 'http://127.0.0.1:4789';
const IDB_NAME = 'nagah_usb_handles_v1';
const IDB_STORE = 'handles';
const IDB_KEY = 'last_usb_folder';

function openHandleDb(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    if (typeof indexedDB === 'undefined') return resolve(null);
    try {
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function saveRememberedUsbHandle(handle: any): Promise<void> {
  const db = await openHandleDb();
  if (!db) return;
  try {
    const tx = db.transaction(IDB_STORE, 'readwrite');
    tx.objectStore(IDB_STORE).put(handle, IDB_KEY);
  } catch {}
}

export async function loadRememberedUsbHandle(): Promise<any | null> {
  const db = await openHandleDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(IDB_KEY);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function clearRememberedUsbHandle(): Promise<void> {
  const db = await openHandleDb();
  if (!db) return;
  try {
    const tx = db.transaction(IDB_STORE, 'readwrite');
    tx.objectStore(IDB_STORE).delete(IDB_KEY);
  } catch {}
}

export function formatBytesCompact(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '';
  const gb = bytes / (1024 * 1024 * 1024);
  if (gb >= 1) return `${gb.toFixed(1)} GB`;
  const mb = bytes / (1024 * 1024);
  return `${Math.round(mb)} MB`;
}

async function fetchWithTimeout(url: string, opts: RequestInit = {}, timeoutMs = 1500): Promise<Response | null> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...opts, signal: ctrl.signal });
    return res;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function detectConnectedUsbDrives(): Promise<{
  drives: DetectedUsbDrive[];
  rememberedHandle: any | null;
  bridgeOnline: boolean;
}> {
  const found: DetectedUsbDrive[] = [];
  let bridgeOnline = false;

  // 1. Check local Windows USB Auto-Link Bridge (works even when browsing the cloud site!)
  const bridgeRes = await fetchWithTimeout(`${LOCAL_BRIDGE_URL}/drives`, {}, 900);
  if (bridgeRes && bridgeRes.ok) {
    try {
      const data = await bridgeRes.json();
      bridgeOnline = true;
      if (Array.isArray(data?.drives)) {
        for (const d of data.drives) {
          if (d?.id || d?.mountPath) {
            found.push({
              id: String(d.id || d.mountPath),
              label: String(d.label || d.mountPath || 'فلاشة USB'),
              mountPath: String(d.mountPath || d.id),
              freeBytes: Number(d.freeBytes || 0),
              totalBytes: Number(d.totalBytes || 0),
              source: 'bridge'
            });
          }
        }
      }
    } catch {}
  }

  // 2. Check platform local Node server endpoint (/api/usb/drives) when no bridge drives found
  if (found.length === 0) {
    const headers: Record<string, string> = {};
    try {
      const token = localStorage.getItem('nagah_auth_token') || sessionStorage.getItem('nagah_auth_token');
      if (token) headers['Authorization'] = `Bearer ${token}`;
    } catch {}
    const srvRes = await fetchWithTimeout('/api/usb/drives', { headers }, 2200);
    if (srvRes && srvRes.ok) {
      try {
        const data = await srvRes.json();
        if (Array.isArray(data?.drives)) {
          for (const d of data.drives) {
            if (d?.id || d?.mountPath) {
              found.push({
                id: String(d.id || d.mountPath),
                label: String(d.label || d.mountPath || 'فلاشة USB'),
                mountPath: String(d.mountPath || d.id),
                freeBytes: Number(d.freeBytes || 0),
                totalBytes: Number(d.totalBytes || 0),
                source: 'server'
              });
            }
          }
        }
      } catch {}
    }
  }

  // 3. Check remembered browser folder handle (IndexedDB)
  const rememberedHandle = await loadRememberedUsbHandle();

  return { drives: found, rememberedHandle, bridgeOnline };
}

export async function writeBundleToDetectedDrive(
  drive: DetectedUsbDrive,
  rootFolder: string,
  files: UsbBundleFile[]
): Promise<{ success: boolean; savedPath?: string; driveLabel?: string; error?: string }> {
  const endpoint = drive.source === 'bridge' ? `${LOCAL_BRIDGE_URL}/write-bundle` : '/api/usb/write-bundle';
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (drive.source === 'server') {
    try {
      const token = localStorage.getItem('nagah_auth_token') || sessionStorage.getItem('nagah_auth_token');
      if (token) headers['Authorization'] = `Bearer ${token}`;
    } catch {}
  }

  const res = await fetchWithTimeout(
    endpoint,
    {
      method: 'POST',
      headers,
      body: JSON.stringify({
        driveId: drive.id,
        rootFolder,
        files
      })
    },
    12000
  );

  if (!res) {
    return { success: false, error: 'تعذر الاتصال بخدمة الفلاشة — تأكد من بقاء الفلاشة موصلة.' };
  }

  try {
    const data = await res.json();
    if (!res.ok || !data?.success) {
      return { success: false, error: data?.error || 'تعذر الحفظ على الفلاشة.' };
    }
    return {
      success: true,
      savedPath: data.savedPath,
      driveLabel: data.driveLabel || drive.label
    };
  } catch {
    return { success: false, error: 'استجابة غير متوقعة من خدمة الفلاشة.' };
  }
}

export async function writeBundleToDirectoryHandle(
  rootHandle: any,
  rootFolder: string,
  files: UsbBundleFile[]
): Promise<string> {
  if (typeof rootHandle.queryPermission === 'function') {
    const q = await rootHandle.queryPermission({ mode: 'readwrite' });
    if (q !== 'granted' && typeof rootHandle.requestPermission === 'function') {
      const r = await rootHandle.requestPermission({ mode: 'readwrite' });
      if (r !== 'granted') throw new Error('لم يتم منح إذن الكتابة على المجلد');
    }
  }
  const studentDir = await rootHandle.getDirectoryHandle(rootFolder, { create: true });
  for (const f of files) {
    const targetDir = f.folder ? await studentDir.getDirectoryHandle(f.folder, { create: true }) : studentDir;
    const fileHandle = await targetDir.getFileHandle(f.name, { create: true });
    const writable = await fileHandle.createWritable();
    await writable.write(f.content);
    await writable.close();
  }
  return `${rootHandle.name || 'الفلاشة'}\\${rootFolder}`;
}

/**
 * Generates a lightweight zero-install Windows launcher (.bat + embedded PowerShell)
 * that runs locally on http://127.0.0.1:4789 to auto-detect inserted USB drives
 * and write unzipped student folders directly from the cloud or local browser.
 */
export function downloadWindowsUsbBridgeLauncher() {
  const psLines = [
    '$ErrorActionPreference = "SilentlyContinue"',
    '$listener = New-Object System.Net.HttpListener',
    '$listener.Prefixes.Add("http://127.0.0.1:4789/")',
    '$listener.Start()',
    'Write-Host "Nagah USB Auto-Link Active on http://127.0.0.1:4789" -ForegroundColor Green',
    'Write-Host "Keep this window open while saving student folders directly to USB flash drives." -ForegroundColor Cyan',
    'function Get-UsbDrives {',
    '  $list = @()',
    '  Get-CimInstance Win32_LogicalDisk -Filter "DriveType=2" | ForEach-Object {',
    '    $vol = if ([string]::IsNullOrWhiteSpace($_.VolumeName)) { "USB Flash" } else { $_.VolumeName }',
    '    $list += @{ id = $_.DeviceID; label = "$vol ($($_.DeviceID)\\)"; mountPath = "$($_.DeviceID)\\"; freeBytes = [double]($_.FreeSpace); totalBytes = [double]($_.Size) }',
    '  }',
    '  return ,$list',
    '}',
    'function Safe-Name($s) {',
    '  if (-not $s) { return "item" }',
    '  return ([string]$s -replace "[<>:""/\\\\|?*]", "_" -replace "\\s+", "_").Trim(".")',
    '}',
    'while ($listener.IsListening) {',
    '  $ctx = $listener.GetContext()',
    '  $req = $ctx.Request',
    '  $res = $ctx.Response',
    '  $res.Headers.Add("Access-Control-Allow-Origin", "*")',
    '  $res.Headers.Add("Access-Control-Allow-Methods", "GET, POST, OPTIONS")',
    '  $res.Headers.Add("Access-Control-Allow-Headers", "Content-Type")',
    '  $res.Headers.Add("Access-Control-Allow-Private-Network", "true")',
    '  if ($req.HttpMethod -eq "OPTIONS") { $res.StatusCode = 204; $res.Close(); continue }',
    '  $path = $req.Url.AbsolutePath',
    '  $outObj = @{ success = $false }',
    '  try {',
    '    if ($path -eq "/drives") {',
    '      $drives = Get-UsbDrives',
    '      $outObj = @{ success = $true; drives = $drives }',
    '    } elseif ($path -eq "/write-bundle" -and $req.HttpMethod -eq "POST") {',
    '      $sr = New-Object System.IO.StreamReader($req.InputStream, [System.Text.Encoding]::UTF8)',
    '      $body = $sr.ReadToEnd() | ConvertFrom-Json',
    '      $sr.Close()',
    '      $drives = Get-UsbDrives',
    '      $target = $drives | Where-Object { $_.id -eq $body.driveId -or $_.mountPath -eq $body.driveId } | Select-Object -First 1',
    '      if (-not $target) { throw "USB drive not found" }',
    '      $rootDir = Join-Path $target.mountPath (Safe-Name $body.rootFolder)',
    '      New-Item -ItemType Directory -Force -Path $rootDir | Out-Null',
    '      foreach ($f in $body.files) {',
    '        $destDir = $rootDir',
    '        if ($f.folder) { $destDir = Join-Path $rootDir (Safe-Name $f.folder); New-Item -ItemType Directory -Force -Path $destDir | Out-Null }',
    '        $destFile = Join-Path $destDir (Safe-Name $f.name)',
    '        [System.IO.File]::WriteAllText($destFile, [string]$f.content, [System.Text.Encoding]::UTF8)',
    '      }',
    '      $outObj = @{ success = $true; driveLabel = $target.label; savedPath = $rootDir }',
    '    }',
    '  } catch {',
    '    $outObj = @{ success = $false; error = $_.Exception.Message }',
    '  }',
    '  $json = $outObj | ConvertTo-Json -Depth 6 -Compress',
    '  $buf = [System.Text.Encoding]::UTF8.GetBytes($json)',
    '  $res.ContentType = "application/json; charset=utf-8"',
    '  $res.ContentLength64 = $buf.Length',
    '  $res.OutputStream.Write($buf, 0, $buf.Length)',
    '  $res.Close()',
    '}'
  ].join('\r\n');

  const encoded = btoa(unescape(encodeURIComponent(psLines)));
  const psB64 = btoa(
    Array.from(psLines)
      .map((ch) => {
        const code = ch.charCodeAt(0);
        return String.fromCharCode(code & 0xff, (code >> 8) & 0xff);
      })
      .join('')
  );
  void encoded;

  const batContent = [
    '@echo off',
    'title Nagah USB Auto-Link',
    'color 0A',
    'echo ==========================================',
    'echo   Nagah Platform - USB Auto-Link Helper',
    'echo ==========================================',
    'echo.',
    `powershell -NoProfile -ExecutionPolicy Bypass -EncodedCommand ${psB64}`,
    'pause'
  ].join('\r\n');

  const blob = new Blob([batContent], { type: 'application/octet-stream' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'Nagah_USB_AutoLink.bat';
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
