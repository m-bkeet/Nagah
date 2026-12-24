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
const CONFIG_FILE = () => path.join(app.getPath('userData'), 'nagah-desktop-config.json');
const DATA_DIR = () => path.join(app.getPath('userData'), 'nagah-data');

let mainWindow = null;
let settingsWindow = null;
let serverProcess = null;
let serverReady = false;

function readConfig() {
  try {
    const file = CONFIG_FILE();
    if (fs.existsSync(file)) {
      return {
        mode: 'local', // 'local' (LAN server) | 'cloud' (Vercel remote)
        defaultView: 'admin', // 'admin' (full platform) | 'trainer_portal' | 'kiosk'
        port: DEFAULT_PORT,
        cloudUrl: '',
        autoCheckUpdates: true,
        ...JSON.parse(fs.readFileSync(file, 'utf8'))
      };
    }
  } catch {
    // ignore corrupt config
  }
  return {
    mode: 'local',
    defaultView: 'admin',
    port: DEFAULT_PORT,
    cloudUrl: '',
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

async function waitForServer(port, timeoutMs = 25000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (await checkHealth(port)) return true;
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
  serverProcess.stderr?.on('data', (d) => console.error('[LocalServer ERR]', d.toString().trim()));
  serverProcess.on('exit', (code) => {
    console.log(`[LocalServer] exited with code ${code}`);
    serverReady = false;
    serverProcess = null;
  });

  const ok = await waitForServer(port);
  serverReady = ok;
  return ok ? { ok: true } : { ok: false, error: 'انتهى وقت انتظار تشغيل السيرفر المحلي.' };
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
  if (cfg.mode === 'cloud') {
    const target = normalizeUrl(cfg.cloudUrl);
    if (!target) {
      openSettingsWindow();
      return;
    }
    await mainWindow.loadURL(buildViewUrl(target, cfg.defaultView));
    return;
  }

  const res = await startLocalServer(cfg.port || DEFAULT_PORT);
  if (res.ok) {
    await mainWindow.loadURL(buildViewUrl(`http://127.0.0.1:${cfg.port || DEFAULT_PORT}`, cfg.defaultView));
  } else {
    openSettingsWindow();
    dialog.showMessageBox(mainWindow, {
      type: 'warning',
      title: 'تعذر تشغيل السيرفر المحلي',
      message: res.error || 'تعذر بدء تشغيل السيرفر المحلي على هذا الجهاز.',
      detail: 'يمكنك التبديل إلى الوضع السحابي (Vercel) مؤقتاً أو إعادة المحاولة من نافذة الإعدادات.'
    });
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
    title: 'Nagah - إعدادات التطبيق',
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
  const cfg = readConfig();
  const lanIps = getLanIps();
  const kioskUrl = `http://${lanIps[0] || '127.0.0.1'}:${cfg.port || DEFAULT_PORT}/?view=kiosk`;

  const template = [
    {
      label: 'البوابة والصلاحية',
      submenu: [
        {
          label: 'المنصة الكاملة (المدير والإدارة)',
          type: 'radio',
          checked: cfg.defaultView === 'admin',
          click: async () => {
            writeConfig({ defaultView: 'admin' });
            await navigateToActiveMode();
            buildAppMenu();
          }
        },
        {
          label: 'بوابة المدربين (صلاحيات مدرب)',
          type: 'radio',
          checked: cfg.defaultView === 'trainer_portal',
          click: async () => {
            writeConfig({ defaultView: 'trainer_portal' });
            await navigateToActiveMode();
            buildAppMenu();
          }
        },
        {
          label: 'واجهة جهاز الطالب (المعمل - اختياري)',
          type: 'radio',
          checked: cfg.defaultView === 'kiosk',
          click: async () => {
            writeConfig({ defaultView: 'kiosk' });
            await navigateToActiveMode();
            buildAppMenu();
          }
        }
      ]
    },
    {
      label: 'وضع التشغيل',
      submenu: [
        {
          label: 'سيرفر محلي داخل السنتر (LAN — سريع وبدون كوتة)',
          type: 'radio',
          checked: cfg.mode === 'local',
          click: async () => {
            writeConfig({ mode: 'local' });
            await navigateToActiveMode();
            buildAppMenu();
          }
        },
        {
          label: 'الوضع السحابي عبر الإنترنت (Vercel)',
          type: 'radio',
          checked: cfg.mode === 'cloud',
          click: async () => {
            writeConfig({ mode: 'cloud' });
            await navigateToActiveMode();
            buildAppMenu();
          }
        },
        { type: 'separator' },
        {
          label: 'إعدادات الربط وعناوين المعمل...',
          click: () => openSettingsWindow()
        },
        {
          label: 'نسخ رابط أجهزة الطلاب بالمعمل',
          click: () => {
            clipboard.writeText(kioskUrl);
            if (mainWindow) {
              dialog.showMessageBox(mainWindow, {
                type: 'info',
                title: 'تم نسخ الرابط',
                message: `افتح هذا الرابط على متصفح أجهزة الطلاب (بدون تثبيت التطبيق):\n${kioskUrl}`
              });
            }
          }
        },
        {
          label: 'إعادة تشغيل السيرفر المحلي',
          click: async () => {
            stopLocalServer();
            await navigateToActiveMode();
          }
        },
        { type: 'separator' },
        { role: 'quit', label: 'إغلاق التطبيق' }
      ]
    },
    {
      label: 'عرض',
      submenu: [
        { role: 'reload', label: 'تحديث الصفحة' },
        { role: 'forceReload', label: 'إعادة تحميل كاملة' },
        { role: 'togglefullscreen', label: 'ملء الشاشة' },
        { type: 'separator' },
        { role: 'zoomIn', label: 'تكبير' },
        { role: 'zoomOut', label: 'تصغير' },
        { role: 'resetZoom', label: 'الحجم الافتراضي' }
      ]
    },
    {
      label: 'التحديثات',
      submenu: [
        {
          label: 'التحقق من وجود تحديثات من GitHub',
          click: () => triggerUpdateCheck(true)
        },
        {
          label: `الإصدار الحالي: ${app.getVersion()}`,
          enabled: false
        }
      ]
    }
  ];

  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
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
}

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1366,
    height: 860,
    minWidth: 960,
    minHeight: 620,
    title: 'Nagah',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false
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
