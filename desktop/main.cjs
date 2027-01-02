const { app, BrowserWindow, Menu, Tray, globalShortcut, ipcMain, shell, clipboard, dialog, session, nativeImage, screen, desktopCapturer } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
const http = require('http');
const https = require('https');
const dgram = require('dgram');
const crypto = require('crypto');
const { spawn, execSync } = require('child_process');
const { runGoogleOAuthLoopback, isLoopbackOAuthConfigured } = require('./googleOAuthLoopback.cjs');
const hotUpdater = require('./hotUpdater.cjs');
let latestHotUpdateManifest = null;

// Single Instance Lock: prevent duplicate desktop processes and port 3000 conflicts
const gotSingleInstanceLock = app.requestSingleInstanceLock();
if (!gotSingleInstanceLock) {
  app.exit(0);
} else {
  // Never let a stale Windows system proxy stall local loopback (127.0.0.1:3000) or LAN requests
  try {
    app.commandLine.appendSwitch('proxy-bypass-list', 'localhost;127.0.0.1;10.*;192.168.*;172.16.*;<local>');
  } catch {}

  app.on('second-instance', () => {
    try {
      // Cancel any in-flight graceful shutdown so clicking the shortcut right after closing reopens cleanly
      if (typeof forceExitSafetyTimer !== 'undefined' && forceExitSafetyTimer) {
        clearTimeout(forceExitSafetyTimer);
        forceExitSafetyTimer = null;
      }
      isQuittingAfterSync = false;
      if (typeof mainWindow !== 'undefined' && mainWindow && !mainWindow.isDestroyed()) {
        if (mainWindow.isMinimized()) mainWindow.restore();
        if (!mainWindow.isVisible()) mainWindow.show();
        mainWindow.focus();
      } else if (app.isReady()) {
        createMainWindow();
        navigateToActiveMode().catch(() => {});
      }
    } catch {}
  });
}

let cachedMachineFingerprint = null;
function computeHardwareFingerprint() {
  if (cachedMachineFingerprint) return cachedMachineFingerprint;
  let machineGuid = '';
  if (process.platform === 'win32') {
    try {
      const regOut = execSync('reg query HKLM\\SOFTWARE\\Microsoft\\Cryptography /v MachineGuid', {
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore'],
        timeout: 1500,
        windowsHide: true
      });
      const m = regOut.match(/MachineGuid\s+REG_SZ\s+([^\r\n]+)/i);
      if (m && m[1]) machineGuid = m[1].trim();
    } catch {}
  }
  let userStr = '';
  try {
    userStr = os.userInfo().username || '';
  } catch {}
  const cpuModel = ((os.cpus() && os.cpus()[0] && os.cpus()[0].model) || '').trim();
  const raw = [
    os.platform(),
    os.arch(),
    (os.hostname() || '').toLowerCase(),
    userStr.toLowerCase(),
    cpuModel.toLowerCase(),
    machineGuid.toLowerCase()
  ].join('|');
  cachedMachineFingerprint = crypto.createHash('sha256').update(`nagah-owner-hw-v1|${raw}`).digest('hex');
  return cachedMachineFingerprint;
}

function isCurrentMachineTrustedOwner() {
  const cfg = readConfig();
  if (cfg.defaultView === 'kiosk' || cfg.defaultView === 'trainer_portal') return false;
  const list = Array.isArray(cfg.trustedOwnerFingerprints) ? cfg.trustedOwnerFingerprints : [];
  const fp = computeHardwareFingerprint();
  return Boolean(fp && list.includes(fp));
}

let autoUpdater = null;
try {
  ({ autoUpdater } = require('electron-updater'));
} catch {
  // Optional during local unpackaged testing
}

const DEFAULT_PORT = 3000;
const DEFAULT_CLOUD_URL = 'https://t.nagah.workers.dev';
function sanitizePort(raw) {
  const n = Math.floor(Number(raw));
  return Number.isInteger(n) && n >= 1024 && n <= 65535 ? n : DEFAULT_PORT;
}
function isSafePid(raw) {
  const n = Math.floor(Number(raw));
  return Number.isInteger(n) && n > 4 && n < 2147483647 && n !== process.pid;
}
const CONFIG_FILE = () => path.join(app.getPath('userData'), 'nagah-desktop-config.json');
const HUB_STATE_FILE = () => path.join(app.getPath('userData'), 'hub-state.json');
// Legacy/default local data location. Item 15: a custom storage folder can be chosen
// once on first run (and changed later from Settings) and is stored in the desktop config.
const DEFAULT_DATA_DIR = () => path.join(app.getPath('userData'), 'nagah-data');
const DATA_DIR = () => {
  try {
    const cfg = readConfig();
    const custom = typeof cfg.dataDir === 'string' ? cfg.dataDir.trim() : '';
    if (custom && path.isAbsolute(custom)) return custom;
  } catch {}
  return DEFAULT_DATA_DIR();
};

function isSafeCustomDataDir(candidate) {
  if (!candidate || typeof candidate !== 'string') return false;
  let resolved;
  try {
    resolved = path.resolve(candidate.trim());
  } catch {
    return false;
  }
  if (!path.isAbsolute(resolved)) return false;
  const root = path.parse(resolved).root;
  if (resolved === root) return false;
  const norm = resolved.toLowerCase().replace(/[\\/]+$/, '');
  const forbidden = [
    process.env.WINDIR || 'C:\\Windows',
    process.env.ProgramFiles || 'C:\\Program Files',
    process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)',
    app.getPath('userData')
  ]
    .filter(Boolean)
    .map((p) => path.resolve(String(p)).toLowerCase().replace(/[\\/]+$/, ''));
  if (forbidden.some((f) => norm === f)) return false;
  return true;
}

function copyDirIfMissingSafe(srcDir, destDir) {
  try {
    if (!fs.existsSync(srcDir)) return false;
    const srcResolved = path.resolve(srcDir);
    const destResolved = path.resolve(destDir);
    if (srcResolved.toLowerCase() === destResolved.toLowerCase()) return false;
    let hasSrcEntries = false;
    try {
      hasSrcEntries = fs.readdirSync(srcResolved).length > 0;
    } catch {}
    if (!hasSrcEntries) return false;
    let destHasEntries = false;
    try {
      destHasEntries = fs.existsSync(destResolved) && fs.readdirSync(destResolved).length > 0;
    } catch {}
    // Never overwrite existing data in the target folder; non-destructively copy
    // the current working dataset into an empty/new folder so switching is seamless.
    if (destHasEntries) return false;
    fs.mkdirSync(destResolved, { recursive: true });
    fs.cpSync(srcResolved, destResolved, { recursive: true, errorOnExist: false, force: false });
    return true;
  } catch (err) {
    console.warn('[NagahDesktop] Data folder copy warning:', err?.message || err);
    return false;
  }
}

async function ensureDataDirSelectedOnFirstRun() {
  try {
    const cfg = readConfig();
    const existingCustom = typeof cfg.dataDir === 'string' ? cfg.dataDir.trim() : '';
    const legacyDir = DEFAULT_DATA_DIR();
    let legacyHasData = false;
    try {
      legacyHasData = fs.existsSync(legacyDir) && fs.readdirSync(legacyDir).length > 0;
    } catch {}
    // Already configured, or an existing installation already has data in the legacy path:
    // never prompt again and never move/overwrite live data.
    if (existingCustom || cfg.dataDirFirstRunAcked === true || legacyHasData) {
      if (!cfg.dataDirFirstRunAcked) writeConfig({ dataDirFirstRunAcked: true });
      return;
    }

    // Unified single first-run consent: Local Storage Folder + Automatic Lab Network Firewall
    let configureFolder = true;
    let enableLanFirewall = process.platform === 'win32';
    try {
      const choice = await dialog.showMessageBox({
        type: 'question',
        title: 'إعداد تطبيق النجاح لأول مرة',
        message: 'مرحباً بك في تطبيق سطح المكتب (النجاح للتدريب والاستشارات)',
        detail:
          'سيتم الإعداد مرة واحدة فقط:\n' +
          '1) اختيار مجلد التخزين والنسخ الاحتياطي المحلي.\n' +
          '2) فتح منافذ الشبكة المحلية (TCP 3000 و UDP 47822) لكي تكتشف جميع أجهزة المعمل بعضها تلقائياً.',
        buttons: ['موافقة وإعداد الآن', 'استخدام المجلد الافتراضي فقط'],
        defaultId: 0,
        cancelId: 1,
        noLink: true
      });
      if (choice.response === 1) {
        configureFolder = false;
        enableLanFirewall = false;
      }
    } catch {}

    const patch = { dataDirFirstRunAcked: true, firstRunSetupAt: new Date().toISOString() };
    if (configureFolder) {
      let defaultPick = '';
      try {
        const docs = app.getPath('documents');
        defaultPick = docs ? path.join(docs, 'Nagah-Data') : '';
      } catch {}
      const res = await dialog.showOpenDialog({
        title: 'اختر مجلد تخزين بيانات والنسخ الاحتياطي للنجاح (مرة واحدة فقط)',
        message: 'سيتم حفظ بيانات المعمل المحلية والنسخ الاحتياطية داخل هذا المجلد.',
        buttonLabel: 'اختيار هذا المجلد',
        defaultPath: defaultPick || undefined,
        properties: ['openDirectory', 'createDirectory']
      });
      const picked = !res.canceled && Array.isArray(res.filePaths) ? String(res.filePaths[0] || '').trim() : '';
      if (picked && isSafeCustomDataDir(picked)) {
        try {
          fs.mkdirSync(picked, { recursive: true });
        } catch {}
        patch.dataDir = path.resolve(picked);
        patch.dataDirChosenAt = new Date().toISOString();
      }
    }

    if (enableLanFirewall && process.platform === 'win32') {
      try {
        const port = sanitizePort(cfg.port);
        const cmd = [
          `netsh advfirewall firewall delete rule name="Nagah Lab Server TCP ${port}" >nul 2>&1`,
          `netsh advfirewall firewall add rule name="Nagah Lab Server TCP ${port}" dir=in action=allow protocol=TCP localport=${port} profile=any`,
          `netsh advfirewall firewall delete rule name="Nagah Lab Discovery UDP 47822" >nul 2>&1`,
          `netsh advfirewall firewall add rule name="Nagah Lab Discovery UDP 47822" dir=in action=allow protocol=UDP localport=47822 profile=any`
        ].join(' & ');
        const psScript = `Start-Process cmd -ArgumentList '/c ${cmd.replace(/'/g, "''")}' -Verb RunAs -WindowStyle Hidden`;
        spawn('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', psScript], {
          windowsHide: true,
          stdio: 'ignore',
          detached: true
        }).unref();
        patch.lanFirewallRequested = true;
      } catch {}
    }

    writeConfig(patch);
  } catch (err) {
    console.warn('[NagahDesktop] First-run setup error:', err?.message || err);
    try { writeConfig({ dataDirFirstRunAcked: true }); } catch {}
  }
}

function isDeadEphemeralUrl(url) {
  const s = String(url || '').toLowerCase();
  return (
    s.includes('ais-dev-') ||
    s.includes('ais-pre-') ||
    s.includes('7wkppak7c63am6ebvulppu') ||
    s.includes('nagah-ms.vercel.app') ||
    s.includes('ngah.vercel.app') ||
    s.includes('ngah.cloud.app') ||
    s.includes('nagah-ms.cloud.app')
  );
}

function readHubState() {
  try {
    const file = HUB_STATE_FILE();
    if (fs.existsSync(file)) {
      return JSON.parse(fs.readFileSync(file, 'utf8')) || {};
    }
  } catch {}
  return {};
}

function writeHubState(patch) {
  const next = {
    ...readHubState(),
    ...(patch || {}),
    updatedAt: new Date().toISOString()
  };
  const target = HUB_STATE_FILE();
  const tmp = `${target}.tmp`;
  try {
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(tmp, JSON.stringify(next, null, 2), 'utf8');
    fs.renameSync(tmp, target);
  } catch {
    try {
      fs.writeFileSync(target, JSON.stringify(next, null, 2), 'utf8');
    } catch {}
  }
  return next;
}

function getAppIconPath() {
  const unpackedDir = __dirname.includes('app.asar')
    ? __dirname.replace('app.asar', 'app.asar.unpacked')
    : __dirname;
  const resourcesDir = process.resourcesPath || '';
  const candidates = process.platform === 'win32'
    ? [
        resourcesDir ? path.join(resourcesDir, 'icon.ico') : '',
        path.join(unpackedDir, 'icon.ico'),
        resourcesDir ? path.join(resourcesDir, 'server-runtime', 'public', 'nagah-logo-circle.ico') : '',
        path.join(__dirname, 'icon.ico'),
        resourcesDir ? path.join(resourcesDir, 'icon.png') : '',
        path.join(unpackedDir, 'icon.png'),
        path.join(__dirname, '..', 'public', 'nagah-logo-circle.ico')
      ]
    : [
        resourcesDir ? path.join(resourcesDir, 'icon.png') : '',
        path.join(unpackedDir, 'icon.png'),
        path.join(__dirname, 'icon.png'),
        path.join(__dirname, '..', 'public', 'icon-512.png')
      ];
  for (const p of candidates) {
    if (p && !p.includes('app.asar' + path.sep) && fs.existsSync(p)) return p;
  }
  for (const p of candidates) {
    if (p && fs.existsSync(p)) return p;
  }
  return undefined;
}

function getAppIconImage() {
  const iconPath = getAppIconPath();
  if (!iconPath) return undefined;
  try {
    const img = nativeImage.createFromPath(iconPath);
    if (img && !img.isEmpty()) return img;
  } catch {}
  return undefined;
}

function getLogoDataUri() {
  try {
    const unpackedDir = __dirname.includes('app.asar')
      ? __dirname.replace('app.asar', 'app.asar.unpacked')
      : __dirname;
    const resourcesDir = process.resourcesPath || '';
    const candidates = [
      resourcesDir ? path.join(resourcesDir, 'server-runtime', 'public', 'nagah-logo-circle.png') : '',
      resourcesDir ? path.join(resourcesDir, 'server-runtime', 'public', 'icon-512.png') : '',
      resourcesDir ? path.join(resourcesDir, 'icon.png') : '',
      path.join(unpackedDir, 'icon.png'),
      path.join(__dirname, 'icon.png'),
      path.join(__dirname, '..', 'public', 'nagah-logo-circle.png'),
      path.join(__dirname, '..', 'public', 'icon-512.png'),
      path.join(__dirname, '..', 'public', 'icon-192.png')
    ];
    for (const p of candidates) {
      if (p && fs.existsSync(p)) {
        return `data:image/png;base64,${fs.readFileSync(p).toString('base64')}`;
      }
    }
  } catch {
    // ignore
  }
  const fallbackSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><circle cx="60" cy="60" r="56" fill="#ffffff" stroke="#d97706" stroke-width="5"/><circle cx="60" cy="60" r="46" fill="none" stroke="#7c3aed" stroke-width="2" stroke-dasharray="6 4"/><text x="60" y="54" text-anchor="middle" font-family="Segoe UI,Tahoma,sans-serif" font-size="22" font-weight="900" fill="#0f172a">النجاح</text><text x="60" y="76" text-anchor="middle" font-family="Segoe UI,Tahoma,sans-serif" font-size="11" font-weight="800" fill="#d97706">للتدريب والاستشارات</text></svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(fallbackSvg, 'utf8').toString('base64')}`;
}

function buildPearlSplashHtml({
  statusText = 'جاري تشغيل منصة النجاح للتدريب والاستشارات...',
  subStatusText = 'مزامنة محلية فورية (LAN) + سحابية ذكية',
  port = DEFAULT_PORT,
  targetLocalUrl = '',
  fallbackCloudUrl = '',
  showSkipImmediately = false
} = {}) {
  const logoUri = getLogoDataUri();
  const safeStatus = String(statusText || '').replace(/[<>]/g, '');
  const safeSub = String(subStatusText || '').replace(/[<>]/g, '');
  const safeLocalUrl = String(targetLocalUrl || '').replace(/['"<>\\]/g, '');
  const safeCloudUrl = String(fallbackCloudUrl || '').replace(/['"<>\\]/g, '');

  return `<!doctype html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8"><style>
  * { box-sizing: border-box; }
  html, body {
    margin: 0;
    width: 100%;
    height: 100vh;
    overflow: hidden;
    user-select: none;
    font-family: "Segoe UI", "Cairo", Tahoma, sans-serif;
    color: #0f172a;
    background:
      radial-gradient(circle at 18% 18%, rgba(245, 158, 11, 0.10) 0%, rgba(245, 158, 11, 0) 46%),
      radial-gradient(circle at 82% 20%, rgba(124, 58, 237, 0.09) 0%, rgba(124, 58, 237, 0) 48%),
      radial-gradient(circle at 50% 85%, rgba(14, 165, 233, 0.07) 0%, rgba(14, 165, 233, 0) 50%),
      linear-gradient(160deg, #ffffff 0%, #faf8ff 48%, #f1f5f9 100%);
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .pearl-card {
    position: relative;
    text-align: center;
    padding: 38px 46px 32px;
    border-radius: 30px;
    background: rgba(255, 255, 255, 0.88);
    backdrop-filter: blur(18px);
    -webkit-backdrop-filter: blur(18px);
    border: 1px solid rgba(226, 232, 240, 0.95);
    box-shadow:
      0 24px 60px -12px rgba(15, 23, 42, 0.08),
      0 8px 24px -6px rgba(124, 58, 237, 0.06),
      inset 0 1px 0 rgba(255, 255, 255, 0.95);
    max-width: 460px;
    width: calc(100% - 36px);
  }
  .orbital-stage {
    position: relative;
    width: 146px;
    height: 146px;
    margin: 0 auto 20px;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .orbit-ring-outer {
    position: absolute;
    inset: 0;
    border-radius: 50%;
    border: 1.75px solid rgba(245, 158, 11, 0.20);
    border-top-color: #d97706;
    border-right-color: rgba(245, 158, 11, 0.55);
    box-shadow: 0 0 24px rgba(245, 158, 11, 0.10);
    animation: orbitCw 5.6s linear infinite;
  }
  .orbit-ring-outer::after {
    content: "";
    position: absolute;
    top: 11px;
    right: 17px;
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: linear-gradient(135deg, #f59e0b, #d97706);
    box-shadow: 0 0 10px rgba(245, 158, 11, 0.55);
  }
  .orbit-ring-inner {
    position: absolute;
    inset: 13px;
    border-radius: 50%;
    border: 1.5px dashed rgba(124, 58, 237, 0.28);
    border-bottom-color: #7c3aed;
    border-left-color: rgba(124, 58, 237, 0.55);
    animation: orbitCcw 4.2s linear infinite;
  }
  .orbit-ring-inner::after {
    content: "";
    position: absolute;
    bottom: 8px;
    left: 14px;
    width: 5.5px;
    height: 5.5px;
    border-radius: 50%;
    background: #7c3aed;
    box-shadow: 0 0 8px rgba(124, 58, 237, 0.45);
  }
  .emblem-shell {
    position: relative;
    z-index: 2;
    width: 98px;
    height: 98px;
    border-radius: 50%;
    background: #ffffff;
    padding: 6px;
    border: 2px solid rgba(245, 158, 11, 0.42);
    box-shadow:
      0 10px 26px rgba(15, 23, 42, 0.08),
      0 0 0 5px rgba(255, 251, 235, 0.85);
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .emblem-img {
    width: 100%;
    height: 100%;
    border-radius: 50%;
    object-fit: contain;
    display: block;
  }
  .emblem-fallback {
    font-size: 26px;
    font-weight: 900;
    color: #d97706;
  }
  .badge-pill {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 4px 12px;
    border-radius: 999px;
    background: linear-gradient(90deg, rgba(254, 243, 199, 0.75), rgba(243, 232, 255, 0.70));
    border: 1px solid rgba(245, 158, 11, 0.28);
    color: #92400e;
    font-size: 11px;
    font-weight: 800;
    margin-bottom: 10px;
  }
  .badge-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: #10b981;
    box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.18);
  }
  h1 {
    margin: 0 0 7px;
    font-size: 21px;
    font-weight: 900;
    letter-spacing: -0.2px;
    color: #0f172a;
  }
  .status {
    margin: 0 0 6px;
    font-size: 13.5px;
    font-weight: 700;
    color: #334155;
    line-height: 1.55;
  }
  .sub {
    margin: 0;
    font-size: 11.5px;
    font-weight: 600;
    color: #64748b;
  }
  .actions {
    margin-top: 18px;
    display: ${showSkipImmediately ? 'flex' : 'none'};
    gap: 8px;
    justify-content: center;
    flex-wrap: wrap;
  }
  .actions.visible { display: flex; }
  button {
    border: 1px solid rgba(203, 213, 225, 0.9);
    border-radius: 12px;
    padding: 8px 16px;
    font-family: inherit;
    font-weight: 800;
    font-size: 12px;
    cursor: pointer;
    transition: all 0.18s ease;
  }
  .btn-primary {
    background: linear-gradient(135deg, #f59e0b, #d97706);
    border-color: rgba(217, 119, 6, 0.4);
    color: #ffffff;
    box-shadow: 0 6px 16px -4px rgba(217, 119, 6, 0.35);
  }
  .btn-primary:hover { filter: brightness(1.04); }
  .btn-ghost {
    background: #ffffff;
    color: #334155;
  }
  .btn-ghost:hover {
    background: #f8fafc;
    border-color: #94a3b8;
  }
  @keyframes orbitCw { to { transform: rotate(360deg); } }
  @keyframes orbitCcw { to { transform: rotate(-360deg); } }
</style></head><body>
  <div class="pearl-card">
    <div class="orbital-stage">
      <div class="orbit-ring-outer"></div>
      <div class="orbit-ring-inner"></div>
      <div class="emblem-shell">
        <img class="emblem-img" src="${logoUri}" alt="ختم النجاح للتدريب والاستشارات">
      </div>
    </div>
    <div class="badge-pill"><span class="badge-dot"></span><span>بيئة النجاح الذكية • LAN + Cloud</span></div>
    <h1>النجاح للتدريب والاستشارات</h1>
    <p class="status" id="splashStatus">${safeStatus}</p>
    <p class="sub">${safeSub}</p>
    <div class="actions" id="splashActions">
      ${safeCloudUrl ? `<button class="btn-primary" onclick="window.location.replace('${safeCloudUrl}')">المتابعة فورا للمنصة ←</button>` : ''}
      <button class="btn-ghost" onclick="window.nagahDesktop?.switchMode('hybrid')">تحديث الاتصال المحلي</button>
    </div>
  </div>
  <script>
    (function(){
      var actionsEl = document.getElementById('splashActions');
      ${!showSkipImmediately ? `setTimeout(function(){ if (actionsEl) actionsEl.classList.add('visible'); }, 2200);` : ''}
      var localTarget = '${safeLocalUrl}';
      var portNum = ${Number(port) || 3000};
      if (localTarget) {
        var poll = setInterval(function(){
          fetch('http://127.0.0.1:' + portNum + '/api/health', { cache: 'no-store' })
            .then(function(r){
              if (r && r.ok) {
                clearInterval(poll);
                window.location.replace(localTarget);
              }
            })
            .catch(function(){});
        }, 450);
      }
    })();
  </script>
</body></html>`;
}

function showSplashScreen(statusText = 'جاري تهيئة منصة النجاح للتدريب والاستشارات...', opts = {}) {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  const html = buildPearlSplashHtml({ statusText, ...(opts || {}) });
  mainWindow.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`).catch(() => {});
}

let mainWindow = null;
let settingsWindow = null;
let bubbleWindow = null;
let overlayWindow = null;
let activeOverlayMode = 'none';
let laserPollTimer = null;
let lanIpWatcherTimer = null;
let updateCheckIntervalTimer = null;
let serverProcess = null;
let serverReady = false;
let lastServerError = '';
let lastBlurSyncFlushMs = 0;
let isQuittingAfterSync = false;
let forceExitSafetyTimer = null;

function flushLocalServerSync(reason = 'lifecycle', timeoutMs = 2500) {
  return new Promise((resolve) => {
    const cfg = readConfig();
    const port = cfg.port || DEFAULT_PORT;
    const payload = JSON.stringify({ reason, timeoutMs: Math.max(500, timeoutMs - 250) });
    let settled = false;
    const done = (ok) => {
      if (settled) return;
      settled = true;
      resolve(ok);
    };
    const timer = setTimeout(() => done(false), timeoutMs);
    try {
      const req = http.request(
        {
          hostname: '127.0.0.1',
          port,
          path: '/api/sync/flush',
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Content-Length': Buffer.byteLength(payload)
          },
          timeout: timeoutMs
        },
        (res) => {
          res.resume();
          clearTimeout(timer);
          done(res.statusCode >= 200 && res.statusCode < 300);
        }
      );
      req.on('error', () => {
        clearTimeout(timer);
        done(false);
      });
      req.on('timeout', () => {
        req.destroy();
        clearTimeout(timer);
        done(false);
      });
      req.write(payload);
      req.end();
    } catch {
      clearTimeout(timer);
      done(false);
    }
  });
}

function readConfig() {
  try {
    const file = CONFIG_FILE();
    if (fs.existsSync(file)) {
      const parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
      const rawMode = parsed.mode;
      const validMode = rawMode === 'cloud' || rawMode === 'local' || rawMode === 'hybrid' ? rawMode : 'hybrid';
      return {
        defaultView: 'admin', // 'admin' (full platform) | 'trainer_portal' | 'kiosk'
        port: DEFAULT_PORT,
        autoCheckUpdates: true,
        showFloatingOrb: true,
        settingsPin: '2026',
        ...parsed,
        port: sanitizePort(parsed.port),
        showFloatingOrb: parsed.showFloatingOrb !== false,
        mode: validMode, // 'hybrid' (LAN + Cloud sync) | 'local' (LAN only) | 'cloud' (Vercel remote)
        cloudUrl:
          parsed.cloudUrl && String(parsed.cloudUrl).trim() && !isDeadEphemeralUrl(parsed.cloudUrl)
            ? String(parsed.cloudUrl).trim()
            : DEFAULT_CLOUD_URL,
        settingsPin: parsed.settingsPin && String(parsed.settingsPin).trim() ? String(parsed.settingsPin).trim() : '2026'
      };
    }
  } catch {
    // ignore corrupt config
  }
  return {
    mode: 'hybrid',
    defaultView: 'admin',
    port: DEFAULT_PORT,
    cloudUrl: DEFAULT_CLOUD_URL,
    autoCheckUpdates: true,
    showFloatingOrb: true,
    settingsPin: '2026'
  };
}

function writeConfig(patch) {
  const safePatch = { ...(patch || {}) };
  if (safePatch.port !== undefined) safePatch.port = sanitizePort(safePatch.port);
  const next = { ...readConfig(), ...safePatch };
  const target = CONFIG_FILE();
  const tmp = `${target}.tmp`;
  try {
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(tmp, JSON.stringify(next, null, 2), 'utf8');
    fs.renameSync(tmp, target);
  } catch (err) {
    try {
      fs.writeFileSync(target, JSON.stringify(next, null, 2), 'utf8');
    } catch {}
    console.error('[NagahDesktop] Failed to save config:', err);
  }
  return next;
}

async function clearAppCacheSafely({ reload = false } = {}) {
  try {
    const ses = session.defaultSession;
    if (ses) {
      await ses.clearCache();
      await ses.clearStorageData({
        storages: ['serviceworkers', 'cachestorage']
      });
    }
  } catch (err) {
    console.warn('[NagahDesktop] Cache clear warning:', err?.message || err);
  }
  if (reload && mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.reloadIgnoringCache();
  }
  return { ok: true };
}

function getLanIps() {
  const interfaces = os.networkInterfaces();
  const ips = [];
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name] || []) {
      if (iface.family === 'IPv4' && !iface.internal) {
        ips.push(iface.address);
      }
    }
  }
  return ips;
}

function getRuntimeDir() {
  try {
    const hotDir = hotUpdater.getActiveHotRuntimeDir(app.getPath('userData'), app.getVersion());
    if (hotDir) return hotDir;
  } catch {}
  const packagedPath = path.join(process.resourcesPath, 'server-runtime');
  if (fs.existsSync(path.join(packagedPath, 'server.cjs'))) return packagedPath;
  const devRuntimePath = path.join(__dirname, 'server-runtime');
  if (fs.existsSync(path.join(devRuntimePath, 'server.cjs'))) return devRuntimePath;
  const rootFallback = path.join(__dirname, '..');
  if (fs.existsSync(path.join(rootFallback, 'server.cjs'))) return rootFallback;
  return null;
}

function isVercelPausedText(body) {
  const s = String(body || '').toLowerCase();
  return (
    s.includes('this deployment is temporarily paused') ||
    s.includes('deployment_paused') ||
    s.includes('deployment is paused') ||
    s.includes('temporarily paused')
  );
}

function probeUrlHealth(baseUrl, timeoutMs = 2000) {
  return new Promise((resolve) => {
    const clean = String(baseUrl || '').trim().replace(/\/+$/, '');
    if (!clean || isDeadEphemeralUrl(clean)) return resolve(false);
    let parsed;
    try {
      parsed = new URL(`${clean}/api/health`);
    } catch {
      return resolve(false);
    }
    const client = parsed.protocol === 'https:' ? https : http;
    const req = client.get(parsed, { timeout: timeoutMs }, (res) => {
      if (res.statusCode < 200 || res.statusCode >= 400) {
        res.resume();
        return resolve(false);
      }
      let chunkBuf = '';
      res.on('data', (chunk) => {
        if (chunkBuf.length < 4096) chunkBuf += chunk.toString('utf8');
      });
      res.on('end', () => {
        if (isVercelPausedText(chunkBuf)) {
          return resolve(false);
        }
        resolve(true);
      });
    });
    req.on('error', () => resolve(false));
    req.on('timeout', () => {
      req.destroy();
      resolve(false);
    });
  });
}

function checkHealth(port, timeoutMs = 650) {
  return probeUrlHealth(`http://127.0.0.1:${port}`, timeoutMs);
}

async function discoverExistingLocalOrLanServer(port, timeoutMs = 500) {
  // Fast loopback short-circuit (<50ms when local server is already warm)
  if (await probeUrlHealth(`http://127.0.0.1:${port}`, Math.min(380, timeoutMs))) {
    return `http://127.0.0.1:${port}`;
  }
  const hubState = readHubState();
  const candidates = [];
  const seen = new Set([`http://127.0.0.1:${port}`]);
  const add = (u) => {
    const clean = String(u || '').trim().replace(/\/+$/, '');
    if (!clean || seen.has(clean) || isDeadEphemeralUrl(clean)) return;
    seen.add(clean);
    candidates.push(clean);
  };
  if (hubState.lastWorkingServerUrl && !hubState.lastWorkingServerUrl.startsWith('https://')) {
    add(hubState.lastWorkingServerUrl);
  }
  add(`http://localhost:${port}`);
  for (const ip of getLanIps()) {
    add(`http://${ip}:${port}`);
  }
  if (candidates.length === 0) return null;

  // Probe remaining LAN candidates in parallel so multi-adapter PCs never stall startup
  const results = await Promise.all(
    candidates.map(async (url) => ((await probeUrlHealth(url, timeoutMs)) ? url : null))
  );
  return results.find(Boolean) || null;
}

async function waitForServer(port, timeoutMs = 60000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (await checkHealth(port, 550)) return true;
    if (!serverProcess) return false;
    await new Promise((r) => setTimeout(r, 120));
  }
  return false;
}

function stopLocalServer(portOverride) {
  const targetPort = sanitizePort(portOverride || readConfig().port || DEFAULT_PORT);
  if (serverProcess) {
    const proc = serverProcess;
    const pid = proc.pid;
    serverProcess = null;
    try {
      proc.kill('SIGTERM');
    } catch {
      // ignore
    }
    // On Windows, SIGTERM alone can leave orphan Node child processes holding port 3000
    if (process.platform === 'win32' && isSafePid(pid)) {
      try {
        execSync(`taskkill /PID ${Math.floor(Number(pid))} /T /F`, {
          stdio: 'ignore',
          timeout: 1500,
          windowsHide: true
        });
      } catch {
        // Already exited
      }
    }
  }
  // Extra Windows guard: if a reused/orphan local server process is still listening on targetPort, release it cleanly
  if (process.platform === 'win32' && targetPort >= 1024 && targetPort <= 65535) {
    try {
      const out = execSync(`netstat -ano -p tcp | findstr :${targetPort}`, {
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore'],
        timeout: 1200,
        windowsHide: true
      });
      const pids = new Set();
      for (const line of String(out || '').split(/\r?\n/)) {
        if (!/LISTENING/i.test(line)) continue;
        const parts = line.trim().split(/\s+/);
        const foundPid = Number(parts[parts.length - 1]);
        if (isSafePid(foundPid)) {
          pids.add(Math.floor(foundPid));
        }
      }
      for (const orphanPid of pids) {
        if (!isSafePid(orphanPid)) continue;
        try {
          execSync(`taskkill /PID ${orphanPid} /T /F`, {
            stdio: 'ignore',
            timeout: 1000,
            windowsHide: true
          });
        } catch {}
      }
    } catch {}
  }
  serverReady = false;
  startLocalServerPromise = null;
}

let startLocalServerPromise = null;

function unwrapBackupEnvelope(obj) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return null;
  if (obj.backupData && typeof obj.backupData === 'object' && !Array.isArray(obj.backupData)) {
    return obj.backupData;
  }
  if (obj.snapshotData && typeof obj.snapshotData === 'object' && !Array.isArray(obj.snapshotData)) {
    return obj.snapshotData;
  }
  if (
    obj.data &&
    typeof obj.data === 'object' &&
    !Array.isArray(obj.data) &&
    (Array.isArray(obj.data.trainees) || Array.isArray(obj.data.users) || Array.isArray(obj.data.courses))
  ) {
    return obj.data;
  }
  return obj;
}

function isMinimalDesktopSeed(data) {
  if (!data || typeof data !== 'object') return true;
  const trainees = Array.isArray(data.trainees) ? data.trainees.length : 0;
  const payments = Array.isArray(data.payments) ? data.payments.length : 0;
  const examResults = Array.isArray(data.examResults) ? data.examResults.length : 0;
  return trainees <= 5 && payments <= 2 && examResults <= 2;
}

function scoreDesktopDataset(data, filePath) {
  const trainees = Array.isArray(data?.trainees) ? data.trainees.length : 0;
  const payments = Array.isArray(data?.payments) ? data.payments.length : 0;
  const examResults = Array.isArray(data?.examResults) ? data.examResults.length : 0;
  const exams = Array.isArray(data?.exams) ? data.exams.length : 0;
  const groups = Array.isArray(data?.groups) ? data.groups.length : 0;
  const richness = trainees * 20 + payments * 10 + examResults * 8 + exams * 6 + groups * 4;
  let updatedAtMs = 0;
  for (const val of [data?.settings?._lastDbUpdatedAt, data?.settings?._lastRestoredAt, data?.updatedAt, data?.savedAt]) {
    if (!val) continue;
    const n = typeof val === 'number' ? val : Date.parse(String(val));
    if (Number.isFinite(n) && n > updatedAtMs) updatedAtMs = n;
  }
  try {
    const mt = fs.statSync(filePath).mtimeMs;
    if (mt > updatedAtMs) updatedAtMs = mt;
  } catch {}
  return { richness, updatedAtMs };
}

function recoverBestExistingLocalDataIntoDir(targetDataDir) {
  try {
    const targetDbFile = path.join(targetDataDir, 'database.json');
    if (fs.existsSync(targetDbFile)) {
      try {
        const curRaw = fs.readFileSync(targetDbFile, 'utf8').replace(/^\uFEFF/, '').trim();
        if (curRaw.length > 10) {
          const curParsed = unwrapBackupEnvelope(JSON.parse(curRaw));
          if (curParsed && !isMinimalDesktopSeed(curParsed)) {
            return false; // Target already has real populated data — leave untouched
          }
        }
      } catch {}
    }

    const home = os.homedir();
    const appData = process.env.APPDATA || path.join(home, 'AppData', 'Roaming');
    const localAppData = process.env.LOCALAPPDATA || path.join(home, 'AppData', 'Local');
    let docsDir = '';
    try { docsDir = app.getPath('documents'); } catch { docsDir = path.join(home, 'Documents'); }

    const candidateFiles = [];
    const seen = new Set();
    const pushFile = (p) => {
      if (!p) return;
      try {
        const resolved = path.resolve(p);
        if (resolved.toLowerCase() === path.resolve(targetDbFile).toLowerCase()) return;
        if (seen.has(resolved.toLowerCase())) return;
        seen.add(resolved.toLowerCase());
        candidateFiles.push(resolved);
      } catch {}
    };

    pushFile(path.join(targetDataDir, 'database.backup.json'));
    const targetBackups = path.join(targetDataDir, 'backups');
    if (fs.existsSync(targetBackups)) {
      try {
        for (const f of fs.readdirSync(targetBackups).filter((x) => x.endsWith('.json')).sort().reverse().slice(0, 5)) {
          pushFile(path.join(targetBackups, f));
        }
      } catch {}
    }

    const candidateDirs = [
      DEFAULT_DATA_DIR(),
      path.join(appData, 'Nagah', 'nagah-data'),
      path.join(appData, 'nagah-desktop', 'nagah-data'),
      path.join(appData, 'nagah-management-system', 'nagah-data'),
      path.join(localAppData, 'NagahLab', 'data'),
      path.join(docsDir, 'Nagah-Data'),
      path.join(docsDir, 'NAGAH'),
      path.join(home, 'Documents', 'Nagah-Data'),
      path.join(home, 'Documents', 'NAGAH'),
      'C:\\Nagah_Local_Storage',
      'H:\\منصة\\NAGAH',
      'H:\\NAGAH',
      'D:\\NAGAH',
      'E:\\NAGAH',
      'F:\\NAGAH'
    ];

    for (const dir of candidateDirs) {
      if (!dir) continue;
      pushFile(path.join(dir, 'database.json'));
      pushFile(path.join(dir, 'database.backup.json'));
      pushFile(path.join(dir, 'Nagah_MS_Fixed_Backup.json'));
    }

    let best = null;
    for (const fp of candidateFiles) {
      try {
        if (!fs.existsSync(fp)) continue;
        const raw = fs.readFileSync(fp, 'utf8').replace(/^\uFEFF/, '').trim();
        if (raw.length <= 10) continue;
        const data = unwrapBackupEnvelope(JSON.parse(raw));
        if (!data || isMinimalDesktopSeed(data)) continue;
        const sc = scoreDesktopDataset(data, fp);
        if (!best) {
          best = { filePath: fp, data, ...sc };
          continue;
        }
        const maxR = Math.max(best.richness, sc.richness, 1);
        const diff = Math.abs(best.richness - sc.richness) / maxR;
        if ((diff <= 0.1 && sc.updatedAtMs > best.updatedAtMs + 2000) || (diff > 0.1 && sc.richness > best.richness)) {
          best = { filePath: fp, data, ...sc };
        }
      } catch {}
    }

    if (!best) return false;

    fs.mkdirSync(targetDataDir, { recursive: true });
    const tmpDb = `${targetDbFile}.${process.pid}.seed.tmp`;
    fs.writeFileSync(tmpDb, JSON.stringify(best.data), 'utf8');
    fs.renameSync(tmpDb, targetDbFile);
    if (Array.isArray(best.data.trainees) && best.data.trainees.length > 5) {
      const vaultFile = path.join(targetDataDir, 'trainees_vault.json');
      const tmpVault = `${vaultFile}.${process.pid}.seed.tmp`;
      fs.writeFileSync(tmpVault, JSON.stringify(best.data.trainees), 'utf8');
      fs.renameSync(tmpVault, vaultFile);
    }
    console.log(`[NagahDesktop] Recovered real dataset (${best.data.trainees?.length || 0} trainees) from ${best.filePath} -> ${targetDataDir}`);
    return true;
  } catch (err) {
    console.warn('[NagahDesktop] Pre-boot local vault recovery warning:', err?.message || err);
    return false;
  }
}

async function startLocalServer(port) {
  if (await checkHealth(port)) {
    serverReady = true;
    return { ok: true, reused: true };
  }
  if (startLocalServerPromise) {
    return startLocalServerPromise;
  }
  startLocalServerPromise = (async () => {
    const runtimeDir = getRuntimeDir();
    if (!runtimeDir) {
      return { ok: false, error: 'لم يتم العثور على ملفات السيرفر المحلي (server.cjs).' };
    }

  stopLocalServer();
  const dataPath = DATA_DIR();
  fs.mkdirSync(dataPath, { recursive: true });
  recoverBestExistingLocalDataIntoDir(dataPath);

  // Link runtimeDir/data -> configured data folder so local data persists across auto-updates
  const runtimeDataLink = path.join(runtimeDir, 'data');
  try {
    let linkStat = null;
    try { linkStat = fs.lstatSync(runtimeDataLink); } catch {}
    if (!linkStat) {
      fs.symlinkSync(dataPath, runtimeDataLink, process.platform === 'win32' ? 'junction' : 'dir');
    } else if (linkStat.isSymbolicLink()) {
      let currentTarget = '';
      try { currentTarget = path.resolve(fs.readlinkSync(runtimeDataLink)); } catch {}
      const wantedTarget = path.resolve(dataPath);
      if (currentTarget.toLowerCase() !== wantedTarget.toLowerCase()) {
        // If the chosen new folder is empty, seed it from the old linked folder (non-destructive, old folder untouched)
        try {
          const newHasEntries = fs.existsSync(wantedTarget) && fs.readdirSync(wantedTarget).length > 0;
          if (!newHasEntries && currentTarget && fs.existsSync(currentTarget)) {
            copyDirIfMissingSafe(currentTarget, wantedTarget);
          }
        } catch {}
        try { fs.unlinkSync(runtimeDataLink); } catch {}
        fs.symlinkSync(wantedTarget, runtimeDataLink, process.platform === 'win32' ? 'junction' : 'dir');
      }
    } else {
      const existing = fs.readdirSync(dataPath);
      if (existing.length === 0) {
        fs.cpSync(runtimeDataLink, dataPath, { recursive: true });
      }
      fs.renameSync(runtimeDataLink, `${runtimeDataLink}.seed-${Date.now()}`);
      fs.symlinkSync(dataPath, runtimeDataLink, process.platform === 'win32' ? 'junction' : 'dir');
    }
  } catch (err) {
    console.warn('[NagahDesktop] Data dir link fallback:', err?.message || err);
  }

  lastServerError = '';
  const activeCfg = readConfig();
  const detectedLanIps = getLanIps();
  const detectedLanUrl = detectedLanIps.length > 0 ? `http://${detectedLanIps[0]}:${port}` : '';
  // Always keep Local-First primary: live lab telemetry (heartbeats, screen share, quick questions, wheel)
  // runs 100% on local LAN + WebSockets (ZERO Firestore reads/writes) so lab sessions never burn daily quota.
  // Regular DB saves (exam results, grades, attendance, students) still sync in compact deltas unless paused.
  const pauseExternalCloudSync = Boolean(activeCfg.pauseExternalCloudSync);
  const hybridSyncFlag = activeCfg.mode === 'cloud_relay' && !pauseExternalCloudSync ? '1' : '0';
  serverProcess = spawn(process.execPath, [path.join(runtimeDir, 'server.cjs')], {
    cwd: runtimeDir,
    windowsHide: true,
    env: {
      ...process.env,
      ELECTRON_RUN_AS_NODE: '1',
      NODE_ENV: 'production',
      HOST: '0.0.0.0',
      PORT: String(port),
      DEFAULT_APP_PORT: String(port),
      NAGAH_LOCAL_DATA_DIR: dataPath,
      NAGAH_HYBRID_SYNC: hybridSyncFlag,
      NAGAH_PAUSE_EXTERNAL_CLOUD_SYNC: pauseExternalCloudSync ? '1' : '0',
      ...(detectedLanUrl ? { NAGAH_LOCAL_LAN_URL: detectedLanUrl } : {}),
      NAGAH_CLOUD_URL: normalizeUrl(activeCfg.cloudUrl || DEFAULT_CLOUD_URL)
    },
    stdio: ['ignore', 'pipe', 'pipe']
  });

  let resolveStdoutReady = null;
  const stdoutReadyPromise = new Promise((resolve) => {
    resolveStdoutReady = resolve;
  });

  serverProcess.stdout?.on('data', (d) => {
    const line = d.toString().trim();
    console.log('[LocalServer]', line);
    if (resolveStdoutReady && /running on port/i.test(line)) {
      const fn = resolveStdoutReady;
      resolveStdoutReady = null;
      checkHealth(port, 450).then((healthy) => {
        if (healthy) fn(true);
      });
    }
  });
  serverProcess.stderr?.on('data', (d) => {
    const txt = d.toString().trim();
    if (txt) lastServerError = txt.slice(0, 300);
    console.error('[LocalServer ERR]', txt);
  });
  serverProcess.on('exit', (code) => {
    console.log(`[LocalServer] exited with code ${code}`);
    serverReady = false;
    serverProcess = null;
    if (resolveStdoutReady) {
      const fn = resolveStdoutReady;
      resolveStdoutReady = null;
      fn(false);
    }
  });

    const ok = await Promise.race([waitForServer(port, 60000), stdoutReadyPromise]);
    serverReady = ok;
    return ok
      ? { ok: true }
      : {
          ok: false,
          error: lastServerError
            ? `تعذر تشغيل السيرفر المحلي: ${lastServerError}`
            : 'السيرفر المحلي يستغرق وقتاً أطول من المعتاد للتشغيل.'
        };
  })().finally(() => {
    startLocalServerPromise = null;
  });
  return startLocalServerPromise;
}

function normalizeUrl(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  if (/^https?:\/\//i.test(s)) return s;
  return `https://${s}`;
}

function buildViewUrl(baseUrl, defaultView) {
  const clean = baseUrl.replace(/\/$/, '');
  if (defaultView === 'trainer_portal') return `${clean}/?view=trainer_portal`;
  if (defaultView === 'kiosk') return `${clean}/lab`;
  return `${clean}/`;
}

async function navigateToActiveMode() {
  if (!mainWindow) return;
  const cfg = readConfig();
  const rawCloud = normalizeUrl(cfg.cloudUrl || DEFAULT_CLOUD_URL);
  const cloudTarget = isDeadEphemeralUrl(rawCloud) ? DEFAULT_CLOUD_URL : rawCloud;
  const port = cfg.port || DEFAULT_PORT;

  const localBase = `http://127.0.0.1:${port}`;
  const localViewUrl = buildViewUrl(localBase, cfg.defaultView);
  const cloudViewUrl = buildViewUrl(cloudTarget || DEFAULT_CLOUD_URL, cfg.defaultView);

  // LOCAL-FIRST BOOT PRIORITY (Desktop & Lab PCs):
  // 1) Fast parallel probe (<450ms): if local/LAN server on port 3000 is already warm, enter immediately!
  const existingLocal = await discoverExistingLocalOrLanServer(port, 450);
  if (existingLocal && cfg.mode !== 'cloud') {
    serverReady = true;
    writeHubState({ lastWorkingServerUrl: existingLocal, lastWorkingChannel: 'local' });
    await mainWindow.loadURL(buildViewUrl(existingLocal, cfg.defaultView));
    return;
  }

  // 2) Even in 'cloud' mode, start local LAN server in background and verify cloud isn't paused/5xx
  if (cfg.mode === 'cloud' && !cfg.pauseExternalCloudSync) {
    startLocalServer(port).catch(() => {});
    showSplashScreen('جاري التحقق من الخادم السحابي وتجهيز المحلي...', {
      subStatusText: 'يتم تجهيز التشغيل المحلي التلقائي كبديل فوري عند توقف السحابة',
      port,
      targetLocalUrl: localViewUrl,
      fallbackCloudUrl: ''
    });
    const cloudCandidates = [];
    const seenCloud = new Set();
    const pushCloud = (u) => {
      const cleanU = String(u || '').trim().replace(/\/+$/, '');
      if (!cleanU || isDeadEphemeralUrl(cleanU) || seenCloud.has(cleanU)) return;
      seenCloud.add(cleanU);
      cloudCandidates.push(cleanU);
    };
    if (cloudTarget && cloudTarget !== DEFAULT_CLOUD_URL) pushCloud(cloudTarget);
    pushCloud(DEFAULT_CLOUD_URL);
    for (const candidate of cloudCandidates) {
      const cloudReachable = await probeUrlHealth(candidate, 1800);
      if (cloudReachable) {
        writeHubState({ lastWorkingServerUrl: candidate, lastWorkingChannel: 'cloud' });
        await mainWindow.loadURL(buildViewUrl(candidate, cfg.defaultView));
        return;
      }
    }
    // Cloud paused / unreachable -> fall through immediately to Localhost / LAN server!
  }

  const isHybrid = cfg.mode !== 'local' && !cfg.pauseExternalCloudSync;
  showSplashScreen(
    isHybrid
      ? 'جاري تشغيل السيرفر المحلي (أولوية التشغيل المحلي + المزامنة)...'
      : 'جاري تشغيل السيرفر المحلي (LAN + الخزنة المحلية)...',
    {
      subStatusText: isHybrid
        ? 'تحميل فوري من القاعدة المحلية مع مزامنة تفاضلية بالخلفية'
        : 'تشغيل محلي فائق السرعة بدون استهلاك حصة السحابة',
      port,
      targetLocalUrl: localViewUrl,
      fallbackCloudUrl: ''
    }
  );

  // Kick off local LAN server with a snappy 4s initial race before showing live progress/actions,
  // while keeping background polling active so slower Windows PCs still enter local LAN cleanly!
  const bootPromise = startLocalServer(port);
  bootPromise.catch(() => {});
  const fastBootResult = await Promise.race([
    bootPromise,
    new Promise((resolve) => setTimeout(() => resolve({ timedOut: true }), 4000))
  ]);

  if ((fastBootResult && fastBootResult.ok) || (await checkHealth(port, 500))) {
    serverReady = true;
    writeHubState({ lastWorkingServerUrl: localBase, lastWorkingChannel: 'local' });
    if (mainWindow && !mainWindow.isDestroyed()) {
      await mainWindow.loadURL(localViewUrl);
    }
    return;
  }

  // Only fall back to external Cloud if local server genuinely exited/failed (NOT while still booting!)
  const localServerFailedHard = Boolean(fastBootResult && !fastBootResult.timedOut && fastBootResult.ok === false && !serverProcess);
  if (isHybrid && localServerFailedHard && (await probeUrlHealth(cloudTarget || DEFAULT_CLOUD_URL, 1500))) {
    const targetCloud = cloudTarget || DEFAULT_CLOUD_URL;
    writeHubState({ lastWorkingServerUrl: targetCloud, lastWorkingChannel: 'cloud' });
    if (mainWindow && !mainWindow.isDestroyed()) {
      await mainWindow.loadURL(buildViewUrl(targetCloud, cfg.defaultView));
    }
    return;
  }

  // Keep Pearl splash live with 450ms local /api/health polling so it enters the local LAN app automatically as soon as server.cjs binds
  const safeErr =
    fastBootResult && !fastBootResult.timedOut && fastBootResult.error
      ? String(fastBootResult.error)
      : 'يتم استكمال تهيئة السيرفر المحلي للمعمل... سيدخل التطبيق تلقائياً خلال لحظات.';
  showSplashScreen(safeErr, {
    subStatusText: 'التشغيل المحلي للمعمل (منفذ 3000) قيد التجهيز الآلي',
    port,
    targetLocalUrl: localViewUrl,
    fallbackCloudUrl: isHybrid ? cloudViewUrl : '',
    showSkipImmediately: true
  });
}

function openSettingsWindow() {
  if (settingsWindow && !settingsWindow.isDestroyed()) {
    settingsWindow.focus();
    return;
  }
  const appIcon = getAppIconImage();
  settingsWindow = new BrowserWindow({
    width: 560,
    height: 680,
    resizable: false,
    title: 'النجاح للتدريب والاستشارات - إعدادات التطبيق (محمية)',
    icon: appIcon || getAppIconPath(),
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });
  if (appIcon && typeof settingsWindow.setIcon === 'function') {
    try { settingsWindow.setIcon(appIcon); } catch {}
  }
  settingsWindow.setMenuBarVisibility(false);
  settingsWindow.loadFile(path.join(__dirname, 'settings.html'));
  settingsWindow.on('closed', () => {
    settingsWindow = null;
  });
}

function buildAppMenu() {
  // Hide the native top menu bar completely; all controls live in the sleek auto-hiding top hover bar
  Menu.setApplicationMenu(null);
}

function injectAutoHideHoverBar() {
  // Compact Top-Left Global Utility Toolbox on hover ONLY (ZERO full-width white/translucent top strip!)
  if (!mainWindow || mainWindow.isDestroyed()) return;
  const appVer = app.getVersion();
  const cfg = readConfig();
  const modeBadge = cfg.pauseExternalCloudSync
    ? 'محلي (مزامنة متوقفة)'
    : cfg.mode === 'local'
      ? 'محلي LAN'
      : 'محلي + سحابي';
  const toolboxScript = `
  (function() {
    var oldBar = document.getElementById('nagah-desktop-hover-bar');
    if (oldBar && oldBar.parentNode) oldBar.parentNode.removeChild(oldBar);
    var host = document.getElementById('nagah-desktop-hover-host');
    if (host && host.parentNode) host.parentNode.removeChild(host);

    host = document.createElement('div');
    host.id = 'nagah-desktop-hover-host';
    host.style.cssText = 'position:fixed;top:0;left:0;z-index:2147483640;pointer-events:none;';
    var shadow = host.attachShadow({ mode: 'open' });
    shadow.innerHTML = \`
      <style>
        .trigger {
          position: fixed;
          top: 0;
          left: 0;
          width: 240px;
          height: 10px;
          pointer-events: auto;
          background: transparent;
        }
        .pill {
          position: fixed;
          top: 8px;
          left: 10px;
          display: inline-flex;
          align-items: center;
          gap: 5px;
          padding: 4px 8px;
          border-radius: 14px;
          background: rgba(255, 255, 255, 0.97);
          border: 1px solid rgba(203, 213, 225, 0.95);
          box-shadow: 0 8px 20px rgba(15, 23, 42, 0.14);
          font-family: "Segoe UI", Tahoma, sans-serif;
          font-size: 11px;
          color: #0f172a;
          direction: ltr;
          pointer-events: auto;
          opacity: 0;
          transform: translateY(-110%);
          transition: opacity 0.18s ease, transform 0.2s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .pill.visible {
          opacity: 1;
          transform: translateY(0);
        }
        .btn {
          width: 26px;
          height: 26px;
          border: 1px solid transparent;
          border-radius: 8px;
          background: #f8fafc;
          color: #334155;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          font-size: 12px;
          font-weight: 700;
          transition: all 0.14s ease;
          padding: 0;
        }
        .btn:hover { background: #e2e8f0; color: #0f172a; }
        .btn-close:hover { background: #ef4444; color: #ffffff; }
        .btn-update {
          width: auto;
          padding: 0 8px;
          gap: 4px;
          background: #fffbeb;
          border-color: rgba(245, 158, 11, 0.4);
          color: #b45309;
          font-size: 10.5px;
        }
        .btn-update:hover { background: #fef3c7; }
        .status {
          padding: 2px 7px;
          border-radius: 999px;
          background: #f1f5f9;
          color: #475569;
          font-size: 10px;
          font-weight: 700;
          white-space: nowrap;
        }
      </style>
      <div class="trigger" id="trg"></div>
      <div class="pill" id="pill" role="toolbar" aria-label="أدوات نافذة النجاح">
        <button class="btn btn-close" id="bClose" title="إغلاق">✕</button>
        <button class="btn" id="bMax" title="تكبير / استعادة">▢</button>
        <button class="btn" id="bMin" title="تصغير للزر العائم">—</button>
        <button class="btn btn-update" id="bOrb" title="إظهار / إخفاء الزر العائم وأدوات الشرح (Ctrl+Alt+N)">✨ الزر العائم</button>
        <button class="btn" id="bRef" title="تحديث الصفحة">↻</button>
        <button class="btn btn-update" id="bUpd" title="فحص التحديثات">⟳ تحديث</button>
        <span class="status" id="stLabel">${modeBadge} • v${appVer}</span>
      </div>
    \`;
    document.documentElement.appendChild(host);

    var pill = shadow.getElementById('pill');
    var trg = shadow.getElementById('trg');
    var stLabel = shadow.getElementById('stLabel');
    var hideTimer = null;

    function showPill() {
      if (hideTimer) { clearTimeout(hideTimer); hideTimer = null; }
      pill.classList.add('visible');
    }
    function scheduleHide() {
      if (hideTimer) clearTimeout(hideTimer);
      hideTimer = setTimeout(function() { pill.classList.remove('visible'); }, 450);
    }

    trg.addEventListener('mouseenter', showPill);
    pill.addEventListener('mouseenter', showPill);
    pill.addEventListener('mouseleave', scheduleHide);

    shadow.getElementById('bClose').addEventListener('click', function() { window.nagahDesktop?.closeWindow?.(); });
    shadow.getElementById('bMax').addEventListener('click', function() { window.nagahDesktop?.toggleMaximizeWindow?.(); });
    shadow.getElementById('bMin').addEventListener('click', function() {
      if (window.nagahDesktop?.minimizeToFloatingToolbar) {
        window.nagahDesktop.minimizeToFloatingToolbar();
      } else {
        window.nagahDesktop?.minimizeWindow?.();
      }
    });
    shadow.getElementById('bOrb').addEventListener('click', function() {
      if (window.nagahDesktop?.toggleFloatingToolbar) {
        window.nagahDesktop.toggleFloatingToolbar();
      } else {
        window.nagahDesktop?.showFloatingToolbar?.();
      }
    });
    shadow.getElementById('bRef').addEventListener('click', function() { window.nagahDesktop?.reloadWindow?.(); });
    shadow.getElementById('bUpd').addEventListener('click', function() {
      if (stLabel) stLabel.textContent = 'جارٍ فحص التحديث...';
      window.nagahDesktop?.checkForUpdates?.();
    });

    window.addEventListener('nagah-update-progress', function(ev) {
      var d = ev && ev.detail;
      if (!d || !stLabel) return;
      if (d.updatePhase === 'downloading') {
        stLabel.textContent = 'تحديث ' + Math.round(d.downloadProgressPct || 0) + '%';
      } else if (d.updatePhase === 'ready_to_install' || d.updatePhase === 'ready' || d.updatePhase === 'installed') {
        stLabel.textContent = 'التحديث جاهز ✓';
      } else if (d.tooltipText) {
        stLabel.textContent = d.tooltipText.slice(0, 28);
      }
    });
  })();
  `;
  mainWindow.webContents.executeJavaScript(toolboxScript).catch(() => {});
}

function saveRollbackSnapshot(reason = 'pre-update') {
  try {
    const backupDir = path.join(app.getPath('userData'), 'rollback-backups');
    fs.mkdirSync(backupDir, { recursive: true });
    const cfg = readConfig();
    const snap = {
      reason,
      appVersion: app.getVersion(),
      createdAt: new Date().toISOString(),
      dataDir: DATA_DIR(),
      config: { ...cfg, settingsPin: undefined }
    };
    fs.writeFileSync(path.join(backupDir, 'pre-update-snapshot.json'), JSON.stringify(snap, null, 2), 'utf-8');
    writeConfig({ lastKnownGoodVersion: app.getVersion(), lastSnapshotAt: snap.createdAt });
    return snap;
  } catch (err) {
    console.warn('[RollbackSnapshot] failed:', err?.message || err);
    return null;
  }
}

let lastUpdateProgress = {
  updatePhase: 'idle',
  downloadProgressPct: 0,
  stagedVersion: null,
  tooltipText: '',
  bannerVisible: false
};

function emitUpdateProgress(patch) {
  lastUpdateProgress = {
    ...lastUpdateProgress,
    ...(patch || {})
  };
  if (mainWindow && !mainWindow.isDestroyed()) {
    try {
      mainWindow.webContents.send('nagah:update-progress', lastUpdateProgress);
    } catch {}
    try {
      const serialized = JSON.stringify(lastUpdateProgress);
      mainWindow.webContents
        .executeJavaScript(
          `window.dispatchEvent(new CustomEvent('nagah-update-progress', { detail: ${serialized} }));`
        )
        .catch(() => {});
    } catch {}
  }
  if (bubbleWindow && !bubbleWindow.isDestroyed()) {
    try {
      bubbleWindow.webContents.send('nagah:update-progress', lastUpdateProgress);
    } catch {}
  }
}

function compareSemverStr(a, b) {
  const pa = String(a || '0.0.0').split('.').map((n) => parseInt(n, 10) || 0);
  const pb = String(b || '0.0.0').split('.').map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < 3; i++) {
    if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) - (pb[i] || 0);
  }
  return 0;
}

function parseChangelogLines(raw) {
  if (Array.isArray(raw)) {
    return raw.map((line) => String(line || '').trim()).filter(Boolean);
  }
  if (typeof raw === 'string') {
    return raw
      .split(/\r?\n/)
      .map((line) => line.replace(/^[\s\-*•]+/, '').trim())
      .filter(Boolean)
      .slice(0, 12);
  }
  return [];
}

async function fetchRemoteVersionMetadata() {
  const cfg = readConfig();
  const rawBase = normalizeUrl(cfg.cloudUrl || DEFAULT_CLOUD_URL).replace(/\/$/, '');
  const base = isDeadEphemeralUrl(rawBase) ? DEFAULT_CLOUD_URL : rawBase;

  // 1) Primary check: GitHub Releases API (reads nagah-apps-manifest.json & Nagah-Setup-*.exe asset directly)
  try {
    const ghResp = await fetch('https://api.github.com/repos/m-bkeet/Nagah/releases/latest', {
      method: 'GET',
      headers: {
        Accept: 'application/vnd.github.v3+json',
        'User-Agent': 'Nagah-Desktop-Updater'
      },
      signal: AbortSignal.timeout(4500)
    });
    if (ghResp.ok) {
      const gh = await ghResp.json().catch(() => null);
      const assets = Array.isArray(gh?.assets) ? gh.assets : [];
      const manifestAsset = assets.find((a) => String(a?.name || '').toLowerCase() === 'nagah-apps-manifest.json');
      const exeAsset = assets.find((a) => /^Nagah-Setup-[\d.]+\.exe$/i.test(String(a?.name || '')));
      let manifestData = null;
      if (manifestAsset?.browser_download_url) {
        try {
          const mResp = await fetch(manifestAsset.browser_download_url, {
            method: 'GET',
            headers: { 'User-Agent': 'Nagah-Desktop-Updater' },
            signal: AbortSignal.timeout(3500)
          });
          if (mResp.ok) {
            manifestData = await mResp.json().catch(() => null);
          }
        } catch {}
      }

      const appMeta = manifestData?.apps?.nagah || null;
      const exeVerMatch = exeAsset?.name ? String(exeAsset.name).match(/^Nagah-Setup-([\d.]+)\.exe$/i) : null;
      const rawTag = String(gh?.tag_name || '').trim();
      const semverTag = /^v?\d+\.\d+\.\d+/i.test(rawTag) ? rawTag.replace(/^v/i, '') : '';
      const resolvedVersion = String(
        appMeta?.version ||
          manifestData?.versions?.nagah ||
          (exeVerMatch && exeVerMatch[1]) ||
          semverTag ||
          ''
      )
        .replace(/^v/i, '')
        .trim();

      if (resolvedVersion) {
        const changelog = parseChangelogLines(gh?.body);
        return {
          version: resolvedVersion,
          releasedAt: appMeta?.releasedAt || gh?.published_at || gh?.created_at || null,
          builtAt: appMeta?.releasedAt || manifestData?.releasedAt || gh?.published_at || null,
          changelog:
            changelog.length > 0
              ? changelog
              : ['إصدار رسمي جديد متاح عبر GitHub Releases للتثبيت التلقائي في الخلفية.'],
          releaseNotes: changelog.join('\n') || String(gh?.name || ''),
          downloadUrl: gh?.html_url || 'https://github.com/m-bkeet/Nagah/releases/latest',
          assetDownloadUrl: appMeta?.downloadUrl || exeAsset?.browser_download_url || null,
          assetFileName: appMeta?.fileName || exeAsset?.name || `Nagah-Setup-${resolvedVersion}.exe`,
          assetSha256: appMeta?.sha256 || null,
          assetSizeBytes: Number(appMeta?.sizeBytes || exeAsset?.size || 0) || 0,
          source: 'github-releases',
          preservePaths: ['data', 'backups', '.env']
        };
      }
    }
  } catch {}

  // 2) Secondary lightweight fallback: static /version.json
  try {
    const resp = await fetch(`${base}/version.json?ts=${Date.now()}`, {
      method: 'GET',
      cache: 'no-store',
      signal: AbortSignal.timeout(3500)
    });
    if (resp.ok) {
      const data = await resp.json().catch(() => null);
      if (data?.version) {
        const changelog = parseChangelogLines(data.changelog || data.releaseNotes || data.notes);
        return {
          version: String(data.version).replace(/^v/i, '').trim(),
          releasedAt: data.releasedAt || data.publishedAt || null,
          builtAt: data.builtAt || data.releasedAt || data.publishedAt || null,
          commitSha: data.commitSha || null,
          changelog,
          releaseNotes: changelog.join('\n') || String(data.releaseNotes || data.notes || ''),
          downloadUrl: data.downloadUrl || 'https://github.com/m-bkeet/Nagah/releases/latest',
          assetDownloadUrl: data.assetDownloadUrl || null,
          source: 'version-json',
          preservePaths: Array.isArray(data.preservePaths) ? data.preservePaths : ['data', 'backups', '.env']
        };
      }
    }
  } catch {}

  // 3) Legacy fallback: platform manifest endpoint
  try {
    const resp = await fetch(`${base}/api/lab-agents/manifest?app=nagah`, {
      method: 'GET',
      signal: AbortSignal.timeout(2500)
    });
    if (resp.ok) {
      const data = await resp.json().catch(() => null);
      if (data?.manifest?.version) {
        const changelog = parseChangelogLines(data.manifest.changelog || data.manifest.notes);
        return {
          version: String(data.manifest.version).replace(/^v/i, '').trim(),
          releasedAt: data.manifest.releasedAt || data.manifest.publishedAt || null,
          changelog,
          releaseNotes: changelog.join('\n') || String(data.manifest.notes || ''),
          downloadUrl: data.manifest.downloadUrl || 'https://github.com/m-bkeet/Nagah/releases/latest',
          assetDownloadUrl: data.manifest.downloadUrl || null,
          source: 'platform-manifest',
          preservePaths: ['data', 'backups', '.env']
        };
      }
    }
  } catch {}

  return null;
}

let userApprovedAutoInstall = false;
let backgroundDownloadInProgress = false;
let isInstallingUpdateRestart = false;
let stagedInstallerPath = null;
let stagedUpdaterReady = false;
let latestCachedUpdateMeta = null;

async function performFastUpdateRestart() {
  if (isInstallingUpdateRestart) return { ok: true, mode: 'already_restarting' };
  isInstallingUpdateRestart = true;
  const targetVer = latestCachedUpdateMeta?.version || lastUpdateProgress?.stagedVersion || '';
  emitUpdateProgress({
    updatePhase: 'installing',
    downloadProgressPct: 100,
    stagedVersion: targetVer || null,
    tooltipText: targetVer ? `جارٍ تثبيت v${targetVer} وإعادة الفتح...` : 'جارٍ تثبيت التحديث وإعادة الفتح...',
    bannerVisible: false
  });

  // Flush local writes quickly (max 500ms) so restart never hangs or blocks UI reopen
  try {
    if (serverReady) {
      await flushLocalServerSync('pre_update_restart', 500).catch(() => {});
    }
  } catch {}

  cleanupDesktopTimersAndProcesses();

  if (stagedInstallerPath && fs.existsSync(stagedInstallerPath)) {
    try {
      const child = spawn(stagedInstallerPath, ['/S', '--force-run'], {
        detached: true,
        stdio: 'ignore',
        windowsHide: true
      });
      child.unref();
      setTimeout(() => app.exit(0), 120);
      return { ok: true, mode: 'nsis_silent_relaunch' };
    } catch (err) {
      isInstallingUpdateRestart = false;
      console.warn('[AutoUpdater] fallback installer spawn failed:', err?.message || err);
      return { ok: false, error: String(err?.message || err) };
    }
  }

  if (autoUpdater && stagedUpdaterReady) {
    setTimeout(() => {
      try {
        autoUpdater.quitAndInstall(true, true);
      } catch (err) {
        isInstallingUpdateRestart = false;
        console.warn('[AutoUpdater] quitAndInstall failed:', err?.message || err);
      }
    }, 120);
    return { ok: true, mode: 'electron_updater_quit_and_install' };
  }

  isInstallingUpdateRestart = false;
  return { ok: false, error: 'لا يوجد تحديث مجهز للتثبيت بعد' };
}

async function downloadGitHubReleaseAssetInBackground(meta, autoRestartWhenDone = false) {
  const assetUrl = meta?.assetDownloadUrl;
  if (!assetUrl || !/^https?:\/\//i.test(assetUrl)) {
    throw new Error('لا يوجد رابط ملف تثبيت مباشر في GitHub Releases');
  }
  const updatesDir = path.join(app.getPath('temp'), 'nagah-updates');
  fs.mkdirSync(updatesDir, { recursive: true });
  const fileName = String(meta.assetFileName || `Nagah-Setup-${meta.version || 'latest'}.exe`).replace(/[^\w.-]/g, '_');
  const finalPath = path.join(updatesDir, fileName);
  const partPath = `${finalPath}.part`;

  const resp = await fetch(assetUrl, {
    method: 'GET',
    headers: { 'User-Agent': 'Nagah-Desktop-Updater' },
    redirect: 'follow'
  });
  if (!resp.ok) {
    throw new Error(`HTTP ${resp.status}`);
  }

  const totalBytes = Number(meta.assetSizeBytes || resp.headers.get('content-length') || 0);
  let received = 0;
  let lastEmitAt = 0;
  const startTime = Date.now();
  if (fs.existsSync(partPath)) {
    try { fs.unlinkSync(partPath); } catch {}
  }
  const writeStream = fs.createWriteStream(partPath);
  const hash = crypto.createHash('sha256');

  try {
    if (resp.body && typeof resp.body.getReader === 'function') {
      const reader = resp.body.getReader();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          const buf = Buffer.from(value);
          hash.update(buf);
          await new Promise((res, rej) => writeStream.write(buf, (err) => (err ? rej(err) : res())));
          received += buf.length;
          const now = Date.now();
          if (now - lastEmitAt >= 180) {
            lastEmitAt = now;
            const pct = totalBytes > 0 ? Math.max(2, Math.min(99, Math.round((received / totalBytes) * 100))) : 50;
            const elapsedSec = Math.max(0.2, (now - startTime) / 1000);
            const mbps = (received / (1024 * 1024) / elapsedSec).toFixed(1);
            emitUpdateProgress({
              updatePhase: 'downloading',
              downloadProgressPct: pct,
              stagedVersion: meta.version || null,
              tooltipText: `تحميل التحديث v${meta.version || ''} (${pct}% • ${mbps} MB/s)`,
              bannerVisible: false
            });
          }
        }
      }
    } else {
      const buf = Buffer.from(await resp.arrayBuffer());
      hash.update(buf);
      await new Promise((res, rej) => writeStream.write(buf, (err) => (err ? rej(err) : res())));
      received += buf.length;
    }
  } finally {
    await new Promise((res) => writeStream.end(res));
  }

  if (received < 1024 * 1024) {
    try { fs.unlinkSync(partPath); } catch {}
    throw new Error('حجم ملف التحديث المحمّل غير مكتمل');
  }

  const actualSha = hash.digest('hex').toLowerCase();
  if (meta.assetSha256 && /^[a-f0-9]{64}$/i.test(meta.assetSha256)) {
    if (actualSha !== String(meta.assetSha256).toLowerCase()) {
      try { fs.unlinkSync(partPath); } catch {}
      throw new Error('فشل التحقق من بصمة SHA-256 لملف التحديث');
    }
  }

  try {
    if (fs.existsSync(finalPath)) fs.unlinkSync(finalPath);
  } catch {}
  fs.renameSync(partPath, finalPath);
  stagedInstallerPath = finalPath;
  stagedUpdaterReady = false;
  saveRollbackSnapshot('before-install');

  emitUpdateProgress({
    updatePhase: 'ready_to_install',
    downloadProgressPct: 100,
    stagedVersion: meta.version || null,
    downloadUrl: meta.downloadUrl,
    tooltipText: `v${meta.version || 'جديد'} جاهز — اضغط لإعادة التشغيل والتثبيت`,
    bannerVisible: false
  });

  if (autoRestartWhenDone) {
    await performFastUpdateRestart();
  }
  return { ok: true, mode: 'github_release_background', path: finalPath };
}

function setupAutoUpdater() {
  if (!autoUpdater || !app.isPackaged) return;
  const cfg = readConfig();
  if (cfg.autoCheckUpdates === false) return;
  try {
    autoUpdater.setFeedURL({
      provider: 'github',
      owner: 'm-bkeet',
      repo: 'Nagah',
      releaseType: 'release'
    });
  } catch {}
  // Non-blocking background workflow: check silently, download only when user clicks notification, restart only when user clicks ready toast
  autoUpdater.autoDownload = false;
  autoUpdater.autoInstallOnAppQuit = false;
  autoUpdater.disableDifferentialDownload = false; // Fast blockmap delta updates
  autoUpdater.allowDowngrade = false;
  autoUpdater.fullChangelog = false;

  autoUpdater.on('checking-for-update', () => {
    emitUpdateProgress({
      updatePhase: 'verifying',
      downloadProgressPct: 5,
      tooltipText: 'جارٍ فحص تحديثات GitHub Releases...',
      bannerVisible: false
    });
  });

  autoUpdater.on('update-available', (info) => {
    const nextVer = String(info?.version || '').replace(/^v/i, '').trim();
    const changelog = parseChangelogLines(info?.releaseNotes);
    latestCachedUpdateMeta = {
      ...(latestCachedUpdateMeta || {}),
      version: nextVer || latestCachedUpdateMeta?.version || null,
      releasedAt: info?.releaseDate || latestCachedUpdateMeta?.releasedAt || null,
      changelog: changelog.length > 0 ? changelog : (latestCachedUpdateMeta?.changelog || []),
      downloadUrl: latestCachedUpdateMeta?.downloadUrl || 'https://github.com/m-bkeet/Nagah/releases/latest'
    };
    emitUpdateProgress({
      updatePhase: 'available',
      downloadProgressPct: 0,
      stagedVersion: nextVer || null,
      releasedAt: latestCachedUpdateMeta.releasedAt,
      changelog: latestCachedUpdateMeta.changelog,
      downloadUrl: latestCachedUpdateMeta.downloadUrl,
      tooltipText: `تحديث v${nextVer || 'جديد'} متاح — اضغط للتحميل بالخلفية`,
      bannerVisible: false
    });
  });

  autoUpdater.on('update-not-available', () => {
    userApprovedAutoInstall = false;
    backgroundDownloadInProgress = false;
    emitUpdateProgress({
      updatePhase: 'idle',
      downloadProgressPct: 100,
      stagedVersion: null,
      tooltipText: `الإصدار ${app.getVersion()} محدّث بالكامل`,
      bannerVisible: false
    });
  });

  autoUpdater.on('download-progress', (progressObj) => {
    const pct = Math.max(0, Math.min(100, Math.round(Number(progressObj?.percent) || 0)));
    const kbps = progressObj?.bytesPerSecond ? Math.round(Number(progressObj.bytesPerSecond) / 1024) : 0;
    const speedSuffix = kbps > 0 ? ` • ${kbps >= 1024 ? (kbps / 1024).toFixed(1) + ' MB/s' : kbps + ' KB/s'}` : '';
    const ver = latestCachedUpdateMeta?.version ? `v${latestCachedUpdateMeta.version} ` : '';
    emitUpdateProgress({
      updatePhase: 'downloading',
      downloadProgressPct: pct,
      stagedVersion: latestCachedUpdateMeta?.version || null,
      tooltipText: `تحميل ${ver}${pct}%${speedSuffix}`,
      bannerVisible: false
    });
  });

  autoUpdater.on('update-downloaded', (info) => {
    backgroundDownloadInProgress = false;
    stagedUpdaterReady = true;
    stagedInstallerPath = null;
    // Save rollback metadata only; NEVER touches data/, backups/, or .env
    saveRollbackSnapshot('before-install');
    const ver = String(info?.version || latestCachedUpdateMeta?.version || '').replace(/^v/i, '');
    emitUpdateProgress({
      updatePhase: 'ready_to_install',
      downloadProgressPct: 100,
      stagedVersion: ver || null,
      downloadUrl: latestCachedUpdateMeta?.downloadUrl || 'https://github.com/m-bkeet/Nagah/releases/latest',
      tooltipText: `v${ver || 'جديد'} جاهز — اضغط لإعادة التشغيل والتثبيت`,
      bannerVisible: false
    });
    if (userApprovedAutoInstall) {
      userApprovedAutoInstall = false;
      performFastUpdateRestart().catch(() => {});
    }
  });

  autoUpdater.on('error', (err) => {
    userApprovedAutoInstall = false;
    backgroundDownloadInProgress = false;
    const msg = String(err?.message || err);
    console.warn('[AutoUpdater]', msg);
    emitUpdateProgress({
      updatePhase: 'failed',
      downloadProgressPct: 0,
      tooltipText: `تعذر التحديث: ${msg.slice(0, 60)}`,
      bannerVisible: false
    });
  });
}

async function triggerUpdateCheck(manual = false) {
  const cfg = readConfig();
  const currentVersion = app.getVersion();
  if (!manual && cfg.autoCheckUpdates === false) {
    return { ok: true, currentVersion, latestVersion: currentVersion, updateAvailable: false };
  }

  // 1) Check lightweight ~2–6 MB Hot-Update manifest FIRST (no .exe reinstall needed!)
  try {
    const hotCheck = await hotUpdater.checkHotUpdate({
      userDataDir: app.getPath('userData'),
      shellVersion: currentVersion
    });
    if (hotCheck?.ok && hotCheck.updateAvailable && hotCheck.updateKind === 'hot') {
      latestHotUpdateManifest = hotCheck;
      const sizeLabel = hotCheck.sizeMB ? `${hotCheck.sizeMB} MB` : 'صغير';
      emitUpdateProgress({
        updatePhase: 'available',
        downloadProgressPct: 0,
        stagedVersion: hotCheck.latestVersion,
        releasedAt: hotCheck.releasedAt,
        changelog: hotCheck.changelog,
        downloadUrl: hotCheck.downloadUrl,
        updateKind: 'hot',
        sizeMB: hotCheck.sizeMB || null,
        tooltipText: `تحديث سريع (${sizeLabel}) v${hotCheck.latestVersion} — بدون إعادة تثبيت`,
        bannerVisible: false
      });
      return {
        ok: true,
        currentVersion: hotCheck.currentVersion || currentVersion,
        latestVersion: hotCheck.latestVersion,
        updateAvailable: true,
        updateKind: 'hot',
        requiresReinstall: false,
        sizeMB: hotCheck.sizeMB || null,
        sizeBytes: hotCheck.sizeBytes || null,
        commitSha: hotCheck.commitSha || null,
        releasedAt: hotCheck.releasedAt || null,
        changelog: hotCheck.changelog || [],
        downloadUrl: hotCheck.downloadUrl
      };
    }
    if (hotCheck?.ok && hotCheck.updateKind === 'shell' && hotCheck.requiresReinstall) {
      latestHotUpdateManifest = null;
    }
  } catch {}

  // 2) Fallback: check full GitHub Releases (.exe shell upgrade)
  const meta = await fetchRemoteVersionMetadata();
  const metaHasUpdate = Boolean(meta?.version && compareSemverStr(meta.version, currentVersion) > 0);
  if (meta) {
    latestCachedUpdateMeta = meta;
  }

  if (!autoUpdater || !app.isPackaged) {
    if (metaHasUpdate) {
      emitUpdateProgress({
        updatePhase: 'available',
        downloadProgressPct: 0,
        stagedVersion: meta.version,
        releasedAt: meta.releasedAt,
        changelog: meta.changelog,
        downloadUrl: meta.downloadUrl,
        tooltipText: `تحديث v${meta.version} متاح — اضغط للتحميل بالخلفية`,
        bannerVisible: false
      });
      return {
        ok: true,
        currentVersion,
        latestVersion: meta.version,
        updateAvailable: true,
        releasedAt: meta.releasedAt,
        changelog: meta.changelog,
        releaseNotes: meta.releaseNotes,
        downloadUrl: meta.downloadUrl,
        preservePaths: meta.preservePaths
      };
    }
    emitUpdateProgress({
      updatePhase: 'idle',
      downloadProgressPct: 100,
      stagedVersion: null,
      tooltipText: `الإصدار ${currentVersion} محدّث بالكامل`,
      bannerVisible: false
    });
    return {
      ok: true,
      currentVersion,
      latestVersion: meta?.version || currentVersion,
      updateAvailable: false,
      releasedAt: meta?.releasedAt || null,
      changelog: meta?.changelog || []
    };
  }

  try {
    const result = await autoUpdater.checkForUpdates();
    const remoteVer = String(result?.updateInfo?.version || '').replace(/^v/i, '').trim();
    const updaterHasUpdate = Boolean(remoteVer && compareSemverStr(remoteVer, currentVersion) > 0);
    const effectiveLatest = updaterHasUpdate ? remoteVer : metaHasUpdate ? meta.version : currentVersion;
    const hasUpdate = updaterHasUpdate || metaHasUpdate;
    const changelog =
      parseChangelogLines(result?.updateInfo?.releaseNotes).length > 0
        ? parseChangelogLines(result?.updateInfo?.releaseNotes)
        : (meta?.changelog || []);
    const releasedAt = result?.updateInfo?.releaseDate || meta?.releasedAt || null;
    const builtAt = meta?.builtAt || meta?.releasedAt || null;
    const downloadUrl = meta?.downloadUrl || 'https://github.com/m-bkeet/Nagah/releases/latest';

    if (hasUpdate) {
      latestCachedUpdateMeta = {
        ...(meta || {}),
        version: effectiveLatest,
        releasedAt,
        builtAt,
        changelog,
        downloadUrl
      };
      emitUpdateProgress({
        updatePhase: 'available',
        downloadProgressPct: 0,
        stagedVersion: effectiveLatest,
        releasedAt,
        builtAt,
        changelog,
        downloadUrl,
        tooltipText: `تحديث v${effectiveLatest} متاح — اضغط للتحميل بالخلفية`,
        bannerVisible: false
      });
      return {
        ok: true,
        currentVersion,
        latestVersion: effectiveLatest,
        updateAvailable: true,
        releasedAt,
        builtAt,
        cumulativeUpdates: true,
        changelog,
        releaseNotes: changelog.join('\n') || (typeof result?.updateInfo?.releaseNotes === 'string' ? result.updateInfo.releaseNotes : ''),
        downloadUrl,
        preservePaths: ['data', 'backups', '.env'],
        canAutoInstall: true
      };
    }

    emitUpdateProgress({
      updatePhase: 'idle',
      downloadProgressPct: 100,
      stagedVersion: null,
      tooltipText: `الإصدار ${currentVersion} محدّث بالكامل`,
      bannerVisible: false
    });
    return {
      ok: true,
      currentVersion,
      latestVersion: effectiveLatest,
      updateAvailable: false,
      releasedAt,
      builtAt,
      cumulativeUpdates: true,
      changelog
    };
  } catch (err) {
    const errMsg = String(err?.message || err);
    if (metaHasUpdate) {
      emitUpdateProgress({
        updatePhase: 'available',
        downloadProgressPct: 0,
        stagedVersion: meta.version,
        releasedAt: meta.releasedAt,
        changelog: meta.changelog,
        downloadUrl: meta.downloadUrl,
        tooltipText: `تحديث v${meta.version} متاح — اضغط للتحميل بالخلفية`,
        bannerVisible: false
      });
      return {
        ok: true,
        currentVersion,
        latestVersion: meta.version,
        updateAvailable: true,
        releasedAt: meta.releasedAt,
        changelog: meta.changelog,
        releaseNotes: meta.releaseNotes,
        downloadUrl: meta.downloadUrl,
        preservePaths: meta.preservePaths,
        canAutoInstall: Boolean(meta.assetDownloadUrl)
      };
    }
    return {
      ok: false,
      currentVersion,
      latestVersion: currentVersion,
      updateAvailable: false,
      downloadUrl: 'https://github.com/m-bkeet/Nagah/releases/latest',
      error: errMsg
    };
  }
}

function registerIpc() {
  ipcMain.handle('nagah:get-config', () => {
    const cfg = readConfig();
    return {
      ...cfg,
      hasPin: Boolean(cfg.settingsPin),
      settingsPin: undefined,
      hasGoogleDesktopOAuth: Boolean(cfg.googleDesktopClientId),
      googleDesktopClientSecret: undefined
    };
  });
  ipcMain.handle('nagah:verify-pin', (_e, pin) => {
    const normalizeDigits = (v) =>
      String(v || '')
        .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
        .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
        .trim();
    const cfg = readConfig();
    const expected = normalizeDigits(cfg.settingsPin || '2026');
    return normalizeDigits(pin) === expected;
  });
  ipcMain.handle('nagah:save-config', (_e, patch) => {
    const normalizeDigits = (v) =>
      String(v || '')
        .replace(/[\u200E\u200F\u202A-\u202E\u2066-\u2069]/g, '')
        .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
        .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
        .trim();
    const safePatch = { ...(patch || {}) };
    if (typeof safePatch.settingsPin === 'string') {
      if (safePatch.settingsPin.trim() === '__KEEP__') {
        delete safePatch.settingsPin;
      } else {
        safePatch.settingsPin = normalizeDigits(safePatch.settingsPin);
      }
    }
    const updated = writeConfig(safePatch);
    if (safePatch.showFloatingOrb !== undefined) {
      bubbleKeepVisibleOverMain = updated.showFloatingOrb !== false;
      if (bubbleKeepVisibleOverMain) {
        bubbleUserDismissed = false;
        showFloatingBubbleSafely({ force: true });
      } else if (bubbleWindow && !bubbleWindow.isDestroyed()) {
        stopBubbleKeepAlive();
        bubbleWindow.hide();
      }
    }
    buildAppMenu();
    return {
      ...updated,
      hasPin: Boolean(updated.settingsPin),
      settingsPin: undefined,
      hasGoogleDesktopOAuth: Boolean(updated.googleDesktopClientId),
      googleDesktopClientSecret: undefined
    };
  });
  // Item 15: change desktop storage folder from Settings at any time (non-destructive)
  ipcMain.handle('nagah:choose-data-dir', async () => {
    try {
      const cfg = readConfig();
      const currentDir = path.resolve(DATA_DIR());
      const pickedRes = await dialog.showOpenDialog(settingsWindow && !settingsWindow.isDestroyed() ? settingsWindow : undefined, {
        title: 'تغيير مجلد تخزين بيانات النجاح',
        buttonLabel: 'استخدام هذا المجلد',
        defaultPath: currentDir || undefined,
        properties: ['openDirectory', 'createDirectory']
      });
      const picked = !pickedRes.canceled && Array.isArray(pickedRes.filePaths) ? String(pickedRes.filePaths[0] || '').trim() : '';
      if (!picked) return { ok: false, cancelled: true, dataDir: currentDir };
      if (!isSafeCustomDataDir(picked)) {
        return { ok: false, error: 'لا يمكن استخدام هذا المسار — اختر مجلداً مخصصاً آمناً (وليس جذر القرص أو مجلد النظام).' };
      }
      const targetDir = path.resolve(picked);
      if (targetDir.toLowerCase() === currentDir.toLowerCase()) {
        return { ok: true, unchanged: true, dataDir: currentDir };
      }
      try {
        fs.mkdirSync(targetDir, { recursive: true });
      } catch (err) {
        return { ok: false, error: 'تعذر إنشاء المجلد المختار: ' + (err?.message || '') };
      }
      // Copy current data into the new folder only when it is empty; never overwrite existing files
      let copied = false;
      try {
        const targetHasEntries = fs.existsSync(targetDir) && fs.readdirSync(targetDir).length > 0;
        if (!targetHasEntries) {
          copied = copyDirIfMissingSafe(currentDir, targetDir);
        }
      } catch {}
      writeConfig({
        dataDir: targetDir,
        dataDirFirstRunAcked: true,
        dataDirChosenAt: new Date().toISOString()
      });
      // Restart local server so it picks up the new data folder immediately
      try {
        stopLocalServer();
        const res = await startLocalServer(Number(cfg.port) || DEFAULT_PORT);
        if (!res.ok) {
          return { ok: true, dataDir: targetDir, copied, warning: 'تم حفظ المسار لكن تعذر إعادة تشغيل السيرفر المحلي تلقائياً: ' + (res.error || '') };
        }
      } catch {}
      if (mainWindow && !mainWindow.isDestroyed()) {
        try { mainWindow.webContents.reload(); } catch {}
      }
      return { ok: true, dataDir: targetDir, copied, previousDir: currentDir };
    } catch (err) {
      return { ok: false, error: err?.message || 'تعذر تغيير مجلد التخزين' };
    }
  });

  ipcMain.handle('nagah:get-network-info', () => {
    const cfg = readConfig();
    const port = cfg.port || DEFAULT_PORT;
    const lanIps = getLanIps();
    return {
      port,
      serverReady,
      lanIps,
      localUrl: `http://127.0.0.1:${port}/`,
      studentUrls: lanIps.map((ip) => `http://${ip}:${port}/lab`),
      trainerUrls: lanIps.map((ip) => `http://${ip}:${port}/`),
      version: app.getVersion(),
      dataDir: DATA_DIR()
    };
  });
  ipcMain.handle('nagah:switch-mode', async (_e, mode) => {
    const prevCfg = readConfig();
    const nextMode = mode === 'cloud' ? 'cloud' : mode === 'local' ? 'local' : 'hybrid';
    writeConfig({ mode: nextMode });
    buildAppMenu();
    if (prevCfg.mode !== nextMode && serverProcess) {
      stopLocalServer();
    }
    await navigateToActiveMode();
    return { ok: true, mode: nextMode };
  });
  ipcMain.handle('nagah:restart-local-server', async () => {
    stopLocalServer();
    const cfg = readConfig();
    const res = await startLocalServer(cfg.port || DEFAULT_PORT);
    if (res.ok && cfg.mode !== 'cloud' && mainWindow) {
      await mainWindow.loadURL(buildViewUrl(`http://127.0.0.1:${cfg.port || DEFAULT_PORT}`, cfg.defaultView));
    }
    return res;
  });
  ipcMain.handle('nagah:copy-text', (_e, text) => {
    clipboard.writeText(String(text || ''));
    return true;
  });
  ipcMain.handle('nagah:get-app-version', () => app.getVersion());
  ipcMain.handle('nagah:check-for-updates', () => triggerUpdateCheck(true));
  ipcMain.handle('nagah:check-for-updates-silent', () => triggerUpdateCheck(false));
  async function beginUpdateDownload(autoRestartWhenDone = false, fallbackUrl = null) {
    if (stagedUpdaterReady || (stagedInstallerPath && fs.existsSync(stagedInstallerPath))) {
      if (autoRestartWhenDone) {
        return performFastUpdateRestart();
      }
      emitUpdateProgress({
        updatePhase: 'ready_to_install',
        downloadProgressPct: 100,
        stagedVersion: latestCachedUpdateMeta?.version || null,
        tooltipText: `v${latestCachedUpdateMeta?.version || 'جديد'} جاهز — اضغط لإعادة التشغيل والتثبيت`,
        bannerVisible: false
      });
      return { ok: true, mode: 'already_staged' };
    }
    if (backgroundDownloadInProgress) {
      if (autoRestartWhenDone) userApprovedAutoInstall = true;
      return { ok: true, mode: 'already_downloading' };
    }

    backgroundDownloadInProgress = true;
    userApprovedAutoInstall = Boolean(autoRestartWhenDone);

    // Priority 1: Apply lightweight ~2–6 MB Hot-Update bundle directly (no .exe reinstall!)
    if (latestHotUpdateManifest && latestHotUpdateManifest.updateKind === 'hot' && latestHotUpdateManifest.downloadUrl) {
      try {
        const sizeLabel = latestHotUpdateManifest.sizeMB ? `${latestHotUpdateManifest.sizeMB} MB` : 'صغير';
        emitUpdateProgress({
          updatePhase: 'downloading',
          downloadProgressPct: 8,
          stagedVersion: latestHotUpdateManifest.latestVersion,
          updateKind: 'hot',
          sizeMB: latestHotUpdateManifest.sizeMB || null,
          tooltipText: `تحميل التحديث السريع (${sizeLabel}) بدون إعادة تثبيت...`,
          bannerVisible: false
        });
        await hotUpdater.applyHotUpdate({
          userDataDir: app.getPath('userData'),
          shellVersion: app.getVersion(),
          manifest: {
            version: latestHotUpdateManifest.latestVersion,
            commitSha: latestHotUpdateManifest.commitSha,
            minShellVersion: latestHotUpdateManifest.minShellVersion || '1.0.0',
            sha256: latestHotUpdateManifest.sha256,
            sizeMB: latestHotUpdateManifest.sizeMB,
            downloadUrl: latestHotUpdateManifest.downloadUrl
          },
          onProgress: (pct) => {
            emitUpdateProgress({
              updatePhase: 'downloading',
              downloadProgressPct: pct,
              stagedVersion: latestHotUpdateManifest.latestVersion,
              updateKind: 'hot',
              tooltipText: `تحميل التحديث السريع ${pct}%`,
              bannerVisible: false
            });
          }
        });
        backgroundDownloadInProgress = false;
        latestHotUpdateManifest = null;
        emitUpdateProgress({
          updatePhase: 'ready_to_install',
          downloadProgressPct: 100,
          updateKind: 'hot',
          tooltipText: 'تم تطبيق التحديث السريع بنجاح — جاري إعادة تشغيل الخادم الداخلي',
          bannerVisible: false
        });
        if (autoRestartWhenDone) {
          app.relaunch();
          app.exit(0);
        }
        return { ok: true, mode: 'hot_update_applied' };
      } catch (err) {
        console.warn('[HotUpdater] Failed, falling back to shell release check:', err?.message || err);
        backgroundDownloadInProgress = false;
        latestHotUpdateManifest = null;
      }
    }

    const meta = latestCachedUpdateMeta || (await fetchRemoteVersionMetadata().catch(() => null));
    if (meta) latestCachedUpdateMeta = meta;
    const safeFallback = normalizeUrl(fallbackUrl || meta?.downloadUrl || 'https://github.com/m-bkeet/Nagah/releases/latest');

    if (autoUpdater && app.isPackaged) {
      try {
        saveRollbackSnapshot('before-download');
        emitUpdateProgress({
          updatePhase: 'downloading',
          downloadProgressPct: 4,
          stagedVersion: meta?.version || null,
          tooltipText: `بدء التحميل بالخلفية ${meta?.version ? 'v' + meta.version : ''}`.trim(),
          bannerVisible: false
        });
        await autoUpdater.checkForUpdates();
        await autoUpdater.downloadUpdate();
        return { ok: true, mode: 'auto_updater' };
      } catch (err) {
        console.warn('[AutoUpdater] autoUpdater download failed, trying direct GitHub Release asset:', err?.message || err);
      }
    }

    if (meta?.assetDownloadUrl) {
      try {
        saveRollbackSnapshot('before-download');
        emitUpdateProgress({
          updatePhase: 'downloading',
          downloadProgressPct: 3,
          stagedVersion: meta.version || null,
          tooltipText: `تحميل التحديث v${meta.version || ''} بالخلفية...`,
          bannerVisible: false
        });
        const res = await downloadGitHubReleaseAssetInBackground(meta, autoRestartWhenDone);
        backgroundDownloadInProgress = false;
        return res;
      } catch (err) {
        backgroundDownloadInProgress = false;
        userApprovedAutoInstall = false;
        emitUpdateProgress({
          updatePhase: 'failed',
          downloadProgressPct: 0,
          tooltipText: `تعذر تحميل التحديث: ${String(err?.message || err).slice(0, 60)}`,
          bannerVisible: false
        });
      }
    }

    backgroundDownloadInProgress = false;
    userApprovedAutoInstall = false;
    if (safeFallback) {
      shell.openExternal(safeFallback);
    }
    return { ok: true, mode: 'external_download', url: safeFallback };
  }

  ipcMain.handle('nagah:download-update-background', async () => {
    return beginUpdateDownload(false, null);
  });
  ipcMain.handle('nagah:install-downloaded-update', async () => {
    return performFastUpdateRestart();
  });
  ipcMain.handle('nagah:start-update', async (_e, fallbackUrl) => {
    return beginUpdateDownload(true, fallbackUrl);
  });
  ipcMain.handle('nagah:get-hot-update-status', () => {
    try {
      return hotUpdater.getHotUpdateStatus(app.getPath('userData'), app.getVersion());
    } catch {
      return { active: false, shellVersion: app.getVersion(), hotVersion: null };
    }
  });
  ipcMain.handle('nagah:get-release-status', () => {
    const cfg = readConfig();
    const hotStatus = (() => {
      try {
        return hotUpdater.getHotUpdateStatus(app.getPath('userData'), app.getVersion());
      } catch {
        return null;
      }
    })();
    return {
      appId: 'com.nagah.app',
      productAr: 'نجاح',
      version: hotStatus?.hotVersion || app.getVersion(),
      shellVersion: app.getVersion(),
      currentVersion: hotStatus?.hotVersion || app.getVersion(),
      hotUpdate: hotStatus,
      lastKnownGoodVersion: cfg.lastKnownGoodVersion || app.getVersion(),
      lastSnapshotAt: cfg.lastSnapshotAt || null,
      mode: cfg.mode || 'hybrid',
      dataDir: DATA_DIR(),
      isPackaged: app.isPackaged,
      updateProgress: lastUpdateProgress
    };
  });
  ipcMain.handle('nagah:clear-cache', async () => {
    await clearAppCacheSafely({ reload: true });
    return { ok: true };
  });
  ipcMain.handle('nagah:open-external', (_e, url) => {
    const safe = normalizeUrl(url);
    if (safe) shell.openExternal(safe);
    return true;
  });
  ipcMain.handle('nagah:flush-sync', async (_e, reason) => {
    const ok = await flushLocalServerSync(String(reason || 'ipc_manual'), 3000);
    return { ok };
  });
  ipcMain.handle('nagah:get-device-trust', (e) => {
    if (!mainWindow || e.sender !== mainWindow.webContents) {
      return { machineFingerprint: '', isTrustedOwnerDevice: false };
    }
    return {
      machineFingerprint: computeHardwareFingerprint(),
      isTrustedOwnerDevice: isCurrentMachineTrustedOwner()
    };
  });
  ipcMain.handle('nagah:enroll-owner-device', (e, payload) => {
    if (!mainWindow || e.sender !== mainWindow.webContents) {
      return { ok: false };
    }
    const cfg = readConfig();
    const fp = computeHardwareFingerprint();
    const existing = Array.isArray(cfg.trustedOwnerFingerprints) ? cfg.trustedOwnerFingerprints : [];
    const nextList = Array.from(new Set([...existing, fp])).filter(Boolean);
    const ownerUsername = String(payload?.ownerUsername || cfg.trustedOwnerUsername || 'admin').trim();
    writeConfig({
      trustedOwnerFingerprints: nextList,
      trustedOwnerUsername: ownerUsername
    });
    return { ok: true, machineFingerprint: fp, isTrustedOwnerDevice: true };
  });
  ipcMain.handle('nagah:revoke-owner-device', (e) => {
    if (!mainWindow || e.sender !== mainWindow.webContents) {
      return { ok: false };
    }
    const cfg = readConfig();
    const fp = computeHardwareFingerprint();
    const existing = Array.isArray(cfg.trustedOwnerFingerprints) ? cfg.trustedOwnerFingerprints : [];
    writeConfig({
      trustedOwnerFingerprints: existing.filter((item) => item !== fp)
    });
    return { ok: true };
  });
  // Optional Google Drive loopback OAuth (Desktop client). Opt-in: needs NAGAH_DESKTOP_GOOGLE_CLIENT_ID or config.googleDesktopClientId.
  const resolveDesktopGoogleClient = () => {
    const cfg = readConfig();
    let localOverride = {};
    try {
      const localCfgPath = path.join(__dirname, '..', 'nagah-desktop-config.json');
      if (fs.existsSync(localCfgPath)) {
        localOverride = JSON.parse(fs.readFileSync(localCfgPath, 'utf8')) || {};
      }
    } catch {}
    return {
      clientId: String(
        process.env.NAGAH_DESKTOP_GOOGLE_CLIENT_ID ||
        cfg.googleDesktopClientId ||
        localOverride.googleDesktopClientId ||
        ''
      ).trim(),
      clientSecret: String(
        process.env.NAGAH_DESKTOP_GOOGLE_CLIENT_SECRET ||
        cfg.googleDesktopClientSecret ||
        localOverride.googleDesktopClientSecret ||
        ''
      ).trim()
    };
  };
  ipcMain.handle('nagah:google-oauth-available', (e) => {
    if (!mainWindow || e.sender !== mainWindow.webContents) return false;
    return isLoopbackOAuthConfigured(resolveDesktopGoogleClient().clientId);
  });
  ipcMain.handle('nagah:google-oauth-loopback', async (e, scopes) => {
    if (!mainWindow || e.sender !== mainWindow.webContents) return { ok: false, error: 'forbidden_sender' };
    const { clientId, clientSecret } = resolveDesktopGoogleClient();
    return runGoogleOAuthLoopback({
      clientId,
      clientSecret,
      scopes,
      openExternal: (url) => shell.openExternal(url)
    });
  });
  ipcMain.handle('nagah:open-student-kiosk', () => {
    const cfg = readConfig();
    const port = cfg.port || DEFAULT_PORT;
    const lanIps = getLanIps();
    const url = cfg.mode === 'cloud' && cfg.cloudUrl
      ? `${normalizeUrl(cfg.cloudUrl).replace(/\/$/, '')}/lab`
      : `http://${lanIps[0] || '127.0.0.1'}:${port}/lab`;
    shell.openExternal(url);
    return true;
  });
  ipcMain.handle('nagah:set-default-view', async (_e, view) => {
    writeConfig({ defaultView: view || 'admin' });
    await navigateToActiveMode();
    return { ok: true };
  });
  ipcMain.handle('nagah:copy-lab-url', () => {
    const cfg = readConfig();
    const lanIps = getLanIps();
    const kioskUrl = cfg.mode === 'cloud'
      ? `${normalizeUrl(cfg.cloudUrl || DEFAULT_CLOUD_URL).replace(/\/$/, '')}/lab`
      : `http://${lanIps[0] || '127.0.0.1'}:${cfg.port || DEFAULT_PORT}/lab`;
    clipboard.writeText(kioskUrl);
    return kioskUrl;
  });
  ipcMain.handle('nagah:open-settings', () => {
    openSettingsWindow();
    return true;
  });
  ipcMain.handle('nagah:open-lan-firewall', async () => {
    const cfg = readConfig();
    const port = sanitizePort(cfg.port);
    if (process.platform !== 'win32') {
      return { ok: true, message: `منفذ الشبكة المحلية (${port}) جاهز على هذا النظام.` };
    }
    try {
      const cmd = [
        `netsh advfirewall firewall delete rule name="Nagah Lab Server TCP ${port}" >nul 2>&1`,
        `netsh advfirewall firewall add rule name="Nagah Lab Server TCP ${port}" dir=in action=allow protocol=TCP localport=${port} profile=any`,
        `netsh advfirewall firewall delete rule name="Nagah Lab Discovery UDP 47822" >nul 2>&1`,
        `netsh advfirewall firewall add rule name="Nagah Lab Discovery UDP 47822" dir=in action=allow protocol=UDP localport=47822 profile=any`
      ].join(' & ');
      const psScript = `Start-Process cmd -ArgumentList '/c ${cmd.replace(/'/g, "''")}' -Verb RunAs -WindowStyle Hidden -Wait`;
      await new Promise((resolve, reject) => {
        const child = spawn('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', psScript], {
          windowsHide: true,
          stdio: 'ignore'
        });
        child.on('error', reject);
        child.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`exit ${code}`))));
      });
      return {
        ok: true,
        message: `تم فتح منافذ المعمل (TCP ${port} و UDP 47822) في Windows Firewall بنجاح ✅ — أعد فتح تطبيق المعمل الآن ليربط فوراً محلياً!`
      };
    } catch (err) {
      return {
        ok: false,
        error: `تعذر فتح المنفذ تلقائياً (اضغط "نعم" عند ظهور رسالة صلاحية المسؤول): ${err?.message || err}`
      };
    }
  });
  ipcMain.handle('nagah:win-minimize', () => {
    if (mainWindow && !mainWindow.isDestroyed()) mainWindow.minimize();
    return true;
  });
  ipcMain.handle('nagah:win-toggle-maximize', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      if (mainWindow.isFullScreen()) {
        mainWindow.setFullScreen(false);
        setTimeout(() => fitMainWindowToWorkArea(), 60);
        return true;
      }
      const isFilled = Boolean(mainWindow._isFittedToWorkArea);
      if (isFilled) {
        mainWindow._isFittedToWorkArea = false;
        const area = getActiveWorkArea();
        const w = Math.min(1240, Math.max(960, area.width - 80));
        const h = Math.min(760, Math.max(620, area.height - 60));
        mainWindow.setBounds({
          x: Math.round(area.x + (area.width - w) / 2),
          y: Math.round(area.y + (area.height - h) / 2),
          width: w,
          height: h
        });
      } else {
        fitMainWindowToWorkArea();
      }
    }
    return true;
  });
  ipcMain.handle('nagah:win-toggle-fullscreen', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      const nextFs = !mainWindow.isFullScreen();
      mainWindow.setFullScreen(nextFs);
      if (!nextFs) setTimeout(() => fitMainWindowToWorkArea(), 80);
    }
    return true;
  });
  ipcMain.handle('nagah:win-reload', () => {
    if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.reloadIgnoringCache();
    return true;
  });
  ipcMain.handle('nagah:win-close', () => {
    if (mainWindow && !mainWindow.isDestroyed()) mainWindow.close();
    return true;
  });
  ipcMain.handle('nagah:restore-main-window', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.show();
      mainWindow.focus();
    }
    if (bubbleWindow && !bubbleWindow.isDestroyed() && !bubbleKeepVisibleOverMain) {
      bubbleWindow.hide();
    }
    return true;
  });
  ipcMain.handle('nagah:show-bubble', () => {
    bubbleUserDismissed = false;
    bubbleKeepVisibleOverMain = true;
    showFloatingBubbleSafely({ force: true });
    return true;
  });
  ipcMain.handle('nagah:toggle-bubble', () => {
    if (bubbleWindow && !bubbleWindow.isDestroyed() && bubbleWindow.isVisible()) {
      bubbleUserDismissed = true;
      bubbleKeepVisibleOverMain = false;
      stopBubbleKeepAlive();
      bubbleWindow.hide();
      return { ok: true, visible: false };
    }
    bubbleUserDismissed = false;
    bubbleKeepVisibleOverMain = true;
    showFloatingBubbleSafely({ force: true });
    return { ok: true, visible: true };
  });
  ipcMain.handle('nagah:minimize-to-floating', () => {
    bubbleUserDismissed = false;
    bubbleKeepVisibleOverMain = true;
    showFloatingBubbleSafely({ force: true });
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.minimize();
    }
    setTimeout(() => showFloatingBubbleSafely({ force: true }), 180);
    return true;
  });
  ipcMain.handle('nagah:set-bubble-pinned', (_evt, pinned) => {
    bubbleKeepVisibleOverMain = Boolean(pinned);
    writeConfig({ showFloatingOrb: bubbleKeepVisibleOverMain });
    if (bubbleKeepVisibleOverMain) {
      bubbleUserDismissed = false;
      showFloatingBubbleSafely({ force: true });
    }
    return { ok: true, pinned: bubbleKeepVisibleOverMain };
  });
  ipcMain.handle('nagah:hide-bubble', () => {
    bubbleUserDismissed = true;
    bubbleKeepVisibleOverMain = false;
    stopBubbleKeepAlive();
    if (bubbleWindow && !bubbleWindow.isDestroyed()) {
      bubbleWindow.hide();
    }
    return true;
  });
  ipcMain.handle('nagah:move-bubble-by', (_evt, delta) => {
    if (!bubbleWindow || bubbleWindow.isDestroyed()) return false;
    const dx = Math.round(Number(delta?.dx) || 0);
    const dy = Math.round(Number(delta?.dy) || 0);
    if (dx === 0 && dy === 0) return true;
    const [x, y] = bubbleWindow.getPosition();
    bubbleWindow.setPosition(x + dx, y + dy);
    return true;
  });
  ipcMain.handle('nagah:set-bubble-expanded', (_evt, expanded) => {
    if (!bubbleWindow || bubbleWindow.isDestroyed()) return { ok: false };
    try {
      const display = screen.getDisplayMatching(bubbleWindow.getBounds()) || screen.getPrimaryDisplay();
      const area = display?.workArea || { x: 0, y: 0, width: 1366, height: 768 };
      const curBounds = bubbleWindow.getBounds();
      const centerX = curBounds.x + Math.round(curBounds.width / 2);
      const centerY = curBounds.y + Math.round(curBounds.height / 2);
      const isExpanded = Boolean(expanded);
      const targetSize = isExpanded ? 284 : 64;
      const nextX = Math.max(
        area.x + 4,
        Math.min(area.x + area.width - targetSize - 4, centerX - Math.round(targetSize / 2))
      );
      const nextY = Math.max(
        area.y + 4,
        Math.min(area.y + area.height - targetSize - 4, centerY - Math.round(targetSize / 2))
      );
      bubbleWindow.setBounds({ x: nextX, y: nextY, width: targetSize, height: targetSize }, false);
      return { ok: true, expanded: isExpanded };
    } catch {
      return { ok: false };
    }
  });
  ipcMain.handle('nagah:set-bubble-collapsed', (_evt, _collapsed) => {
    if (!bubbleWindow || bubbleWindow.isDestroyed()) return { ok: false };
    try {
      const curBounds = bubbleWindow.getBounds();
      const cx = curBounds.x + Math.round(curBounds.width / 2);
      const cy = curBounds.y + Math.round(curBounds.height / 2);
      const s = 64;
      bubbleWindow.setBounds({ x: cx - 32, y: cy - 32, width: s, height: s }, false);
      return { ok: true, collapsed: true };
    } catch {
      return { ok: false };
    }
  });
  ipcMain.handle('nagah:set-bubble-mode', (_evt, mode) => {
    if (!bubbleWindow || bubbleWindow.isDestroyed()) return { ok: false };
    try {
      const display = screen.getDisplayMatching(bubbleWindow.getBounds()) || screen.getPrimaryDisplay();
      const area = display?.workArea || { x: 0, y: 0, width: 1366, height: 768 };
      const curBounds = bubbleWindow.getBounds();
      const cx = curBounds.x + Math.round(curBounds.width / 2);
      const cy = curBounds.y + Math.round(curBounds.height / 2);
      const s = mode === 'expanded' ? 284 : 64;
      const half = Math.round(s / 2);
      bubbleWindow.setBounds({
        x: Math.max(area.x + 4, Math.min(area.x + area.width - s - 4, cx - half)),
        y: Math.max(area.y + 4, Math.min(area.y + area.height - s - 4, cy - half)),
        width: s,
        height: s
      }, false);
      return { ok: true, mode: String(mode || 'compact_orb') };
    } catch {
      return { ok: false };
    }
  });
  ipcMain.handle('nagah:download-file', async (_evt, opts) => {
    const rawUrl = String(opts?.url || '').trim();
    const safeFileName = String(opts?.fileName || 'Nagah-Setup.exe')
      .replace(/[^a-zA-Z0-9._-]/g, '_')
      .slice(0, 120);
    const saveAs = Boolean(opts?.saveAs);
    const allowedHosts = new Set([
      'github.com',
      'objects.githubusercontent.com',
      'release-assets.githubusercontent.com',
      'github-releases.githubusercontent.com',
      '127.0.0.1',
      'localhost'
    ]);
    const isAllowed = (u) => {
      try {
        const parsed = new URL(u);
        const host = parsed.hostname.toLowerCase();
        if (!allowedHosts.has(host)) return false;
        if (host === '127.0.0.1' || host === 'localhost') return parsed.protocol === 'http:' || parsed.protocol === 'https:';
        return parsed.protocol === 'https:';
      } catch {
        return false;
      }
    };
    if (!isAllowed(rawUrl)) {
      return { ok: false, error: 'رابط التنزيل غير موثق.' };
    }

    const downloadsDir = app.getPath('downloads');
    let destPath = path.join(downloadsDir, safeFileName);
    if (saveAs) {
      const dialogResult = await dialog.showSaveDialog(mainWindow || undefined, {
        title: 'حفظ ملف تثبيت تطبيق النجاح',
        defaultPath: destPath,
        filters: [
          { name: 'Windows Installer (.exe)', extensions: ['exe'] },
          { name: 'All Files', extensions: ['*'] }
        ]
      });
      if (dialogResult.canceled || !dialogResult.filePath) {
        return { ok: false, canceled: true, error: 'تم إلغاء اختيار مكان الحفظ.' };
      }
      destPath = dialogResult.filePath;
    }

    const downloadWithRedirects = (targetUrl, hopsLeft) =>
      new Promise((resolve, reject) => {
        if (!isAllowed(targetUrl)) return reject(new Error('رابط غير مسموح به'));
        const parsed = new URL(targetUrl);
        const client = parsed.protocol === 'https:' ? https : http;
        const req = client.get(
          targetUrl,
          { headers: { 'User-Agent': 'Nagah-Desktop-Downloader/1.0' } },
          (res) => {
            if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
              res.resume();
              if (hopsLeft <= 0) return reject(new Error('تجاوز عدد التحويلات'));
              const nextUrl = new URL(res.headers.location, targetUrl).toString();
              return resolve(downloadWithRedirects(nextUrl, hopsLeft - 1));
            }
            if (res.statusCode !== 200) {
              res.resume();
              return reject(new Error(`HTTP ${res.statusCode}`));
            }
            const total = Number(res.headers['content-length'] || 0);
            let received = 0;
            const outStream = fs.createWriteStream(destPath);
            res.on('data', (chunk) => {
              received += chunk.length;
              const pct = total > 0 ? Math.min(99, Math.round((received / total) * 100)) : 0;
              if (mainWindow && !mainWindow.isDestroyed()) {
                mainWindow.webContents.send('nagah:download-progress', {
                  fileName: safeFileName,
                  received,
                  total,
                  pct
                });
              }
            });
            res.pipe(outStream);
            outStream.on('finish', () => {
              outStream.close(() => resolve({ ok: true, filePath: destPath }));
            });
            outStream.on('error', (err) => {
              try { fs.unlinkSync(destPath); } catch {}
              reject(err);
            });
          }
        );
        req.on('error', reject);
      });

    try {
      const result = await downloadWithRedirects(rawUrl, 5);
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('nagah:download-progress', {
          fileName: safeFileName,
          received: 1,
          total: 1,
          pct: 100
        });
      }
      try { shell.showItemInFolder(destPath); } catch {}
      return result;
    } catch (err) {
      return { ok: false, error: err?.message || 'فشل تنزيل الملف' };
    }
  });
  ipcMain.handle('nagah:get-bubble-quadrant', () => {
    if (!bubbleWindow || bubbleWindow.isDestroyed()) {
      return { zone: 'bottom-left', isNearLeft: true, isNearRight: false, isNearTop: false, isNearBottom: true };
    }
    const b = bubbleWindow.getBounds();
    const display = screen.getDisplayMatching(b) || screen.getPrimaryDisplay();
    const area = display?.workArea || { x: 0, y: 0, width: 1366, height: 768 };
    const cx = b.x + Math.round(b.width / 2);
    const cy = b.y + Math.round(b.height / 2);
    const isNearLeft = cx - area.x < 175;
    const isNearRight = area.x + area.width - cx < 175;
    const isNearTop = cy - area.y < 175;
    const isNearBottom = area.y + area.height - cy < 175;
    return { isNearLeft, isNearRight, isNearTop, isNearBottom };
  });

  ipcMain.handle('nagah:dock-bubble-bottom-left', () => {
    if (!bubbleWindow || bubbleWindow.isDestroyed()) return { ok: false };
    try {
      const dock = getBubbleBottomLeftDockBounds(64);
      bubbleWindow.setBounds({ x: dock.x, y: dock.y, width: 64, height: 64 }, false);
      return { ok: true, x: dock.x, y: dock.y };
    } catch {
      return { ok: false };
    }
  });

  ipcMain.handle('nagah:capture-page-snapshot', async () => {
    if (!mainWindow || mainWindow.isDestroyed()) {
      return { ok: false, dataUrl: '' };
    }
    try {
      const bounds = mainWindow.getContentBounds();
      const img = await mainWindow.webContents.capturePage();
      if (!img || img.isEmpty()) return { ok: false, dataUrl: '' };
      return {
        ok: true,
        dataUrl: img.toDataURL(),
        width: Math.max(1, bounds.width),
        height: Math.max(1, bounds.height)
      };
    } catch (err) {
      return { ok: false, dataUrl: '', error: err?.message || 'page_capture_failed' };
    }
  });

  ipcMain.handle('nagah:capture-screen-snapshot', async () => {
    return await captureCleanDesktopSnapshot();
  });
  ipcMain.handle('nagah:set-overlay-mode', async (_evt, mode) => {
    await setDesktopOverlayMode(String(mode || 'none'));
    return { ok: true, mode: activeOverlayMode };
  });
  ipcMain.handle('nagah:trainer-action', (_evt, action) => {
    if (action === 'open_magnifier') {
      setDesktopOverlayMode('magnifier').catch(() => {});
    } else if (mainWindow && !mainWindow.isDestroyed()) {
      if (action === 'restore_for_action' || action === 'open_quick_stars' || action === 'open_fortune_wheel' || action === 'open_lab_hub') {
        if (mainWindow.isMinimized()) mainWindow.restore();
        mainWindow.show();
        mainWindow.focus();
      }
      mainWindow.webContents.send('nagah:trainer-action', action);
    }
    return true;
  });
}

function stopLaserTracking() {
  if (laserPollTimer) {
    clearInterval(laserPollTimer);
    laserPollTimer = null;
  }
}

async function captureCleanDesktopSnapshot() {
  try {
    const cursorPt = screen.getCursorScreenPoint();
    const activeDisplay = screen.getDisplayNearestPoint(cursorPt) || screen.getPrimaryDisplay();
    const { width, height } = activeDisplay.bounds;
    const scale = activeDisplay.scaleFactor || 1;
    const wasOverlayVisible = overlayWindow && !overlayWindow.isDestroyed() && overlayWindow.isVisible();
    const wasBubbleVisible = bubbleWindow && !bubbleWindow.isDestroyed() && bubbleWindow.isVisible();
    if (wasOverlayVisible) overlayWindow.setOpacity(0);
    if (wasBubbleVisible) bubbleWindow.setOpacity(0);
    if (wasOverlayVisible || wasBubbleVisible) {
      await new Promise((r) => setTimeout(r, 42));
    }
    const sources = await desktopCapturer.getSources({
      types: ['screen'],
      thumbnailSize: {
        width: Math.min(3840, Math.round(width * scale)),
        height: Math.min(2160, Math.round(height * scale))
      }
    });
    if (wasOverlayVisible && overlayWindow && !overlayWindow.isDestroyed()) {
      overlayWindow.setOpacity(1);
    }
    if (wasBubbleVisible && bubbleWindow && !bubbleWindow.isDestroyed()) {
      bubbleWindow.setOpacity(1);
    }
    const matchedSource =
      sources.find((s) => String(s.display_id) === String(activeDisplay.id)) || sources[0];
    if (!matchedSource) return { ok: false, dataUrl: '' };
    return {
      ok: true,
      dataUrl: matchedSource.thumbnail.toDataURL(),
      width,
      height,
      scaleFactor: scale,
      displayBounds: activeDisplay.bounds
    };
  } catch (err) {
    if (overlayWindow && !overlayWindow.isDestroyed()) {
      try { overlayWindow.setOpacity(1); } catch {}
    }
    if (bubbleWindow && !bubbleWindow.isDestroyed()) {
      try { bubbleWindow.setOpacity(1); } catch {}
    }
    return { ok: false, dataUrl: '', error: err?.message || 'capture_failed' };
  }
}

function createScreenOverlayWindow() {
  const cursorPt = screen.getCursorScreenPoint();
  const activeDisplay = screen.getDisplayNearestPoint(cursorPt) || screen.getPrimaryDisplay();
  const bounds = activeDisplay?.bounds || { x: 0, y: 0, width: 1366, height: 768 };
  if (overlayWindow && !overlayWindow.isDestroyed()) {
    try { overlayWindow.setBounds(bounds, false); } catch {}
    return overlayWindow;
  }
  overlayWindow = new BrowserWindow({
    x: bounds.x,
    y: bounds.y,
    width: bounds.width,
    height: bounds.height,
    frame: false,
    transparent: true,
    resizable: false,
    movable: false,
    focusable: true,
    alwaysOnTop: true,
    skipTaskbar: true,
    hasShadow: false,
    fullscreenable: false,
    backgroundColor: '#00000000',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });
  try {
    overlayWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  } catch {}
  overlayWindow.setAlwaysOnTop(true, 'floating');
  overlayWindow.loadFile(path.join(__dirname, 'screen-overlay.html'));
  overlayWindow.on('closed', () => {
    stopLaserTracking();
    overlayWindow = null;
    activeOverlayMode = 'none';
  });
  return overlayWindow;
}

async function setDesktopOverlayMode(mode) {
  const valid = ['none', 'laser', 'pen', 'highlighter', 'magnifier', 'whiteboard'];
  const next = valid.includes(mode) ? mode : 'none';
  activeOverlayMode = next;
  stopLaserTracking();

  if (next === 'none') {
    if (overlayWindow && !overlayWindow.isDestroyed()) {
      try { overlayWindow.webContents.send('nagah:overlay-mode-changed', { mode: 'none' }); } catch {}
      overlayWindow.hide();
    }
    if (bubbleWindow && !bubbleWindow.isDestroyed()) {
      try { bubbleWindow.webContents.send('nagah:overlay-mode-changed', { mode: 'none' }); } catch {}
    }
    return;
  }

  let snapshotDataUrl = '';
  let snapshotWidth = 0;
  let snapshotHeight = 0;
  if (next === 'magnifier') {
    const snap = await captureCleanDesktopSnapshot();
    snapshotDataUrl = snap?.dataUrl || '';
    snapshotWidth = snap?.width || 0;
    snapshotHeight = snap?.height || 0;
  }

  const win = createScreenOverlayWindow();
  const sendPayload = () => {
    if (!win || win.isDestroyed()) return;
    const pt = screen.getCursorScreenPoint();
    const activeDisplay = screen.getDisplayNearestPoint(pt) || screen.getPrimaryDisplay();
    const bounds = activeDisplay.bounds;
    const relX = pt.x - bounds.x;
    const relY = pt.y - bounds.y;
    if (next === 'laser') {
      win.setIgnoreMouseEvents(true, { forward: true });
      win.setAlwaysOnTop(true, 'screen-saver');
      win.showInactive();
      laserPollTimer = setInterval(() => {
        if (!overlayWindow || overlayWindow.isDestroyed() || activeOverlayMode !== 'laser') {
          stopLaserTracking();
          return;
        }
        try {
          const cur = screen.getCursorScreenPoint();
          overlayWindow.webContents.send('nagah:overlay-cursor', {
            x: cur.x - bounds.x,
            y: cur.y - bounds.y
          });
        } catch {}
      }, 24);
    } else {
      win.setIgnoreMouseEvents(false);
      win.setAlwaysOnTop(true, 'floating');
      win.show();
      win.focus();
    }
    try {
      win.webContents.send('nagah:overlay-mode-changed', {
        mode: next,
        snapshotDataUrl,
        snapshotWidth: snapshotWidth || bounds.width,
        snapshotHeight: snapshotHeight || bounds.height,
        x: relX,
        y: relY
      });
    } catch {}
    if (bubbleWindow && !bubbleWindow.isDestroyed()) {
      bubbleWindow.setAlwaysOnTop(true, 'screen-saver');
      bubbleWindow.moveTop();
      try { bubbleWindow.webContents.send('nagah:overlay-mode-changed', { mode: next }); } catch {}
    }
  };

  if (win.webContents.isLoading()) {
    win.webContents.once('did-finish-load', sendPayload);
  } else {
    sendPayload();
  }
}

let bubbleKeepAliveTimer = null;
let bubbleUserDismissed = false;
let bubbleKeepVisibleOverMain = true;
let appTray = null;

function stopBubbleKeepAlive() {
  if (bubbleKeepAliveTimer) {
    clearInterval(bubbleKeepAliveTimer);
    bubbleKeepAliveTimer = null;
  }
}

function startBubbleKeepAlive() {
  if (bubbleKeepAliveTimer) return;
  bubbleKeepAliveTimer = setInterval(() => {
    if (!bubbleWindow || bubbleWindow.isDestroyed() || !bubbleWindow.isVisible()) {
      stopBubbleKeepAlive();
      return;
    }
    try {
      bubbleWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
      bubbleWindow.setAlwaysOnTop(true, 'screen-saver', 1);
      bubbleWindow.moveTop();
    } catch {}
  }, 4000);
}

function getBubbleBottomLeftDockBounds(targetSize = 64) {
  try {
    const refDisplay =
      (bubbleWindow && !bubbleWindow.isDestroyed()
        ? screen.getDisplayMatching(bubbleWindow.getBounds())
        : null) ||
      (mainWindow && !mainWindow.isDestroyed()
        ? screen.getDisplayMatching(mainWindow.getBounds())
        : null) ||
      screen.getPrimaryDisplay();
    const area = refDisplay?.workArea || { x: 0, y: 0, width: 1366, height: 768 };
    const size = Math.max(44, Number(targetSize) || 64);
    // Compact bottom-left dock aligned cleanly near Windows 10 Start button height
    return {
      x: Math.round(area.x + 12),
      y: Math.round(Math.max(area.y + 12, area.y + area.height - size - 6)),
      width: size,
      height: size,
      area
    };
  } catch {
    return { x: 12, y: 690, width: 64, height: 64, area: { x: 0, y: 0, width: 1366, height: 768 } };
  }
}

function createFloatingBubbleWindow(showImmediately = false) {
  if (bubbleWindow && !bubbleWindow.isDestroyed()) {
    return bubbleWindow;
  }
  const bubbleSize = 64;
  const dock = getBubbleBottomLeftDockBounds(bubbleSize);

  bubbleWindow = new BrowserWindow({
    width: bubbleSize,
    height: bubbleSize,
    x: dock.x,
    y: dock.y,
    title: '',
    frame: false,
    thickFrame: false,
    transparent: true,
    resizable: false,
    maximizable: false,
    minimizable: false,
    autoHideMenuBar: true,
    alwaysOnTop: true,
    skipTaskbar: true,
    hasShadow: false,
    show: Boolean(showImmediately),
    backgroundColor: '#00000000',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });
  try {
    bubbleWindow.setMenu(null);
    bubbleWindow.setMenuBarVisibility(false);
  } catch {}

  try {
    bubbleWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  } catch {}
  bubbleWindow.setAlwaysOnTop(true, 'screen-saver', 1);
  bubbleWindow.loadFile(path.join(__dirname, 'floating-toolbar.html'));
  bubbleWindow.webContents.on('did-finish-load', () => {
    if (lastUpdateProgress && lastUpdateProgress.updatePhase !== 'idle') {
      try {
        bubbleWindow.webContents.send('nagah:update-progress', lastUpdateProgress);
      } catch {}
    }
  });
  bubbleWindow.on('closed', () => {
    stopBubbleKeepAlive();
    bubbleWindow = null;
  });
  return bubbleWindow;
}

function showFloatingBubbleSafely(opts = {}) {
  const force = Boolean(opts.force);
  if (!force && bubbleUserDismissed) return;
  const bubble = createFloatingBubbleWindow(false);
  if (!bubble || bubble.isDestroyed()) return;
  const surfaceNow = () => {
    if (!bubble || bubble.isDestroyed()) return;
    try {
      bubble.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
    } catch {}
    try {
      bubble.setAlwaysOnTop(true, 'screen-saver', 1);
      bubble.showInactive();
      bubble.moveTop();
    } catch {
      try { bubble.show(); } catch {}
    }
    startBubbleKeepAlive();
  };
  if (bubble.webContents.isLoading()) {
    bubble.webContents.once('did-finish-load', surfaceNow);
  } else {
    surfaceNow();
  }
  // Re-assert z-order after Windows minimize/switch animation completes
  setTimeout(surfaceNow, 160);
}

function getActiveWorkArea() {
  try {
    const disp =
      (mainWindow && !mainWindow.isDestroyed() ? screen.getDisplayMatching(mainWindow.getBounds()) : null) ||
      screen.getPrimaryDisplay();
    if (disp && disp.workArea && disp.workArea.width > 0 && disp.workArea.height > 0) {
      return disp.workArea;
    }
  } catch {}
  return { x: 0, y: 0, width: 1366, height: 728 };
}

function fitMainWindowToWorkArea() {
  if (!mainWindow || mainWindow.isDestroyed() || mainWindow.isFullScreen()) return;
  try {
    if (mainWindow.isMaximized()) mainWindow.unmaximize();
    const area = getActiveWorkArea();
    mainWindow.setBounds({
      x: Math.round(area.x),
      y: Math.round(area.y),
      width: Math.round(area.width),
      height: Math.round(area.height)
    });
    mainWindow._isFittedToWorkArea = true;
  } catch {}
}

function createMainWindow() {
  const appIcon = getAppIconImage();
  const initialArea = screen.getPrimaryDisplay()?.workArea || { x: 0, y: 0, width: 1366, height: 728 };
  mainWindow = new BrowserWindow({
    x: Math.round(initialArea.x),
    y: Math.round(initialArea.y),
    width: Math.round(initialArea.width),
    height: Math.round(initialArea.height),
    minWidth: 960,
    minHeight: 580,
    frame: false,
    autoHideMenuBar: true,
    backgroundColor: '#0b1120',
    title: 'النجاح للتدريب والاستشارات — تطبيق سطح المكتب (محلي + معمل)',
    icon: appIcon || getAppIconPath(),
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });
  if (appIcon && typeof mainWindow.setIcon === 'function') {
    try { mainWindow.setIcon(appIcon); } catch {}
  }
  mainWindow.setMenuBarVisibility(false);
  // Fit strictly inside display workArea so frameless window NEVER slips behind the Windows Taskbar.
  // Pressing F11 toggles true fullscreen (hiding/restoring the taskbar smoothly).
  fitMainWindowToWorkArea();
  const onDisplayChanged = () => {
    if (mainWindow && !mainWindow.isDestroyed() && mainWindow._isFittedToWorkArea && !mainWindow.isFullScreen()) {
      fitMainWindowToWorkArea();
    }
  };
  screen.on('display-metrics-changed', onDisplayChanged);
  mainWindow.once('closed', () => {
    try { screen.removeListener('display-metrics-changed', onDisplayChanged); } catch {}
  });
  showSplashScreen();

  mainWindow.webContents.on('did-finish-load', () => {
    injectAutoHideHoverBar();
    // Auto-surface the floating teaching orb over all desktops/apps unless user explicitly disabled it
    const orbCfg = readConfig();
    if (orbCfg.showFloatingOrb !== false && !bubbleUserDismissed) {
      bubbleKeepVisibleOverMain = true;
      setTimeout(() => {
        if (!bubbleUserDismissed && readConfig().showFloatingOrb !== false) {
          showFloatingBubbleSafely({ force: false });
        }
      }, 450);
    }
    if (lastUpdateProgress && lastUpdateProgress.updatePhase !== 'idle') {
      emitUpdateProgress(lastUpdateProgress);
    }
    // Detect Vercel paused screen on external origins and immediately fall back to local server (port 3000)
    const currentUrl = String(mainWindow.webContents.getURL() || '');
    if (/^https:\/\//i.test(currentUrl)) {
      mainWindow.webContents
        .executeJavaScript(`(document.body && document.body.innerText ? document.body.innerText.slice(0, 600) : '')`)
        .then(async (snippet) => {
          if (isVercelPausedText(snippet)) {
            console.warn('[NagahDesktop] Detected paused external deployment — switching to Local-First server!');
            const cfg = readConfig();
            const port = sanitizePort(cfg.port);
            await startLocalServer(port).catch(() => {});
            if (mainWindow && !mainWindow.isDestroyed()) {
              mainWindow.loadURL(buildViewUrl(`http://127.0.0.1:${port}`, cfg.defaultView)).catch(() => {});
            }
          }
        })
        .catch(() => {});
    }
  });

  mainWindow.webContents.on('did-fail-load', async (_evt, errorCode, _errorDescription, validatedURL, isMainFrame) => {
    if (!isMainFrame || errorCode === -3) return;
    if (/^https:\/\//i.test(String(validatedURL || ''))) {
      console.warn('[NagahDesktop] External origin failed to load, falling back to Local-First server:', errorCode);
      const cfg = readConfig();
      const port = sanitizePort(cfg.port);
      const boot = await startLocalServer(port).catch(() => ({ ok: false }));
      if (boot?.ok && mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.loadURL(buildViewUrl(`http://127.0.0.1:${port}`, cfg.defaultView)).catch(() => {});
      }
    }
  });

  mainWindow.on('minimize', () => {
    // Always surface the floating teaching orb on minimize unless the user explicitly hid/disabled it
    if (!bubbleUserDismissed && readConfig().showFloatingOrb !== false) {
      showFloatingBubbleSafely({ force: false });
    }
  });

  // Throttled non-blocking local + delta sync flush on window blur (never spawns heavy hidden windows)
  mainWindow.on('blur', () => {
    const now = Date.now();
    if (serverReady && now - lastBlurSyncFlushMs > 45000) {
      lastBlurSyncFlushMs = now;
      flushLocalServerSync('window_blur', 2000).catch(() => {});
    }
  });

  mainWindow.on('restore', () => {
    if (bubbleWindow && !bubbleWindow.isDestroyed() && !bubbleKeepVisibleOverMain) {
      stopBubbleKeepAlive();
      bubbleWindow.hide();
    }
  });

  mainWindow.on('focus', () => {
    if (bubbleWindow && !bubbleWindow.isDestroyed() && !bubbleKeepVisibleOverMain) {
      stopBubbleKeepAlive();
      bubbleWindow.hide();
    }
  });

  mainWindow.webContents.on('before-input-event', (_event, input) => {
    if (input.type === 'keyDown') {
      if (input.key === 'F11') {
        const nextFs = !mainWindow.isFullScreen();
        mainWindow.setFullScreen(nextFs);
        if (!nextFs) setTimeout(() => fitMainWindowToWorkArea(), 80);
      } else if ((input.control || input.meta) && input.shift && input.alt && input.key.toLowerCase() === 's') {
        openSettingsWindow();
      } else if ((input.control || input.meta) && input.shift && input.key.toLowerCase() === 'r') {
        clearAppCacheSafely({ reload: true });
      } else if ((input.control || input.meta) && input.key.toLowerCase() === 'r') {
        mainWindow.webContents.reloadIgnoringCache();
      }
    }
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
    // CRITICAL: Destroy all auxiliary/hidden windows immediately so Electron NEVER stays stuck
    // as a ghost background process holding the single-instance lock or port 3000!
    stopBubbleKeepAlive();
    stopLaserTracking();
    for (const auxWin of [bubbleWindow, overlayWindow, settingsWindow]) {
      try {
        if (auxWin && !auxWin.isDestroyed()) auxWin.destroy();
      } catch {}
    }
    bubbleWindow = null;
    overlayWindow = null;
    settingsWindow = null;
    if (process.platform !== 'darwin') {
      app.quit();
    }
  });
}

if (process.platform === 'win32') {
  app.setAppUserModelId('com.nagah.app');
}

const LAN_DISCOVERY_PORT = 47822;
let lanDiscoverySocket = null;

function startLanDiscoveryResponder() {
  if (lanDiscoverySocket) return;
  try {
    const sock = dgram.createSocket({ type: 'udp4', reuseAddr: true });
    sock.on('error', () => {});
    sock.on('message', (msg, rinfo) => {
      try {
        const text = msg.toString('utf8').trim();
        if (text !== 'NAGAH_LAN_DISCOVER') return;
        const cfg = readConfig();
        const port = cfg.port || DEFAULT_PORT;
        const ips = getLanIps();
        const remoteParts = String(rinfo.address || '').split('.');
        const matchingIp =
          ips.find((ip) => {
            const p = ip.split('.');
            return p.length === 4 && remoteParts.length === 4 && p[0] === remoteParts[0] && p[1] === remoteParts[1] && p[2] === remoteParts[2];
          }) || ips[0] || '';
        if (!matchingIp) return;
        const reply = Buffer.from(JSON.stringify({
          service: 'nagah-lan-server',
          url: `http://${matchingIp}:${port}`,
          port,
          ip: matchingIp
        }));
        sock.send(reply, rinfo.port, rinfo.address, () => {});
      } catch {}
    });
    sock.bind(LAN_DISCOVERY_PORT, '0.0.0.0', () => {
      try { sock.setBroadcast(true); } catch {}
    });
    lanDiscoverySocket = sock;
  } catch {}
}

function stopLanDiscoveryResponder() {
  if (lanDiscoverySocket) {
    try { lanDiscoverySocket.close(); } catch {}
    lanDiscoverySocket = null;
  }
}

function ensureHealthyDesktopShortcut() {
  if (process.platform !== 'win32' || !app.isPackaged) return;
  try {
    const exePath = process.execPath;
    if (!exePath || !fs.existsSync(exePath)) return;
    const exeDir = path.dirname(exePath);
    const userDesktop = app.getPath('desktop');
    const legacyDuplicateNames = ['Nagah.lnk', 'Nagah Desktop.lnk', 'Nagah Desktop Hub.lnk'];
    for (const dupName of legacyDuplicateNames) {
      const dupPath = path.join(userDesktop, dupName);
      if (fs.existsSync(dupPath)) {
        try { fs.unlinkSync(dupPath); } catch {}
      }
    }
    const shortcutPath = path.join(userDesktop, 'النجاح للتدريب والاستشارات.lnk');
    const iconCandidate = fs.existsSync(path.join(exeDir, 'resources', 'icon.ico'))
      ? path.join(exeDir, 'resources', 'icon.ico')
      : exePath;

    let needsRepair = !fs.existsSync(shortcutPath);
    if (!needsRepair && typeof shell.readShortcutLink === 'function') {
      try {
        const existing = shell.readShortcutLink(shortcutPath);
        const existingTarget = String(existing?.target || '').toLowerCase();
        const activeTarget = String(exePath).toLowerCase();
        const pointsToStaleProgramFiles =
          existingTarget.includes('\\program files\\nagah\\') && !activeTarget.includes('\\program files\\nagah\\');
        if (!existingTarget || !fs.existsSync(existing.target) || existingTarget.includes('msedge_proxy') || pointsToStaleProgramFiles) {
          needsRepair = true;
        }
      } catch {
        needsRepair = true;
      }
    }
    if (needsRepair && typeof shell.writeShortcutLink === 'function') {
      shell.writeShortcutLink(shortcutPath, 'create', {
        target: exePath,
        cwd: exeDir,
        icon: iconCandidate,
        iconIndex: 0,
        description: 'تطبيق سطح المكتب المحلي - النجاح للتدريب والاستشارات'
      });
    }
  } catch {}
}

function setupAppTrayAndShortcuts() {
  try {
    if (!appTray) {
      const icon = getAppIconImage();
      const trayIcon = icon
        ? (process.platform === 'win32' ? icon.resize({ width: 16, height: 16 }) : icon)
        : nativeImage.createEmpty();
      appTray = new Tray(trayIcon);
      appTray.setToolTip('النجاح للتدريب والاستشارات — الزر العائم وأدوات الشرح (Ctrl+Alt+N)');
      const trayMenu = Menu.buildFromTemplate([
        {
          label: '✨ إظهار / إخفاء الزر العائم (Ctrl+Alt+N)',
          click: () => {
            if (bubbleWindow && !bubbleWindow.isDestroyed() && bubbleWindow.isVisible()) {
              bubbleUserDismissed = true;
              bubbleKeepVisibleOverMain = false;
              stopBubbleKeepAlive();
              bubbleWindow.hide();
            } else {
              bubbleUserDismissed = false;
              bubbleKeepVisibleOverMain = true;
              showFloatingBubbleSafely({ force: true });
            }
          }
        },
        {
          label: '✏️ قلم الشرح على الشاشة (Ctrl+Alt+S)',
          click: () => {
            bubbleUserDismissed = false;
            bubbleKeepVisibleOverMain = true;
            showFloatingBubbleSafely({ force: true });
            const nextMode = activeOverlayMode === 'pen' ? 'none' : 'pen';
            setDesktopOverlayMode(nextMode).catch(() => {});
          }
        },
        { type: 'separator' },
        {
          label: '🪟 فتح نافذة منصة النجاح',
          click: () => {
            if (mainWindow && !mainWindow.isDestroyed()) {
              if (mainWindow.isMinimized()) mainWindow.restore();
              mainWindow.show();
              mainWindow.focus();
            }
          }
        },
        {
          label: '⚙️ إعدادات تطبيق سطح المكتب',
          click: () => openSettingsWindow()
        },
        { type: 'separator' },
        {
          label: '✕ إغلاق التطبيق نهائياً',
          click: () => app.quit()
        }
      ]);
      appTray.setContextMenu(trayMenu);
      appTray.on('click', () => {
        bubbleUserDismissed = false;
        bubbleKeepVisibleOverMain = true;
        showFloatingBubbleSafely({ force: true });
      });
    }
  } catch (err) {
    console.warn('[NagahDesktop] Tray init warning:', err?.message || err);
  }

  try {
    globalShortcut.register('CommandOrControl+Alt+N', () => {
      if (bubbleWindow && !bubbleWindow.isDestroyed() && bubbleWindow.isVisible()) {
        bubbleUserDismissed = true;
        bubbleKeepVisibleOverMain = false;
        stopBubbleKeepAlive();
        bubbleWindow.hide();
      } else {
        bubbleUserDismissed = false;
        bubbleKeepVisibleOverMain = true;
        showFloatingBubbleSafely({ force: true });
      }
    });
    globalShortcut.register('CommandOrControl+Alt+S', () => {
      bubbleUserDismissed = false;
      bubbleKeepVisibleOverMain = true;
      showFloatingBubbleSafely({ force: true });
      const nextMode = activeOverlayMode === 'pen' ? 'none' : 'pen';
      setDesktopOverlayMode(nextMode).catch(() => {});
    });
  } catch (err) {
    console.warn('[NagahDesktop] Global shortcut warning:', err?.message || err);
  }
}

app.whenReady().then(async () => {
  if (!gotSingleInstanceLock) return;
  ensureHealthyDesktopShortcut();
  const currentCfg = readConfig();
  bubbleKeepVisibleOverMain = currentCfg.showFloatingOrb !== false;
  const appVer = app.getVersion();
  if (currentCfg.lastAppVersion !== appVer) {
    await clearAppCacheSafely({ reload: false });
    writeConfig({ lastAppVersion: appVer });
  }
  registerIpc();
  await ensureDataDirSelectedOnFirstRun();
  startLanDiscoveryResponder();
  createMainWindow();
  buildAppMenu();
  setupAppTrayAndShortcuts();
  setupAutoUpdater();
  await navigateToActiveMode();
  // Re-dock floating orb cleanly if user plugs/unplugs a projector or switches displays
  const redockBubbleOnDisplayChange = () => {
    if (bubbleWindow && !bubbleWindow.isDestroyed() && bubbleWindow.isVisible()) {
      try {
        const dock = getBubbleBottomLeftDockBounds(64);
        bubbleWindow.setBounds({ x: dock.x, y: dock.y, width: 64, height: 64 }, false);
        bubbleWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
        bubbleWindow.setAlwaysOnTop(true, 'screen-saver', 1);
      } catch {}
    }
  };
  screen.on('display-added', redockBubbleOnDisplayChange);
  screen.on('display-removed', redockBubbleOnDisplayChange);

  // Lightweight LAN IP watcher (every 60s, skips while minimized/destroyed to reduce CPU wakeups)
  let lastKnownLanIpsKey = getLanIps().join(',');
  lanIpWatcherTimer = setInterval(() => {
    if (!mainWindow || mainWindow.isDestroyed() || mainWindow.isMinimized()) return;
    const nextIps = getLanIps();
    const nextKey = nextIps.join(',');
    if (nextKey && nextKey !== lastKnownLanIpsKey) {
      lastKnownLanIpsKey = nextKey;
      const port = sanitizePort(readConfig().port);
      const lanUrl = `http://${nextIps[0]}:${port}`;
      writeHubState({ lastLanUrl: lanUrl, lanIps: nextIps });
      mainWindow.webContents
        .executeJavaScript(
          `window.dispatchEvent(new CustomEvent('nagah-lan-ip-changed', { detail: ${JSON.stringify({ ips: nextIps, lanUrl })} }));`
        )
        .catch(() => {});
    }
  }, 60000);

  // Startup + low-frequency update check via version.json / GitHub Releases (no heavy background polling)
  setTimeout(() => {
    triggerUpdateCheck(false).catch(() => {});
  }, 12000);
  updateCheckIntervalTimer = setInterval(() => {
    triggerUpdateCheck(false).catch(() => {});
  }, 2 * 60 * 60 * 1000);
});

app.on('activate', () => {
  if (!gotSingleInstanceLock) return;
  if (!mainWindow || mainWindow.isDestroyed()) {
    createMainWindow();
    navigateToActiveMode().catch(() => {});
  } else {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.show();
    mainWindow.focus();
  }
});

function cleanupDesktopTimersAndProcesses() {
  stopBubbleKeepAlive();
  stopLaserTracking();
  try {
    globalShortcut.unregisterAll();
  } catch {}
  if (appTray) {
    try { appTray.destroy(); } catch {}
    appTray = null;
  }
  if (lanIpWatcherTimer) {
    clearInterval(lanIpWatcherTimer);
    lanIpWatcherTimer = null;
  }
  if (updateCheckIntervalTimer) {
    clearInterval(updateCheckIntervalTimer);
    updateCheckIntervalTimer = null;
  }
  if (forceExitSafetyTimer) {
    clearTimeout(forceExitSafetyTimer);
    forceExitSafetyTimer = null;
  }
  for (const auxWin of [bubbleWindow, overlayWindow, settingsWindow]) {
    try {
      if (auxWin && !auxWin.isDestroyed()) auxWin.destroy();
    } catch {}
  }
  bubbleWindow = null;
  overlayWindow = null;
  settingsWindow = null;
  stopLanDiscoveryResponder();
  stopLocalServer();
  try {
    app.releaseSingleInstanceLock();
  } catch {}
}

app.on('before-quit', (event) => {
  if (isInstallingUpdateRestart) {
    cleanupDesktopTimersAndProcesses();
    return;
  }
  if (!isQuittingAfterSync && serverReady) {
    event.preventDefault();
    isQuittingAfterSync = true;
    // Release single-instance lock immediately so reopening via desktop shortcut never gets blocked during shutdown
    try {
      app.releaseSingleInstanceLock();
    } catch {}
    // Hard 2.0s safety exit so Electron can NEVER hang as a ghost process in Task Manager
    forceExitSafetyTimer = setTimeout(() => {
      cleanupDesktopTimersAndProcesses();
      process.exit(0);
    }, 2000);
    // Bounded 1.2s flush so pending local writes complete cleanly without delaying reopen
    flushLocalServerSync('before_quit', 1200)
      .catch(() => {})
      .finally(() => {
        if (!isQuittingAfterSync) return; // Cancelled by second-instance reopen
        cleanupDesktopTimersAndProcesses();
        app.exit(0);
      });
    return;
  }
  cleanupDesktopTimersAndProcesses();
});

app.on('will-quit', () => {
  try {
    app.releaseSingleInstanceLock();
  } catch {}
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
