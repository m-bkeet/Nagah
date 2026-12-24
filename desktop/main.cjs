const { app, BrowserWindow, Menu, ipcMain, shell, clipboard, dialog } = require('electron');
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
  const candidates = [
    path.join(__dirname, 'icon.png'),
    path.join(__dirname, 'icon.ico'),
    path.join(__dirname, '..', 'public', 'icon-512.png'),
    path.join(__dirname, '..', 'public', 'logo.png')
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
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
      return {
        mode: 'local', // 'local' (LAN server) | 'cloud' (Vercel remote)
        defaultView: 'admin', // 'admin' (full platform) | 'trainer_portal' | 'kiosk'
        port: DEFAULT_PORT,
        autoCheckUpdates: true,
        ...parsed,
        cloudUrl: (parsed.cloudUrl && String(parsed.cloudUrl).trim()) || DEFAULT_CLOUD_URL
      };
    }
  } catch {
    // ignore corrupt config
  }
  return {
    mode: 'local',
    defaultView: 'admin',
    port: DEFAULT_PORT,
    cloudUrl: DEFAULT_CLOUD_URL,
    autoCheckUpdates: true
  };
}

function writeConfig(patch) {
  const next = { ...readConfig(), ...patch };
  try {
    fs.mkdirSync(path.dirname(CONFIG_FILE()), { recursive: true });
    fs.writeFileSync(CONFIG_FILE(), JSON.stringify(next, null, 2), 'utf8');
  } catch (err) {
    console.error('[NagahDesktop] Failed to save config:', err);
  }
  return next;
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
    const req = http.get(`http://127.0.0.1:${port}/api/health`, { timeout: 1500 }, (res) => {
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

async function waitForServer(port, timeoutMs = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (!serverProcess) return false;
    if (await checkHealth(port)) return true;
    await new Promise((r) => setTimeout(r, 350));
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

async function startLocalServer(port) {
  if (await checkHealth(port)) {
    serverReady = true;
    return { ok: true, reused: true };
  }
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
  serverProcess = spawn(process.execPath, [path.join(runtimeDir, 'server.cjs')], {
    cwd: runtimeDir,
    env: {
      ...process.env,
      ELECTRON_RUN_AS_NODE: '1',
      NODE_ENV: 'production',
      PORT: String(port),
      DEFAULT_APP_PORT: String(port),
      NAGAH_LOCAL_DATA_DIR: dataPath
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

  const ok = await waitForServer(port);
  serverReady = ok;
  return ok
    ? { ok: true }
    : {
        ok: false,
        error: lastServerError
          ? `تعذر تشغيل السيرفر المحلي: ${lastServerError}`
          : 'انتهى وقت انتظار تشغيل السيرفر المحلي.'
      };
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
  if (defaultView === 'kiosk') return `${clean}/?view=kiosk`;
  return `${clean}/`;
}

async function navigateToActiveMode() {
  if (!mainWindow) return;
  const cfg = readConfig();
  const cloudTarget = normalizeUrl(cfg.cloudUrl || DEFAULT_CLOUD_URL);

  if (cfg.mode === 'cloud') {
    showSplashScreen('جاري الاتصال بالمنصة السحابية (Vercel)...');
    await mainWindow.loadURL(buildViewUrl(cloudTarget, cfg.defaultView));
    return;
  }

  showSplashScreen('جاري تشغيل السيرفر المحلي داخل السنتر...');
  const res = await startLocalServer(cfg.port || DEFAULT_PORT);
  if (res.ok) {
    await mainWindow.loadURL(buildViewUrl(`http://127.0.0.1:${cfg.port || DEFAULT_PORT}`, cfg.defaultView));
  } else {
    const choice = await dialog.showMessageBox(mainWindow, {
      type: 'warning',
      title: 'تعذر تشغيل السيرفر المحلي',
      message: res.error || 'تعذر بدء تشغيل السيرفر المحلي على هذا الجهاز.',
      detail: `يمكنك فتح المنصة فوراً عبر السحابة (${cloudTarget}) أو فتح الإعدادات.`,
      buttons: ['فتح المنصة عبر السحابة الآن', 'فتح الإعدادات', 'إعادة المحاولة'],
      defaultId: 0
    });
    if (choice.response === 0) {
      writeConfig({ mode: 'cloud', cloudUrl: cloudTarget });
      buildAppMenu();
      await mainWindow.loadURL(buildViewUrl(cloudTarget, cfg.defaultView));
    } else if (choice.response === 1) {
      openSettingsWindow();
    } else {
      await navigateToActiveMode();
    }
  }
}

function openSettingsWindow() {
  if (settingsWindow && !settingsWindow.isDestroyed()) {
    settingsWindow.focus();
    return;
  }
  settingsWindow = new BrowserWindow({
    width: 560,
    height: 620,
    resizable: false,
    title: 'النجاح للتدريب والاستشارات - إعدادات التطبيق',
    icon: getAppIconPath(),
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });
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
  const cfg = readConfig();
  const logoUri = getLogoDataUri();
  const modeLabel = cfg.mode === 'cloud' ? 'Cloud' : 'LAN';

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
      'left:50%',
      'transform:translate(-50%, -115%)',
      'opacity:0',
      'transition:transform 220ms cubic-bezier(0.22,1,0.36,1), opacity 180ms ease',
      'z-index:2147483647',
      'display:flex',
      'align-items:center',
      'gap:6px',
      'padding:5px 10px',
      'border-radius:0 0 16px 16px',
      'background:rgba(15, 23, 42, 0.72)',
      'backdrop-filter:blur(14px)',
      '-webkit-backdrop-filter:blur(14px)',
      'border:1px solid rgba(255,255,255,0.16)',
      'border-top:none',
      'box-shadow:0 10px 30px rgba(0,0,0,0.28)',
      'color:#f8fafc',
      'font-family:"Segoe UI",Tahoma,sans-serif',
      'font-size:11.5px',
      'font-weight:700',
      'user-select:none',
      'pointer-events:auto'
    ].join(';');

    const btnStyle = 'border:1px solid rgba(255,255,255,0.16);background:rgba(255,255,255,0.1);color:#f8fafc;border-radius:9px;padding:4px 9px;cursor:pointer;font-size:11px;font-weight:700;display:inline-flex;align-items:center;gap:4px;white-space:nowrap;transition:background 150ms;-webkit-app-region:no-drag;';
    const winBtnStyle = 'border:none;background:rgba(255,255,255,0.12);color:#f8fafc;width:26px;height:24px;border-radius:8px;cursor:pointer;font-size:12px;font-weight:800;display:inline-flex;align-items:center;justify-content:center;transition:background 150ms;-webkit-app-region:no-drag;';

    const brand = document.createElement('div');
    brand.style.cssText = 'display:inline-flex;align-items:center;gap:6px;padding:0 6px;-webkit-app-region:drag;cursor:grab;';
    brand.innerHTML = ${JSON.stringify(logoUri ? `<img src="${logoUri}" style="width:18px;height:18px;border-radius:50%;background:#fff;padding:1px;object-fit:contain;" />` : '')} + '<span style="color:#fde68a;font-size:11.5px;">النجاح</span>';
    bar.appendChild(brand);

    const makeBtn = (label, title, onClick, extraCss) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = label;
      b.title = title;
      b.style.cssText = (extraCss || btnStyle);
      b.onmouseenter = () => { b.style.background = extraCss && extraCss.includes('#e11d48') ? '#e11d48' : 'rgba(255,255,255,0.22)'; };
      b.onmouseleave = () => { b.style.background = extraCss && extraCss.includes('#e11d48') ? 'rgba(225,29,72,0.82)' : 'rgba(255,255,255,0.12)'; };
      b.onclick = (e) => { e.stopPropagation(); onClick(); };
      return b;
    };

    bar.appendChild(makeBtn('⚙️ الإعدادات (' + ${JSON.stringify(modeLabel)} + ')', 'إعدادات التشغيل والربط (محلي / Vercel / البوابة)', () => window.nagahDesktop.openSettings()));
    bar.appendChild(makeBtn('🖥️ رابط المعمل', 'نسخ رابط أجهزة الطلاب بالمعمل', () => window.nagahDesktop.copyLabUrl()));
    bar.appendChild(makeBtn('🔄 تحديث', 'إعادة تحميل الصفحة', () => window.nagahDesktop.reloadWindow()));
    bar.appendChild(makeBtn('⬇️ التحديثات', 'التحقق من وجود تحديثات من GitHub', () => window.nagahDesktop.checkForUpdates()));

    const divider = document.createElement('span');
    divider.style.cssText = 'width:1px;height:16px;background:rgba(255,255,255,0.22);margin:0 2px;';
    bar.appendChild(divider);

    bar.appendChild(makeBtn('—', 'تصغير النافذة', () => window.nagahDesktop.minimizeWindow(), winBtnStyle));
    bar.appendChild(makeBtn('▢', 'تكبير / استعادة', () => window.nagahDesktop.toggleMaximizeWindow(), winBtnStyle));
    bar.appendChild(makeBtn('✕', 'إغلاق التطبيق', () => window.nagahDesktop.closeWindow(), winBtnStyle + 'background:rgba(225,29,72,0.82);'));

    let hideTimer = null;
    const show = () => {
      if (hideTimer) { clearTimeout(hideTimer); hideTimer = null; }
      bar.style.transform = 'translate(-50%, 0)';
      bar.style.opacity = '1';
    };
    const scheduleHide = () => {
      if (hideTimer) clearTimeout(hideTimer);
      hideTimer = setTimeout(() => {
        bar.style.transform = 'translate(-50%, -115%)';
        bar.style.opacity = '0';
      }, 420);
    };

    host.addEventListener('mouseenter', show);
    bar.addEventListener('mouseenter', show);
    host.addEventListener('mouseleave', scheduleHide);
    bar.addEventListener('mouseleave', scheduleHide);

    document.addEventListener('mousemove', (e) => {
      if (e.clientY <= 4) show();
    }, { passive: true });

    document.documentElement.appendChild(host);
    document.documentElement.appendChild(bar);
  })();
  `;
  mainWindow.webContents.executeJavaScript(script).catch(() => {});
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
      detail: 'هل تريد تنزيل التحديث الآن؟',
      buttons: ['تنزيل التحديث', 'لاحقاً'],
      defaultId: 0
    });
    if (res.response === 0) {
      autoUpdater.downloadUpdate();
    }
  });

  autoUpdater.on('update-downloaded', async () => {
    const res = await dialog.showMessageBox({
      type: 'info',
      title: 'التحديث جاهز للتثبيت',
      message: 'تم تنزيل التحديث بنجاح.',
      detail: 'أعد تشغيل التطبيق لتثبيت الإصدار الجديد.',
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
      dialog.showMessageBox(mainWindow, {
        type: 'warning',
        title: 'تعذر التحقق من التحديثات',
        message: String(err?.message || err)
      });
    }
  }
}

function registerIpc() {
  ipcMain.handle('nagah:get-config', () => readConfig());
  ipcMain.handle('nagah:save-config', (_e, patch) => {
    const updated = writeConfig(patch || {});
    buildAppMenu();
    return updated;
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
      studentUrls: lanIps.map((ip) => `http://${ip}:${port}/?view=kiosk`),
      trainerUrls: lanIps.map((ip) => `http://${ip}:${port}/`),
      version: app.getVersion(),
      dataDir: DATA_DIR()
    };
  });
  ipcMain.handle('nagah:switch-mode', async (_e, mode) => {
    writeConfig({ mode: mode === 'cloud' ? 'cloud' : 'local' });
    buildAppMenu();
    await navigateToActiveMode();
    return { ok: true };
  });
  ipcMain.handle('nagah:restart-local-server', async () => {
    stopLocalServer();
    const cfg = readConfig();
    const res = await startLocalServer(cfg.port || DEFAULT_PORT);
    if (res.ok && cfg.mode === 'local' && mainWindow) {
      await mainWindow.loadURL(`http://127.0.0.1:${cfg.port || DEFAULT_PORT}/`);
    }
    return res;
  });
  ipcMain.handle('nagah:copy-text', (_e, text) => {
    clipboard.writeText(String(text || ''));
    return true;
  });
  ipcMain.handle('nagah:check-for-updates', () => triggerUpdateCheck(true));
  ipcMain.handle('nagah:open-external', (_e, url) => {
    const safe = normalizeUrl(url);
    if (safe) shell.openExternal(safe);
    return true;
  });
  ipcMain.handle('nagah:open-student-kiosk', () => {
    const cfg = readConfig();
    const port = cfg.port || DEFAULT_PORT;
    const url = cfg.mode === 'cloud' && cfg.cloudUrl
      ? `${normalizeUrl(cfg.cloudUrl).replace(/\/$/, '')}/?view=kiosk`
      : `http://127.0.0.1:${port}/?view=kiosk`;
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
      ? `${normalizeUrl(cfg.cloudUrl || DEFAULT_CLOUD_URL).replace(/\/$/, '')}/?view=kiosk`
      : `http://${lanIps[0] || '127.0.0.1'}:${cfg.port || DEFAULT_PORT}/?view=kiosk`;
    clipboard.writeText(kioskUrl);
    if (mainWindow) {
      dialog.showMessageBox(mainWindow, {
        type: 'info',
        title: 'تم نسخ رابط أجهزة المعمل',
        message: `افتح هذا الرابط على متصفح أجهزة الطلاب:\n${kioskUrl}`
      });
    }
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
    if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.reload();
    return true;
  });
  ipcMain.handle('nagah:win-close', () => {
    if (mainWindow && !mainWindow.isDestroyed()) mainWindow.close();
    return true;
  });
}

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1366,
    height: 860,
    minWidth: 960,
    minHeight: 620,
    frame: false,
    autoHideMenuBar: true,
    backgroundColor: '#0b1120',
    title: 'النجاح للتدريب والاستشارات - Nagah',
    icon: getAppIconPath(),
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });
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
      } else if ((input.control || input.meta) && input.key === ',') {
        openSettingsWindow();
      } else if ((input.control || input.meta) && input.key.toLowerCase() === 'r') {
        mainWindow.webContents.reload();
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

app.whenReady().then(async () => {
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
