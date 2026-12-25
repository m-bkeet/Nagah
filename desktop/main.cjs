const { app, BrowserWindow, Menu, ipcMain, shell, clipboard, dialog, session, nativeImage } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
const http = require('http');
const { spawn } = require('child_process');

let autoUpdater = null;
try {
  ({ autoUpdater } = require('electron-updater'));
} catch {
  // Optional during local unpackaged testing
}

const DEFAULT_PORT = 3000;
const DEFAULT_CLOUD_URL = 'https://ngah.vercel.app';
const CONFIG_FILE = () => path.join(app.getPath('userData'), 'nagah-desktop-config.json');
const DATA_DIR = () => path.join(app.getPath('userData'), 'nagah-data');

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
let serverProcess = null;
let serverReady = false;
let lastServerError = '';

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
        cloudUrl: (parsed.cloudUrl && String(parsed.cloudUrl).trim()) || DEFAULT_CLOUD_URL,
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

function checkHealth(port) {
  return new Promise((resolve) => {
    const req = http.get(`http://127.0.0.1:${port}/api/health`, { timeout: 2000 }, (res) => {
      res.resume();
      resolve(res.statusCode >= 200 && res.statusCode < 500);
    });
    req.on('error', () => resolve(false));
    req.on('timeout', () => {
      req.destroy();
      resolve(false);
    });
  });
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
  serverProcess = spawn(process.execPath, [path.join(runtimeDir, 'server.cjs')], {
    cwd: runtimeDir,
    env: {
      ...process.env,
      ELECTRON_RUN_AS_NODE: '1',
      NODE_ENV: 'production',
      PORT: String(port),
      DEFAULT_APP_PORT: String(port),
      NAGAH_LOCAL_DATA_DIR: dataPath,
      NAGAH_HYBRID_SYNC: activeCfg.mode === 'local' ? '0' : '1',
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
  const cloudTarget = normalizeUrl(cfg.cloudUrl || DEFAULT_CLOUD_URL);
  const port = cfg.port || DEFAULT_PORT;

  if (cfg.mode === 'cloud') {
    // Also ensure local LAN server starts silently in the background so lab PCs on http://<LAN_IP>:3000/lab never hit ERR_CONNECTION_REFUSED
    startLocalServer(port).catch(() => {});
    showSplashScreen('جاري الاتصال بالمنصة السحابية (Vercel)...');
    await mainWindow.loadURL(buildViewUrl(cloudTarget, cfg.defaultView));
    return;
  }

  // If the local server is already healthy, navigate immediately without flicker or splash
  if (await checkHealth(port)) {
    serverReady = true;
    await mainWindow.loadURL(buildViewUrl(`http://127.0.0.1:${port}`, cfg.defaultView));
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
    await mainWindow.loadURL(buildViewUrl(`http://127.0.0.1:${port}`, cfg.defaultView));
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
      'gap:5px',
      'padding:4px 8px',
      'border-radius:0 0 12px 12px',
      'background:rgba(241, 245, 249, 0.94)',
      'backdrop-filter:blur(12px)',
      '-webkit-backdrop-filter:blur(12px)',
      'border:1px solid rgba(148, 163, 184, 0.45)',
      'border-top:none',
      'box-shadow:0 8px 24px rgba(15, 23, 42, 0.16)',
      'color:#0f172a',
      'font-family:"Segoe UI",Tahoma,sans-serif',
      'font-size:11px',
      'font-weight:700',
      'user-select:none',
      'pointer-events:auto'
    ].join(';');

    const winBtnStyle = 'border:none;color:#ffffff;width:26px;height:24px;border-radius:7px;cursor:pointer;font-size:12px;font-weight:800;display:inline-flex;align-items:center;justify-content:center;transition:background-color 150ms;-webkit-app-region:no-drag;';

    const brand = document.createElement('div');
    brand.style.cssText = 'display:inline-flex;align-items:center;gap:5px;padding:0 5px;-webkit-app-region:drag;cursor:grab;';
    brand.innerHTML = ${JSON.stringify(logoUri ? `<img src="${logoUri}" style="width:17px;height:17px;border-radius:50%;background:#fff;padding:1px;object-fit:contain;" />` : '')} + '<span id="nagah-hover-bar-label" style="color:#0f172a;font-size:11px;">النجاح</span>';
    bar.appendChild(brand);

    const applyBarThemeColors = () => {
      const isDark = document.documentElement.classList.contains('dark') || document.body?.classList.contains('dark');
      const labelEl = bar.querySelector('#nagah-hover-bar-label');
      if (isDark) {
        bar.style.background = 'rgba(30, 41, 59, 0.92)';
        bar.style.borderColor = 'rgba(148, 163, 184, 0.28)';
        bar.style.boxShadow = '0 8px 24px rgba(0, 0, 0, 0.36)';
        bar.style.color = '#f8fafc';
        if (labelEl) labelEl.style.color = '#fde68a';
      } else {
        bar.style.background = 'rgba(241, 245, 249, 0.95)';
        bar.style.borderColor = 'rgba(148, 163, 184, 0.48)';
        bar.style.boxShadow = '0 8px 24px rgba(15, 23, 42, 0.16)';
        bar.style.color = '#0f172a';
        if (labelEl) labelEl.style.color = '#0f172a';
      }
    };

    const makeBtn = (label, title, onClick, baseBg, hoverBg) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = label;
      b.title = title;
      b.style.cssText = winBtnStyle + 'background:' + baseBg + ';';
      b.onmouseenter = () => { b.style.background = hoverBg; };
      b.onmouseleave = () => { b.style.background = baseBg; };
      b.onclick = (e) => { e.stopPropagation(); onClick(); };
      return b;
    };

    // Settings, mode, portal/permissions & update controls are intentionally hidden from this bar
    // Admin shortcut: Ctrl + Shift + Alt + S
    // Button order, size, icons, and behavior strictly preserved; colors updated for visual clarity
    bar.appendChild(makeBtn('🔄', 'إعادة تحميل الصفحة', () => window.nagahDesktop.reloadWindow(), '#0d9488', '#0f766e'));
    bar.appendChild(makeBtn('—', 'تصغير النافذة', () => window.nagahDesktop.minimizeWindow(), '#64748b', '#475569'));
    bar.appendChild(makeBtn('▢', 'تكبير / استعادة', () => window.nagahDesktop.toggleMaximizeWindow(), '#2563eb', '#1d4ed8'));
    bar.appendChild(makeBtn('✕', 'إغلاق التطبيق', () => window.nagahDesktop.closeWindow(), '#dc2626', '#b91c1c'));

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

function setupAutoUpdater() {
  if (!autoUpdater || !app.isPackaged) return;
  autoUpdater.autoDownload = false;
  autoUpdater.autoInstallOnAppQuit = true;

  autoUpdater.on('update-available', async (info) => {
    const res = await dialog.showMessageBox({
      type: 'info',
      title: 'تحديث جديد متاح',
      message: `يتوفر إصدار جديد (${info.version}) من تطبيق منصة النجاح.`,
      detail: 'هل تريد تنزيل التحديث الآن؟ سيتم حفظ نسخة احتياطية لإعداداتك قبل التثبيت.',
      buttons: ['تنزيل التحديث', 'لاحقاً'],
      defaultId: 0
    });
    if (res.response === 0) {
      saveRollbackSnapshot('before-download');
      autoUpdater.downloadUpdate();
    }
  });

  autoUpdater.on('update-downloaded', async () => {
    saveRollbackSnapshot('before-install');
    const res = await dialog.showMessageBox({
      type: 'info',
      title: 'التحديث جاهز للتثبيت',
      message: 'تم تنزيل التحديث بنجاح.',
      detail: 'أعد تشغيل التطبيق لتثبيت الإصدار الجديد مع الحفاظ على قاعدة البيانات المحلية.',
      buttons: ['إعادة التشغيل الآن', 'عند الإغلاق'],
      defaultId: 0
    });
    if (res.response === 0) {
      stopLocalServer();
      autoUpdater.quitAndInstall();
    }
  });

  autoUpdater.on('error', (err) => {
    console.warn('[AutoUpdater]', err?.message || err);
  });
}

async function triggerUpdateCheck(manual = false) {
  if (!autoUpdater || !app.isPackaged) {
    if (manual && mainWindow) {
      dialog.showMessageBox(mainWindow, {
        type: 'info',
        title: 'التحديث التلقائي',
        message: 'يعمل التحديث التلقائي عبر GitHub Releases بعد تثبيت نسخة الـ .exe المبنية على GitHub.'
      });
    }
    return;
  }
  try {
    const result = await autoUpdater.checkForUpdates();
    if (manual && mainWindow && (!result || result.updateInfo?.version === app.getVersion())) {
      dialog.showMessageBox(mainWindow, {
        type: 'info',
        title: 'أنت على أحدث إصدار',
        message: `لا توجد تحديثات جديدة حالياً (الإصدار ${app.getVersion()}).`
      });
    }
  } catch (err) {
    if (manual && mainWindow) {
      const errMsg = String(err?.message || err);
      const is404 = errMsg.includes('404') || errMsg.includes('latest.yml');
      dialog.showMessageBox(mainWindow, {
        type: 'info',
        title: 'التحقق من التحديثات',
        message: is404
          ? 'لم يتم العثور على ملف التحديث (latest.yml) في إصدارات GitHub Releases بعد.\n\nبمجرد نشر إصدار (Release) جديد على GitHub، سيتمكن التطبيق من تحديث نفسه تلقائياً.'
          : `تعذر التحقق من التحديثات: ${errMsg}`
      });
    }
  }
}

function registerIpc() {
  ipcMain.handle('nagah:get-config', () => {
    const cfg = readConfig();
    return { ...cfg, hasPin: Boolean(cfg.settingsPin), settingsPin: undefined };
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
    return { ...updated, hasPin: Boolean(updated.settingsPin), settingsPin: undefined };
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

app.whenReady().then(async () => {
  const currentCfg = readConfig();
  const appVer = app.getVersion();
  if (currentCfg.lastAppVersion !== appVer) {
    await clearAppCacheSafely({ reload: false });
    writeConfig({ lastAppVersion: appVer });
  }
  registerIpc();
  createMainWindow();
  buildAppMenu();
  setupAutoUpdater();
  await navigateToActiveMode();

  const cfg = readConfig();
  if (cfg.autoCheckUpdates) {
    setTimeout(() => triggerUpdateCheck(false), 5000);
  }
});

app.on('before-quit', () => {
  stopLocalServer();
});

app.on('window-all-closed', () => {
  stopLocalServer();
  if (process.platform !== 'darwin') app.quit();
});
