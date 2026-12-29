const { app, BrowserWindow, Menu, ipcMain, shell, clipboard, dialog, session, nativeImage, screen, desktopCapturer } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
const http = require('http');
const https = require('https');
const dgram = require('dgram');
const { spawn } = require('child_process');
const { runGoogleOAuthLoopback, isLoopbackOAuthConfigured } = require('./googleOAuthLoopback.cjs');

let autoUpdater = null;
try {
  ({ autoUpdater } = require('electron-updater'));
} catch {
  // Optional during local unpackaged testing
}

const DEFAULT_PORT = 3000;
const DEFAULT_CLOUD_URL = 'https://ngah.vercel.app';
const CONFIG_FILE = () => path.join(app.getPath('userData'), 'nagah-desktop-config.json');
const HUB_STATE_FILE = () => path.join(app.getPath('userData'), 'hub-state.json');
const DATA_DIR = () => path.join(app.getPath('userData'), 'nagah-data');

function isDeadEphemeralUrl(url) {
  const s = String(url || '').toLowerCase();
  return (
    s.includes('ais-dev-') ||
    s.includes('ais-pre-') ||
    s.includes('7wkppak7c63am6ebvulppu') ||
    s.includes('nagah-ms.vercel.app')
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
    const p = path.join(__dirname, 'icon.png');
    if (fs.existsSync(p)) {
      return `data:image/png;base64,${fs.readFileSync(p).toString('base64')}`;
    }
  } catch {
    // ignore
  }
  return '';
}

function showSplashScreen(statusText = 'جاري تشغيل منصة النجاح للتدريب والاستشارات...') {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  const logoUri = getLogoDataUri();
  const html = `<!doctype html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8"><style>
  body { margin:0; height:100vh; display:flex; align-items:center; justify-content:center; font-family:"Segoe UI",Tahoma,sans-serif; background:radial-gradient(circle at top,#1e293b,#0b1120 70%); color:#f8fafc; overflow:hidden; }
  .card { text-align:center; padding:36px 44px; border-radius:28px; background:rgba(15,23,42,0.85); border:1px solid rgba(245,158,11,0.35); box-shadow:0 24px 60px rgba(0,0,0,0.45); max-width:440px; }
  .logo { width:112px; height:112px; border-radius:50%; background:#fff; padding:6px; border:3px solid #f59e0b; box-shadow:0 0 35px rgba(245,158,11,0.35); object-fit:contain; margin:0 auto 18px; display:block; }
  h1 { margin:0 0 8px; font-size:21px; font-weight:800; color:#fef3c7; }
  p { margin:0 0 20px; font-size:13px; color:#cbd5e1; }
  .spin { width:34px; height:34px; border:3.5px solid rgba(245,158,11,0.2); border-top-color:#f59e0b; border-radius:50%; animation:sp .85s linear infinite; margin:0 auto; }
  @keyframes sp { to { transform:rotate(360deg); } }
</style></head><body><div class="card">
  ${logoUri ? `<img class="logo" src="${logoUri}" alt="النجاح">` : ''}
  <h1>النجاح للتدريب والاستشارات</h1>
  <p>${statusText}</p>
  <div class="spin"></div>
</div></body></html>`;
  mainWindow.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`).catch(() => {});
}

let mainWindow = null;
let settingsWindow = null;
let bubbleWindow = null;
let overlayWindow = null;
let activeOverlayMode = 'none';
let laserPollTimer = null;
let serverProcess = null;
let serverReady = false;
let lastServerError = '';
let lastBlurSyncFlushMs = 0;
let isQuittingAfterSync = false;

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
        settingsPin: '2026',
        ...parsed,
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
    settingsPin: '2026'
  };
}

function writeConfig(patch) {
  const next = { ...readConfig(), ...patch };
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
  const packagedPath = path.join(process.resourcesPath, 'server-runtime');
  if (fs.existsSync(path.join(packagedPath, 'server.cjs'))) return packagedPath;
  const devRuntimePath = path.join(__dirname, 'server-runtime');
  if (fs.existsSync(path.join(devRuntimePath, 'server.cjs'))) return devRuntimePath;
  const rootFallback = path.join(__dirname, '..');
  if (fs.existsSync(path.join(rootFallback, 'server.cjs'))) return rootFallback;
  return null;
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
      res.resume();
      // Treat 404 and 5xx as dead/unreachable so dead cloud URLs trigger instant LAN fallback
      resolve(res.statusCode >= 200 && res.statusCode < 400);
    });
    req.on('error', () => resolve(false));
    req.on('timeout', () => {
      req.destroy();
      resolve(false);
    });
  });
}

function checkHealth(port) {
  return probeUrlHealth(`http://127.0.0.1:${port}`, 1500);
}

async function discoverExistingLocalOrLanServer(port) {
  const hubState = readHubState();
  const candidates = [];
  const seen = new Set();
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
  add(`http://127.0.0.1:${port}`);
  for (const ip of getLanIps()) {
    add(`http://${ip}:${port}`);
  }
  for (const url of candidates) {
    if (await probeUrlHealth(url, 1200)) {
      return url;
    }
  }
  return null;
}

async function waitForServer(port, timeoutMs = 60000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (await checkHealth(port)) return true;
    if (!serverProcess) return false;
    await new Promise((r) => setTimeout(r, 400));
  }
  return false;
}

function stopLocalServer() {
  if (serverProcess) {
    try {
      serverProcess.kill('SIGTERM');
    } catch {
      // ignore
    }
    serverProcess = null;
  }
  serverReady = false;
}

let startLocalServerPromise = null;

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

  // Link runtimeDir/data -> userData/nagah-data so local data persists across auto-updates
  const runtimeDataLink = path.join(runtimeDir, 'data');
  try {
    if (!fs.existsSync(runtimeDataLink)) {
      fs.symlinkSync(dataPath, runtimeDataLink, process.platform === 'win32' ? 'junction' : 'dir');
    } else if (!fs.lstatSync(runtimeDataLink).isSymbolicLink()) {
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
  // Always keep Hybrid Cloud Sync enabled unless user explicitly selected pure offline_only,
  // so Local LAN (0-quota for lab PCs) + Cloud (Vercel/Home PCs) + Google Drive stay unified!
  const hybridSyncFlag = activeCfg.mode === 'local' ? '0' : '1';
  serverProcess = spawn(process.execPath, [path.join(runtimeDir, 'server.cjs')], {
    cwd: runtimeDir,
    env: {
      ...process.env,
      ELECTRON_RUN_AS_NODE: '1',
      NODE_ENV: 'production',
      PORT: String(port),
      DEFAULT_APP_PORT: String(port),
      NAGAH_LOCAL_DATA_DIR: dataPath,
      NAGAH_HYBRID_SYNC: hybridSyncFlag,
      ...(detectedLanUrl ? { NAGAH_LOCAL_LAN_URL: detectedLanUrl } : {}),
      NAGAH_CLOUD_URL: normalizeUrl(activeCfg.cloudUrl || DEFAULT_CLOUD_URL)
    },
    stdio: ['ignore', 'pipe', 'pipe']
  });

  serverProcess.stdout?.on('data', (d) => console.log('[LocalServer]', d.toString().trim()));
  serverProcess.stderr?.on('data', (d) => {
    const txt = d.toString().trim();
    if (txt) lastServerError = txt.slice(0, 300);
    console.error('[LocalServer ERR]', txt);
  });
  serverProcess.on('exit', (code) => {
    console.log(`[LocalServer] exited with code ${code}`);
    serverReady = false;
    serverProcess = null;
  });

    const ok = await waitForServer(port, 60000);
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

  if (cfg.mode === 'cloud') {
    // Start local LAN server silently in background so lab PCs on http://<LAN_IP>:3000/lab work zero-touch
    startLocalServer(port).catch(() => {});
    showSplashScreen('جاري التحقق السريع من المنصة السحابية...');
    const cloudCandidates = [];
    const seenCloud = new Set();
    const pushCloud = (u) => {
      const cleanU = String(u || '').trim().replace(/\/+$/, '');
      if (!cleanU || isDeadEphemeralUrl(cleanU) || seenCloud.has(cleanU)) return;
      seenCloud.add(cleanU);
      cloudCandidates.push(cleanU);
    };
    if (cloudTarget && cloudTarget !== DEFAULT_CLOUD_URL) {
      pushCloud(cloudTarget);
    }
    pushCloud(DEFAULT_CLOUD_URL);
    for (const candidate of cloudCandidates) {
      const cloudReachable = await probeUrlHealth(candidate, 2200);
      if (cloudReachable) {
        writeHubState({ lastWorkingServerUrl: candidate, lastWorkingChannel: 'cloud' });
        await mainWindow.loadURL(buildViewUrl(candidate, cfg.defaultView));
        return;
      }
    }
    // Silent fallback to local LAN server
    const existingLan = await discoverExistingLocalOrLanServer(port);
    if (existingLan) {
      serverReady = true;
      writeHubState({ lastWorkingServerUrl: existingLan, lastWorkingChannel: 'local' });
      await mainWindow.loadURL(buildViewUrl(existingLan, cfg.defaultView));
      return;
    }
  }

  // If the local or LAN server is already healthy, navigate immediately without flicker or splash
  const existingLocal = await discoverExistingLocalOrLanServer(port);
  if (existingLocal) {
    serverReady = true;
    writeHubState({ lastWorkingServerUrl: existingLocal, lastWorkingChannel: 'local' });
    await mainWindow.loadURL(buildViewUrl(existingLocal, cfg.defaultView));
    return;
  }

  const isHybrid = cfg.mode !== 'local';
  showSplashScreen(
    isHybrid
      ? 'جاري تشغيل الوضع المزدوج (سيرفر المعمل المحلي LAN + المزامنة السحابية)...'
      : 'جاري تشغيل السيرفر المحلي (LAN) داخل السنتر...'
  );
  const res = await startLocalServer(port);
  if (res.ok || (await checkHealth(port))) {
    serverReady = true;
    const localBase = `http://127.0.0.1:${port}`;
    writeHubState({ lastWorkingServerUrl: localBase, lastWorkingChannel: 'local' });
    await mainWindow.loadURL(buildViewUrl(localBase, cfg.defaultView));
    return;
  }

  // Never show an intrusive OS timeout popup dialog — render a clean inline retry view that auto-connects when ready
  const logoUri = getLogoDataUri();
  const safeErr = String(res.error || 'جاري إعادة محاولة تشغيل السيرفر المحلي...').replace(/[<>]/g, '');
  const html = `<!doctype html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8"><style>
  body { margin:0; height:100vh; display:flex; align-items:center; justify-content:center; font-family:"Segoe UI",Tahoma,sans-serif; background:radial-gradient(circle at top,#1e293b,#0b1120 70%); color:#f8fafc; }
  .card { text-align:center; padding:32px 38px; border-radius:24px; background:rgba(15,23,42,0.92); border:1px solid rgba(245,158,11,0.4); box-shadow:0 24px 60px rgba(0,0,0,0.45); max-width:440px; }
  .logo { width:92px; height:92px; border-radius:50%; background:#fff; padding:4px; border:3px solid #f59e0b; margin:0 auto 14px; display:block; }
  h1 { margin:0 0 8px; font-size:18px; font-weight:800; color:#fef3c7; }
  p { margin:0 0 18px; font-size:12.5px; color:#cbd5e1; line-height:1.6; }
  .btns { display:flex; gap:10px; justify-content:center; flex-wrap:wrap; }
  button { border:none; border-radius:12px; padding:10px 18px; font-family:inherit; font-weight:700; font-size:13px; cursor:pointer; }
  .p { background:#f59e0b; color:#0f172a; }
  .s { background:rgba(255,255,255,0.12); color:#fff; }
</style></head><body><div class="card">
  ${logoUri ? `<img class="logo" src="${logoUri}" alt="النجاح">` : ''}
  <h1>جاري تجهيز السيرفر المحلي (LAN)...</h1>
  <p>${safeErr}</p>
  <div class="btns">
    <button class="p" onclick="window.nagahDesktop?.switchMode('hybrid')">إعادة المحاولة الآن</button>
    <button class="s" onclick="window.nagahDesktop?.switchMode('cloud')">فتح الوضع السحابي مؤقتاً</button>
  </div>
</div><script>
  setInterval(function(){
    fetch('http://127.0.0.1:${port}/api/health').then(function(r){
      if(r.ok) window.location.href = '${buildViewUrl(`http://127.0.0.1:${port}`, cfg.defaultView)}';
    }).catch(function(){});
  }, 2000);
</script></body></html>`;
  mainWindow.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`).catch(() => {});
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
  if (!mainWindow || mainWindow.isDestroyed()) return;
  const logoUri = getLogoDataUri();

  const script = `
  (function() {
    if (document.getElementById('nagah-desktop-hover-host')) return;
    if (!window.nagahDesktop) return;

    const host = document.createElement('div');
    host.id = 'nagah-desktop-hover-host';
    host.style.cssText = 'position:fixed;top:0;left:0;right:0;height:6px;z-index:2147483647;pointer-events:auto;background:transparent;';

    const bar = document.createElement('div');
    bar.id = 'nagah-desktop-hover-bar';
    bar.setAttribute('dir', 'rtl');
    bar.style.cssText = [
      'position:fixed',
      'top:0',
      'left:16px',
      'transform:translateY(-115%)',
      'opacity:0',
      'transition:transform 220ms cubic-bezier(0.22,1,0.36,1), opacity 180ms ease, background-color 180ms ease, border-color 180ms ease',
      'z-index:2147483647',
      'display:flex',
      'align-items:center',
      'gap:6px',
      'padding:5px 10px',
      'border-radius:0 0 16px 16px',
      'background:rgba(255, 255, 255, 0.78)',
      'backdrop-filter:blur(18px) saturate(165%)',
      '-webkit-backdrop-filter:blur(18px) saturate(165%)',
      'border:1px solid rgba(255, 255, 255, 0.72)',
      'border-top:none',
      'box-shadow:0 12px 30px rgba(15, 23, 42, 0.16), inset 0 1px 0 rgba(255, 255, 255, 0.75)',
      'color:#0f172a',
      'font-family:"Segoe UI",Tahoma,sans-serif',
      'font-size:11px',
      'font-weight:700',
      'user-select:none',
      'pointer-events:auto'
    ].join(';');

    const winBtnStyle = 'border:none;color:#ffffff;width:27px;height:25px;border-radius:9px;cursor:pointer;font-size:12px;font-weight:800;display:inline-flex;align-items:center;justify-content:center;transition:transform 140ms ease, filter 140ms ease, box-shadow 140ms ease;-webkit-app-region:no-drag;box-shadow:inset 0 1px 0 rgba(255,255,255,0.45), 0 3px 6px rgba(15,23,42,0.22);';

    const brand = document.createElement('div');
    brand.style.cssText = 'display:inline-flex;align-items:center;gap:6px;padding:0 5px;-webkit-app-region:drag;cursor:grab;';
    brand.innerHTML = ${JSON.stringify(logoUri ? `<img src="${logoUri}" style="width:20px;height:20px;border-radius:50%;background:#fff;padding:1.5px;object-fit:contain;box-shadow:0 2px 6px rgba(15,23,42,0.2), inset 0 1px 0 rgba(255,255,255,0.9);" />` : '')} + '<span id="nagah-hover-bar-label" style="color:#0f172a;font-size:11px;font-weight:800;">النجاح</span>';
    bar.appendChild(brand);

    const applyBarThemeColors = () => {
      const isDark = document.documentElement.classList.contains('dark') || document.body?.classList.contains('dark');
      const labelEl = bar.querySelector('#nagah-hover-bar-label');
      if (isDark) {
        bar.style.background = 'rgba(15, 23, 42, 0.78)';
        bar.style.borderColor = 'rgba(255, 255, 255, 0.16)';
        bar.style.boxShadow = '0 12px 32px rgba(0, 0, 0, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.14)';
        bar.style.color = '#f8fafc';
        if (labelEl) labelEl.style.color = '#fde68a';
      } else {
        bar.style.background = 'rgba(255, 255, 255, 0.80)';
        bar.style.borderColor = 'rgba(148, 163, 184, 0.38)';
        bar.style.boxShadow = '0 12px 30px rgba(15, 23, 42, 0.14), inset 0 1px 0 rgba(255, 255, 255, 0.88)';
        bar.style.color = '#0f172a';
        if (labelEl) labelEl.style.color = '#0f172a';
      }
    };

    const makeBtn = (label, title, onClick, gradBg, hoverGradBg) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = label;
      b.title = title;
      b.style.cssText = winBtnStyle + 'background:' + gradBg + ';';
      b.onmouseenter = () => { b.style.background = hoverGradBg; b.style.transform = 'translateY(-1px)'; };
      b.onmouseleave = () => { b.style.background = gradBg; b.style.transform = 'translateY(0)'; };
      b.onclick = (e) => { e.stopPropagation(); onClick(); };
      return b;
    };

    // Settings, mode, portal/permissions & update controls are intentionally hidden from this bar
    // Admin shortcut: Ctrl + Shift + Alt + S
    bar.appendChild(makeBtn('🔄', 'إعادة تحميل الصفحة', () => window.nagahDesktop.reloadWindow(), 'linear-gradient(145deg,#14b8a6,#0f766e)', 'linear-gradient(145deg,#2dd4bf,#0d9488)'));
    bar.appendChild(makeBtn('—', 'تصغير النافذة', () => window.nagahDesktop.minimizeWindow(), 'linear-gradient(145deg,#64748b,#475569)', 'linear-gradient(145deg,#94a3b8,#475569)'));
    bar.appendChild(makeBtn('▢', 'تكبير / استعادة', () => window.nagahDesktop.toggleMaximizeWindow(), 'linear-gradient(145deg,#3b82f6,#1d4ed8)', 'linear-gradient(145deg,#60a5fa,#2563eb)'));
    bar.appendChild(makeBtn('✕', 'إغلاق التطبيق', () => window.nagahDesktop.closeWindow(), 'linear-gradient(145deg,#f43f5e,#be123c)', 'linear-gradient(145deg,#fb7185,#e11d48)'));

    applyBarThemeColors();
    try {
      const themeObserver = new MutationObserver(applyBarThemeColors);
      themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    } catch {}

    let hideTimer = null;
    const show = () => {
      if (hideTimer) { clearTimeout(hideTimer); hideTimer = null; }
      applyBarThemeColors();
      bar.style.transform = 'translateY(0)';
      bar.style.opacity = '1';
    };
    const scheduleHide = () => {
      if (hideTimer) clearTimeout(hideTimer);
      hideTimer = setTimeout(() => {
        bar.style.transform = 'translateY(-115%)';
        bar.style.opacity = '0';
      }, 420);
    };

    host.addEventListener('mouseenter', show);
    bar.addEventListener('mouseenter', show);
    host.addEventListener('mouseleave', scheduleHide);
    bar.addEventListener('mouseleave', scheduleHide);

    document.addEventListener('mousemove', (e) => {
      if (e.clientY <= 4 && e.clientX <= 220) show();
    }, { passive: true });

    document.documentElement.appendChild(host);
    document.documentElement.appendChild(bar);
  })();
  `;
  mainWindow.webContents.executeJavaScript(script).catch(() => {});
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

async function fetchFallbackManifestStatus() {
  try {
    const cfg = readConfig();
    const rawBase = normalizeUrl(cfg.cloudUrl || DEFAULT_CLOUD_URL || 'https://ngah.vercel.app').replace(/\/$/, '');
    const base = isDeadEphemeralUrl(rawBase) ? DEFAULT_CLOUD_URL : rawBase;
    const resp = await fetch(`${base}/api/lab-agents/manifest?app=nagah`, {
      method: 'GET',
      signal: AbortSignal.timeout(2000)
    });
    if (!resp.ok) return null;
    const data = await resp.json().catch(() => null);
    if (!data?.manifest?.version) return null;
    return data.manifest;
  } catch {
    return null;
  }
}

function setupAutoUpdater() {
  if (!autoUpdater || !app.isPackaged) return;
  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;
  autoUpdater.disableDifferentialDownload = false; // Fast blockmap delta updates (only changed bytes!)
  autoUpdater.allowDowngrade = false;
  autoUpdater.fullChangelog = false;

  autoUpdater.on('checking-for-update', () => {
    emitUpdateProgress({
      updatePhase: 'verifying',
      downloadProgressPct: 8,
      tooltipText: 'جارٍ التحقق من وجود تحديث تفاضلي سريع...',
      bannerVisible: true
    });
  });

  autoUpdater.on('update-available', (info) => {
    saveRollbackSnapshot('before-download');
    emitUpdateProgress({
      updatePhase: 'downloading',
      downloadProgressPct: 12,
      stagedVersion: info?.version || null,
      tooltipText: `جارٍ تنزيل التحديث التفاضلي السريع (${info?.version || 'جديد'})...`,
      bannerVisible: true
    });
  });

  autoUpdater.on('update-not-available', () => {
    emitUpdateProgress({
      updatePhase: 'idle',
      downloadProgressPct: 100,
      stagedVersion: null,
      tooltipText: `الإصدار الحالي (${app.getVersion()}) محدّث بالكامل`,
      bannerVisible: false
    });
  });

  autoUpdater.on('download-progress', (progressObj) => {
    const pct = Math.max(0, Math.min(100, Math.round(Number(progressObj?.percent) || 0)));
    const kbps = progressObj?.bytesPerSecond ? Math.round(Number(progressObj.bytesPerSecond) / 1024) : 0;
    const speedSuffix = kbps > 0 ? ` (${kbps >= 1024 ? (kbps / 1024).toFixed(1) + ' MB/s' : kbps + ' KB/s'})` : '';
    emitUpdateProgress({
      updatePhase: 'downloading',
      downloadProgressPct: pct,
      tooltipText: `تحديث تفاضلي سريع ${pct}%${speedSuffix}`,
      bannerVisible: true
    });
  });

  autoUpdater.on('update-downloaded', async (info) => {
    saveRollbackSnapshot('before-install');
    emitUpdateProgress({
      updatePhase: 'installed',
      downloadProgressPct: 100,
      stagedVersion: info?.version || null,
      tooltipText: `اكتمل التحديث (${info?.version || ''}) — جاهز لإعادة التشغيل`,
      bannerVisible: true
    });
    const res = await dialog.showMessageBox({
      type: 'info',
      title: 'التحديث جاهز للتثبيت',
      message: `تم تنزيل الإصدار الجديد (${info?.version || ''}) بنجاح.`,
      detail: 'اختر إعادة التشغيل الآن لتثبيت التحديث، أو استمر في العمل وسيتم التثبيت تلقائياً عند إغلاق التطبيق.',
      buttons: ['إعادة التشغيل الآن', 'لاحقاً (عند الإغلاق)'],
      defaultId: 0
    });
    if (res.response === 0) {
      stopLocalServer();
      autoUpdater.quitAndInstall(true, true);
    }
  });

  autoUpdater.on('error', (err) => {
    const msg = String(err?.message || err);
    console.warn('[AutoUpdater]', msg);
    emitUpdateProgress({
      updatePhase: 'failed',
      downloadProgressPct: 0,
      tooltipText: `تعذر التحديث: ${msg.slice(0, 80)}`,
      bannerVisible: false
    });
  });
}

async function triggerUpdateCheck(manual = false) {
  const currentVersion = app.getVersion();
  // Zero-cloud-quota policy: silent startup checks talk ONLY to GitHub Releases via electron-updater (0% Vercel/Firestore quota).
  if (!manual && (!autoUpdater || !app.isPackaged)) {
    return { ok: true, currentVersion, latestVersion: currentVersion, updateAvailable: false };
  }
  if (!autoUpdater || !app.isPackaged) {
    const manifest = await fetchFallbackManifestStatus();
    if (manifest && compareSemverStr(manifest.version, currentVersion) > 0) {
      emitUpdateProgress({
        updatePhase: 'verifying',
        downloadProgressPct: 100,
        stagedVersion: manifest.version,
        tooltipText: `يتوفر إصدار جديد (${manifest.version})`,
        bannerVisible: true
      });
      if (manual && mainWindow) {
        dialog.showMessageBox(mainWindow, {
          type: 'info',
          title: 'تحديث جديد متاح',
          message: `يتوفر إصدار جديد (${manifest.version}) مقارنة بإصدارك الحالي (${currentVersion}).`,
          detail: 'التثبيت التلقائي يعمل بعد تشغيل نسخة الـ .exe المثبتة.'
        });
      }
      return {
        ok: true,
        currentVersion,
        latestVersion: manifest.version,
        updateAvailable: true,
        releaseNotes: manifest.notes || undefined,
        downloadUrl: manifest.downloadUrl || 'https://github.com/m-bkeet/Nagah/releases/latest'
      };
    }
    if (manual && mainWindow) {
      emitUpdateProgress({
        updatePhase: 'idle',
        downloadProgressPct: 100,
        tooltipText: `الإصدار ${currentVersion} محدّث`,
        bannerVisible: false
      });
      dialog.showMessageBox(mainWindow, {
        type: 'info',
        title: 'التحديث التلقائي',
        message: `أنت على أحدث إصدار متاح (${currentVersion}). يعمل التحديث التلقائي الصامت عبر GitHub Releases في نسخة الـ .exe المثبتة.`
      });
    }
    return { ok: true, currentVersion, latestVersion: currentVersion, updateAvailable: false };
  }
  try {
    const result = await autoUpdater.checkForUpdates();
    const remoteVer = String(result?.updateInfo?.version || '').trim();
    const hasUpdate = Boolean(remoteVer && compareSemverStr(remoteVer, currentVersion) > 0);
    if (hasUpdate) {
      return {
        ok: true,
        currentVersion,
        latestVersion: remoteVer,
        updateAvailable: true,
        releaseNotes: typeof result?.updateInfo?.releaseNotes === 'string' ? result.updateInfo.releaseNotes : undefined,
        downloadUrl: 'https://github.com/m-bkeet/Nagah/releases/latest'
      };
    }
    if (manual && mainWindow) {
      const manifest = await fetchFallbackManifestStatus();
      if (manifest && compareSemverStr(manifest.version, currentVersion) > 0) {
        dialog.showMessageBox(mainWindow, {
          type: 'info',
          title: 'إصدار جديد قيد النشر',
          message: `المنصة تعلن عن الإصدار (${manifest.version}) لكن ملف التحديث (latest.yml) لم يكتمل رفعه على GitHub Releases بعد.`
        });
        return {
          ok: true,
          currentVersion,
          latestVersion: manifest.version,
          updateAvailable: true,
          releaseNotes: manifest.notes || undefined,
          downloadUrl: manifest.downloadUrl || 'https://github.com/m-bkeet/Nagah/releases/latest'
        };
      } else {
        dialog.showMessageBox(mainWindow, {
          type: 'info',
          title: 'أنت على أحدث إصدار',
          message: `لا توجد تحديثات جديدة حالياً (الإصدار ${currentVersion}).`
        });
      }
    }
    return { ok: true, currentVersion, latestVersion: remoteVer || currentVersion, updateAvailable: false };
  } catch (err) {
    const errMsg = String(err?.message || err);
    const is404 = errMsg.includes('404') || errMsg.includes('latest.yml');
    const manifest = is404 ? await fetchFallbackManifestStatus() : null;
    const manifestHasUpdate = Boolean(manifest && compareSemverStr(manifest.version, currentVersion) > 0);
    if (manifestHasUpdate) {
      emitUpdateProgress({
        updatePhase: 'failed',
        downloadProgressPct: 0,
        stagedVersion: manifest.version,
        tooltipText: `الإصدار ${manifest.version} بانتظار رفع حزمة GitHub Releases`,
        bannerVisible: false
      });
    } else {
      emitUpdateProgress({
        updatePhase: 'failed',
        downloadProgressPct: 0,
        tooltipText: is404 ? 'لا يوجد ملف إصدار latest.yml بعد' : 'تعذر التحقق من التحديثات',
        bannerVisible: false
      });
    }
    if (manual && mainWindow) {
      dialog.showMessageBox(mainWindow, {
        type: 'info',
        title: 'التحقق من التحديثات',
        message: is404
          ? manifestHasUpdate
            ? `يتوفر الإصدار (${manifest.version}) على المنصة السحابية، لكن ملف التحديث (latest.yml) لم يُنشر في GitHub Releases بعد.`
            : 'لم يتم العثور على ملف التحديث (latest.yml) في إصدارات GitHub Releases بعد.\n\nبمجرد نشر إصدار (Release) جديد على GitHub، سيتمكن التطبيق من تحديث نفسه تلقائياً.'
          : `تعذر التحقق من التحديثات: ${errMsg}`
      });
    }
    return {
      ok: false,
      currentVersion,
      latestVersion: manifestHasUpdate ? manifest.version : currentVersion,
      updateAvailable: manifestHasUpdate,
      downloadUrl: manifest?.downloadUrl || 'https://github.com/m-bkeet/Nagah/releases/latest',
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
    buildAppMenu();
    return {
      ...updated,
      hasPin: Boolean(updated.settingsPin),
      settingsPin: undefined,
      hasGoogleDesktopOAuth: Boolean(updated.googleDesktopClientId),
      googleDesktopClientSecret: undefined
    };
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
    const nextMode = mode === 'cloud' ? 'cloud' : mode === 'local' ? 'local' : 'hybrid';
    writeConfig({ mode: nextMode });
    buildAppMenu();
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
  ipcMain.handle('nagah:check-for-updates', () => triggerUpdateCheck(true));
  ipcMain.handle('nagah:get-release-status', () => {
    const cfg = readConfig();
    return {
      appId: 'com.nagah.app',
      productAr: 'نجاح',
      version: app.getVersion(),
      currentVersion: app.getVersion(),
      lastKnownGoodVersion: cfg.lastKnownGoodVersion || app.getVersion(),
      lastSnapshotAt: cfg.lastSnapshotAt || null,
      mode: cfg.mode || 'hybrid',
      dataDir: DATA_DIR(),
      isPackaged: app.isPackaged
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
    const port = Number(cfg.port) || DEFAULT_PORT;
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
      if (mainWindow.isMaximized()) mainWindow.unmaximize();
      else mainWindow.maximize();
    }
    return true;
  });
  ipcMain.handle('nagah:win-toggle-fullscreen', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.setFullScreen(!mainWindow.isFullScreen());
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
    showFloatingBubbleSafely({ force: true });
    return true;
  });
  ipcMain.handle('nagah:minimize-to-floating', () => {
    bubbleUserDismissed = false;
    showFloatingBubbleSafely({ force: true });
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.minimize();
    }
    setTimeout(() => showFloatingBubbleSafely({ force: true }), 180);
    return true;
  });
  ipcMain.handle('nagah:set-bubble-pinned', (_evt, pinned) => {
    bubbleKeepVisibleOverMain = Boolean(pinned);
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
    const primaryDisplay = screen.getPrimaryDisplay();
    const { width, height } = primaryDisplay.bounds;
    const scale = primaryDisplay.scaleFactor || 1;
    const wasVisible = overlayWindow && !overlayWindow.isDestroyed() && overlayWindow.isVisible();
    if (wasVisible) {
      overlayWindow.setOpacity(0);
      await new Promise((r) => setTimeout(r, 60));
    }
    const sources = await desktopCapturer.getSources({
      types: ['screen'],
      thumbnailSize: {
        width: Math.min(2560, Math.round(width * scale)),
        height: Math.min(1440, Math.round(height * scale))
      }
    });
    if (wasVisible && overlayWindow && !overlayWindow.isDestroyed()) {
      overlayWindow.setOpacity(1);
    }
    const primarySource =
      sources.find((s) => String(s.display_id) === String(primaryDisplay.id)) || sources[0];
    if (!primarySource) return { ok: false, dataUrl: '' };
    return { ok: true, dataUrl: primarySource.thumbnail.toDataURL() };
  } catch (err) {
    return { ok: false, dataUrl: '', error: err?.message || 'capture_failed' };
  }
}

function createScreenOverlayWindow() {
  if (overlayWindow && !overlayWindow.isDestroyed()) {
    return overlayWindow;
  }
  const primaryDisplay = screen.getPrimaryDisplay();
  const bounds = primaryDisplay?.bounds || { x: 0, y: 0, width: 1366, height: 768 };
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
  if (next === 'magnifier') {
    const snap = await captureCleanDesktopSnapshot();
    snapshotDataUrl = snap?.dataUrl || '';
  }

  const win = createScreenOverlayWindow();
  const sendPayload = () => {
    if (!win || win.isDestroyed()) return;
    const pt = screen.getCursorScreenPoint();
    const bounds = screen.getPrimaryDisplay().bounds;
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
let bubbleKeepVisibleOverMain = false;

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
      bubbleWindow.setAlwaysOnTop(true, 'screen-saver', 1);
      bubbleWindow.moveTop();
    } catch {}
  }, 2500);
}

function createFloatingBubbleWindow(showImmediately = false) {
  if (bubbleWindow && !bubbleWindow.isDestroyed()) {
    return bubbleWindow;
  }
  const primaryDisplay = screen.getPrimaryDisplay();
  const area = primaryDisplay?.workArea || { x: 0, y: 0, width: 1366, height: 768 };
  const bubbleSize = 64;

  bubbleWindow = new BrowserWindow({
    width: bubbleSize,
    height: bubbleSize,
    x: area.x + 28,
    y: area.y + Math.max(100, Math.round(area.height * 0.62)),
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

function createMainWindow() {
  const appIcon = getAppIconImage();
  mainWindow = new BrowserWindow({
    width: 1366,
    height: 860,
    minWidth: 960,
    minHeight: 620,
    frame: false,
    autoHideMenuBar: true,
    backgroundColor: '#0b1120',
    title: 'النجاح للتدريب والاستشارات - Nagah',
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
  mainWindow.maximize();
  showSplashScreen();

  mainWindow.webContents.on('did-finish-load', () => {
    injectAutoHideHoverBar();
    // Pre-warm floating toolbar hidden in background so minimize/switch surfaces it instantaneously
    createFloatingBubbleWindow(false);
    if (lastUpdateProgress && lastUpdateProgress.updatePhase !== 'idle') {
      emitUpdateProgress(lastUpdateProgress);
    }
  });

  mainWindow.on('minimize', () => {
    bubbleUserDismissed = false;
    showFloatingBubbleSafely({ force: true });
  });

  mainWindow.on('hide', () => {
    bubbleUserDismissed = false;
    showFloatingBubbleSafely({ force: true });
  });

  // When Admin/Trainer switches to another desktop app (PowerPoint, Chrome, Zoom, Word, PDF)
  // keep the floating toolbar surfaced over Windows so teaching tools remain 1-click away,
  // and trigger a throttled non-blocking local + delta sync flush!
  mainWindow.on('blur', () => {
    const now = Date.now();
    if (serverReady && now - lastBlurSyncFlushMs > 15000) {
      lastBlurSyncFlushMs = now;
      flushLocalServerSync('window_blur', 2500).catch(() => {});
    }
    setTimeout(() => {
      if (!mainWindow || mainWindow.isDestroyed()) return;
      if (mainWindow.isFocused()) return;
      if (settingsWindow && !settingsWindow.isDestroyed() && settingsWindow.isFocused()) return;
      showFloatingBubbleSafely({ force: false });
    }, 140);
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
        mainWindow.setFullScreen(!mainWindow.isFullScreen());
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

app.whenReady().then(async () => {
  const currentCfg = readConfig();
  const appVer = app.getVersion();
  if (currentCfg.lastAppVersion !== appVer) {
    await clearAppCacheSafely({ reload: false });
    writeConfig({ lastAppVersion: appVer });
  }
  registerIpc();
  startLanDiscoveryResponder();
  createMainWindow();
  buildAppMenu();
  setupAutoUpdater();
  await navigateToActiveMode();
  // Startup + periodic fast differential update checks strictly against GitHub Releases (0% Vercel/Firestore quota)
  setTimeout(() => {
    triggerUpdateCheck(false).catch(() => {});
  }, 5000);
  setInterval(() => {
    triggerUpdateCheck(false).catch(() => {});
  }, 30 * 60 * 1000);
});

app.on('before-quit', (event) => {
  if (!isQuittingAfterSync && serverReady) {
    event.preventDefault();
    isQuittingAfterSync = true;
    // Bounded 3s flush so pending local writes + Firebase deltas complete without ever hanging shutdown
    flushLocalServerSync('before_quit', 3000)
      .catch(() => {})
      .finally(() => {
        stopLanDiscoveryResponder();
        stopLocalServer();
        app.quit();
      });
    return;
  }
  stopLanDiscoveryResponder();
  stopLocalServer();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
