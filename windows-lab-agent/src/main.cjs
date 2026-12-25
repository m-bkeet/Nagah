const { app, BrowserWindow, globalShortcut, ipcMain, shell, Tray, Menu, nativeImage, desktopCapturer, dialog, screen } = require('electron');
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { NagahLabService } = require('./serviceWorker.cjs');
const { readJsonSafe, writeJsonAtomic } = require('./connectionManager.cjs');

function normalizeCompanionRole(raw) {
  const key = String(raw || '').trim().toLowerCase();
  if (key === 'tr' || key === 'nagah_tr' || key === 'teacher' || key === 'trainer' || key === 'accountant') {
    return 'tr';
  }
  return 'lab';
}

function resolveAppRole() {
  const cliArg = process.argv.find((a) => a.startsWith('--app-role='));
  if (cliArg) return normalizeCompanionRole(cliArg.split('=')[1]);
  if (process.env.NAGAH_APP_ROLE) return normalizeCompanionRole(process.env.NAGAH_APP_ROLE);

  const roleCandidates = [
    path.join(__dirname, '..', 'role-config.json'),
    path.join(process.resourcesPath || '', 'role-config.json')
  ];
  for (const p of roleCandidates) {
    try {
      if (fs.existsSync(p)) {
        const parsed = JSON.parse(fs.readFileSync(p, 'utf8'));
        if (parsed && parsed.appRole) return normalizeCompanionRole(parsed.appRole);
      }
    } catch {}
  }
  return 'lab';
}

const APP_ROLE = resolveAppRole();
const IS_BACKGROUND_ONLY = process.argv.includes('--background-service');
const ROLE_TITLES = {
  lab: 'نجاح لاب — معمل منصة النجاح للتدريب والاستشارات',
  tr: 'نجاح TR — بوابة المدرب والمحاسب الموحدة (منصة النجاح)'
};

let mainWindow = null;
let bubbleWindow = null;
let tray = null;
let embeddedService = null;
let isQuitting = false;
let isLabUnlocked = APP_ROLE !== 'lab';
let currentDesktopMode = APP_ROLE === 'lab' ? 'locked' : 'tr';

function getActiveLocalLockPause() {
  try {
    const raw = readJsonSafe('lock-pause.json', { active: false, mode: 'manual', until: null });
    if (!raw || !raw.active) return { active: false, mode: 'manual', until: null };
    if (raw.until) {
      const ts = Date.parse(raw.until);
      if (!Number.isFinite(ts) || Date.now() >= ts) {
        const cleared = { active: false, mode: raw.mode || 'manual', until: null, updatedAt: new Date().toISOString() };
        writeJsonAtomic('lock-pause.json', cleared);
        return cleared;
      }
    }
    return raw;
  } catch {
    return { active: false, mode: 'manual', until: null };
  }
}

function setLocalLockPause(payload) {
  const active = Boolean(payload?.active);
  const mode = ['1h', 'today', 'manual'].includes(payload?.mode) ? payload.mode : 'today';
  let until = null;
  if (active) {
    if (payload?.until) {
      until = String(payload.until);
    } else if (mode === '1h') {
      until = new Date(Date.now() + 60 * 60 * 1000).toISOString();
    } else if (mode === 'today') {
      const end = new Date();
      end.setHours(23, 59, 59, 999);
      until = end.toISOString();
    }
  }
  const next = {
    active,
    mode,
    until,
    source: String(payload?.source || 'local_admin'),
    updatedAt: new Date().toISOString()
  };
  writeJsonAtomic('lock-pause.json', next);
  if (APP_ROLE === 'lab') {
    if (active) {
      isLabUnlocked = true;
      currentDesktopMode = 'maintenance';
      applyLabLockChrome(false);
    }
  }
  return next;
}

if (APP_ROLE === 'lab' && getActiveLocalLockPause().active) {
  isLabUnlocked = true;
  currentDesktopMode = 'maintenance';
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.show();
      mainWindow.focus();
    } else if (IS_BACKGROUND_ONLY) {
      createCompanionWindow();
    }
  });
}

function setupTrayIfTrOrLab() {
  try {
    const iconCandidates = [
      path.join(__dirname, '..', '..', 'desktop', 'icon.ico'),
      path.join(process.resourcesPath || '', 'icon.ico')
    ];
    const iconPath = iconCandidates.find((p) => fs.existsSync(p));
    const icon = iconPath ? nativeImage.createFromPath(iconPath) : nativeImage.createEmpty();
    tray = new Tray(icon);
    tray.setToolTip(ROLE_TITLES[APP_ROLE] || ROLE_TITLES.lab);

    const template = [
      {
        label: APP_ROLE === 'tr' ? 'إظهار بوابة المدرب والمحاسب (نجاح TR)' : 'إظهار شاشة المعمل (نجاح لاب)',
        click: () => {
          if (!mainWindow || mainWindow.isDestroyed()) {
            createCompanionWindow();
          } else {
            mainWindow.show();
            mainWindow.focus();
          }
        }
      },
      ...(APP_ROLE === 'lab'
        ? [
            {
              label: 'إظهار الزر العائم على سطح المكتب',
              click: () => {
                if (!isLabUnlocked) {
                  if (mainWindow && !mainWindow.isDestroyed()) {
                    mainWindow.show();
                    mainWindow.focus();
                  }
                  return;
                }
                const bubble = createFloatingBubbleWindow();
                if (bubble && !bubble.isDestroyed()) {
                  bubble.show();
                  bubble.focus();
                }
              }
            },
            {
              label: 'إخفاء الزر العائم',
              click: () => {
                if (bubbleWindow && !bubbleWindow.isDestroyed()) bubbleWindow.hide();
              }
            }
          ]
        : [
            {
              label: 'إظهار الشريط العائم على سطح المكتب (عدسة + تحكم)',
              click: () => {
                const bubble = createFloatingBubbleWindow();
                if (bubble && !bubble.isDestroyed()) {
                  bubble.show();
                  bubble.focus();
                }
              }
            },
            {
              label: 'إخفاء الشريط العائم',
              click: () => {
                if (bubbleWindow && !bubbleWindow.isDestroyed()) bubbleWindow.hide();
              }
            },
            {
              label: 'تشغيل العدسة المكبرة (Magnifier)',
              click: () => launchWindowsMagnifier()
            },
            {
              label: 'تثبيت أعلى النوافذ (Always On Top)',
              type: 'checkbox',
              checked: false,
              click: (menuItem) => {
                if (mainWindow && !mainWindow.isDestroyed()) mainWindow.setAlwaysOnTop(menuItem.checked);
              }
            }
          ]),
      { type: 'separator' },
      {
        label: APP_ROLE === 'tr' ? 'إغلاق تطبيق نجاح TR' : 'إيقاف وكيل المعمل (يحفظ ملفات الطالب)',
        click: () => {
          if (APP_ROLE === 'lab' && !isLabUnlocked) {
            if (mainWindow && !mainWindow.isDestroyed()) {
              mainWindow.show();
              mainWindow.focus();
            }
            return;
          }
          isQuitting = true;
          app.quit();
        }
      }
    ];
    tray.setContextMenu(Menu.buildFromTemplate(template));
    tray.on('double-click', () => {
      if (!mainWindow || mainWindow.isDestroyed()) {
        createCompanionWindow();
      } else {
        mainWindow.show();
        mainWindow.focus();
      }
    });
  } catch {}
}

function applyLabLockChrome(locked) {
  if (APP_ROLE !== 'lab' || !mainWindow || mainWindow.isDestroyed()) return;
  if (locked) {
    if (bubbleWindow && !bubbleWindow.isDestroyed()) bubbleWindow.hide();
    mainWindow.setAlwaysOnTop(true, 'screen-saver');
    mainWindow.setFullScreen(true);
    mainWindow.setKiosk(true);
    mainWindow.show();
    mainWindow.focus();
  } else {
    mainWindow.setKiosk(false);
    mainWindow.setFullScreen(false);
    mainWindow.setAlwaysOnTop(false);
  }
}

function createCompanionWindow() {
  const isBootLockedLab = APP_ROLE === 'lab' && !isLabUnlocked && !getActiveLocalLockPause().active;
  mainWindow = new BrowserWindow({
    width: APP_ROLE === 'tr' ? 1360 : 1280,
    height: 840,
    minWidth: 960,
    minHeight: 640,
    frame: !isBootLockedLab,
    fullscreen: isBootLockedLab,
    kiosk: isBootLockedLab,
    alwaysOnTop: isBootLockedLab,
    title: ROLE_TITLES[APP_ROLE] || ROLE_TITLES.lab,
    autoHideMenuBar: true,
    backgroundColor: '#0f172a',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  if (isBootLockedLab) {
    mainWindow.setAlwaysOnTop(true, 'screen-saver');
  }

  mainWindow.loadFile(path.join(__dirname, 'student-shell.html'), {
    query: { appRole: APP_ROLE }
  });

  globalShortcut.register('CommandOrControl+Shift+Alt+M', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('nagah-agent:open-admin-maintenance');
    }
  });

  mainWindow.on('minimize', () => {
    if (APP_ROLE === 'tr') {
      const bubble = createFloatingBubbleWindow();
      if (bubble && !bubble.isDestroyed()) {
        bubble.show();
      }
    }
  });

  mainWindow.on('restore', () => {
    if (APP_ROLE === 'tr' && bubbleWindow && !bubbleWindow.isDestroyed()) {
      bubbleWindow.hide();
    }
  });

  mainWindow.on('close', (e) => {
    if (APP_ROLE === 'lab' && !isLabUnlocked && !isQuitting) {
      e.preventDefault();
      mainWindow.show();
      mainWindow.focus();
      return;
    }
    if (APP_ROLE === 'tr' && !isQuitting) {
      e.preventDefault();
      mainWindow.hide();
      const bubble = createFloatingBubbleWindow();
      if (bubble && !bubble.isDestroyed()) bubble.show();
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function launchWindowsMagnifier() {
  if (process.platform === 'win32') {
    try {
      const child = spawn('magnify.exe', [], { detached: true, stdio: 'ignore', windowsHide: false });
      child.unref();
      return { ok: true, engine: 'windows_magnifier' };
    } catch (err) {
      return { ok: false, error: String(err?.message || err) };
    }
  }
  return { ok: false, error: 'العدسة المكبرة للنظام متاحة على Windows.' };
}

function createFloatingBubbleWindow() {
  if (bubbleWindow && !bubbleWindow.isDestroyed()) return bubbleWindow;
  const display = screen.getPrimaryDisplay();
  const area = display?.workArea || { x: 0, y: 0, width: 1280, height: 720 };
  const isTr = APP_ROLE === 'tr';
  const w = isTr ? 296 : 74;
  const h = isTr ? 54 : 74;
  bubbleWindow = new BrowserWindow({
    width: w,
    height: h,
    x: area.x + area.width - w - 12,
    y: area.y + Math.max(24, Math.round(area.height * 0.34)),
    frame: false,
    transparent: true,
    resizable: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    hasShadow: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });
  bubbleWindow.setAlwaysOnTop(true, isTr ? 'floating' : 'screen-saver');
  bubbleWindow.loadFile(path.join(__dirname, 'floating-bubble.html'), {
    query: { appRole: APP_ROLE }
  });
  bubbleWindow.on('closed', () => { bubbleWindow = null; });
  return bubbleWindow;
}

ipcMain.handle('nagah-agent:get-app-role', () => APP_ROLE);

ipcMain.handle('nagah-agent:set-kiosk', (_evt, enabled) => {
  if (mainWindow && !mainWindow.isDestroyed()) {
    if (APP_ROLE === 'lab' && !isLabUnlocked) {
      mainWindow.setKiosk(true);
    } else {
      mainWindow.setKiosk(APP_ROLE === 'lab' ? Boolean(enabled) : false);
    }
  }
  return true;
});

ipcMain.handle('nagah-agent:get-lock-pause', () => getActiveLocalLockPause());

ipcMain.handle('nagah-agent:set-lock-pause', (_evt, payload) => {
  const next = setLocalLockPause(payload || {});
  return { ok: true, lockPause: next };
});

ipcMain.handle('nagah-agent:set-unlock-state', (_evt, payload) => {
  if (APP_ROLE !== 'lab') return { ok: true, mode: 'tr' };
  const unlocked = Boolean(payload?.unlocked);
  const mode = String(payload?.desktopMode || (unlocked ? 'lab' : 'locked'));
  isLabUnlocked = unlocked;
  currentDesktopMode = mode;
  applyLabLockChrome(!unlocked);
  if (unlocked && payload?.hideBubbleDefault) {
    if (bubbleWindow && !bubbleWindow.isDestroyed()) bubbleWindow.hide();
  }
  return { ok: true, unlocked: isLabUnlocked, desktopMode: currentDesktopMode };
});

ipcMain.handle('nagah-agent:minimize-to-bubble', (_evt, opts) => {
  const shouldHideBubble = Boolean(opts?.hideBubble);
  if (APP_ROLE === 'lab' && !isLabUnlocked) {
    return { ok: false, error: 'Locked' };
  }
  if (mainWindow && !mainWindow.isDestroyed()) {
    if (APP_ROLE === 'lab') {
      mainWindow.setKiosk(false);
      mainWindow.setFullScreen(false);
      mainWindow.setAlwaysOnTop(false);
    }
    mainWindow.hide();
  }
  if (shouldHideBubble) {
    if (bubbleWindow && !bubbleWindow.isDestroyed()) bubbleWindow.hide();
    return { ok: true, mode: 'desktop_hidden_bubble' };
  }
  const bubble = createFloatingBubbleWindow();
  if (bubble && !bubble.isDestroyed()) {
    bubble.show();
    bubble.focus();
  }
  return { ok: true, mode: 'bubble' };
});

ipcMain.handle('nagah-agent:hide-bubble', () => {
  if (bubbleWindow && !bubbleWindow.isDestroyed()) {
    bubbleWindow.hide();
  }
  return { ok: true };
});

ipcMain.handle('nagah-agent:set-bubble-expanded', (_evt, expanded) => {
  if (APP_ROLE !== 'lab' || !bubbleWindow || bubbleWindow.isDestroyed()) {
    return { ok: false };
  }
  const [curX, curY] = bubbleWindow.getPosition();
  const [curW, curH] = bubbleWindow.getSize();
  const centerX = curX + Math.round(curW / 2);
  const centerY = curY + Math.round(curH / 2);
  const nextW = expanded ? 268 : 74;
  const nextH = expanded ? 278 : 74;
  const display = screen.getDisplayNearestPoint({ x: centerX, y: centerY });
  const area = display?.workArea || { x: 0, y: 0, width: 1280, height: 720 };
  let nextX = centerX - Math.round(nextW / 2);
  let nextY = centerY - Math.round(nextH / 2);
  nextX = Math.max(area.x + 4, Math.min(area.x + area.width - nextW - 4, nextX));
  nextY = Math.max(area.y + 4, Math.min(area.y + area.height - nextH - 4, nextY));
  bubbleWindow.setBounds({ x: nextX, y: nextY, width: nextW, height: nextH });
  bubbleWindow.setAlwaysOnTop(true, 'screen-saver');
  return { ok: true, expanded: Boolean(expanded) };
});

ipcMain.handle('nagah-agent:move-bubble-by', (_evt, delta) => {
  if (!bubbleWindow || bubbleWindow.isDestroyed()) return { ok: false };
  const dx = Math.round(Number(delta?.dx) || 0);
  const dy = Math.round(Number(delta?.dy) || 0);
  if (dx === 0 && dy === 0) return { ok: true };
  const [curX, curY] = bubbleWindow.getPosition();
  const [curW, curH] = bubbleWindow.getSize();
  const display = screen.getDisplayNearestPoint({ x: curX + Math.round(curW / 2), y: curY + Math.round(curH / 2) });
  const area = display?.workArea || { x: 0, y: 0, width: 1280, height: 720 };
  const nextX = Math.max(area.x - 16, Math.min(area.x + area.width - curW + 16, curX + dx));
  const nextY = Math.max(area.y - 16, Math.min(area.y + area.height - curH + 16, curY + dy));
  bubbleWindow.setPosition(nextX, nextY);
  return { ok: true };
});

ipcMain.handle('nagah-agent:logout-and-lock', () => {
  if (APP_ROLE !== 'lab') {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('nagah-agent:force-logout-lock');
    }
    return { ok: true, mode: 'tr' };
  }
  isLabUnlocked = false;
  currentDesktopMode = 'locked';
  if (bubbleWindow && !bubbleWindow.isDestroyed()) {
    bubbleWindow.hide();
  }
  applyLabLockChrome(true);
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('nagah-agent:force-logout-lock');
  }
  return { ok: true, unlocked: false, desktopMode: 'locked' };
});

ipcMain.handle('nagah-agent:restore-from-bubble', () => {
  if (bubbleWindow && !bubbleWindow.isDestroyed()) {
    bubbleWindow.hide();
  }
  if (!mainWindow || mainWindow.isDestroyed()) {
    createCompanionWindow();
  } else {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.show();
    mainWindow.focus();
  }
  return { ok: true };
});

ipcMain.handle('nagah-agent:launch-magnifier', () => {
  return launchWindowsMagnifier();
});

ipcMain.handle('nagah-agent:bubble-open-view', (_evt, viewName) => {
  if (bubbleWindow && !bubbleWindow.isDestroyed()) {
    bubbleWindow.hide();
  }
  if (!mainWindow || mainWindow.isDestroyed()) {
    createCompanionWindow();
  } else {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.show();
    mainWindow.focus();
  }
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('nagah-agent:open-view', String(viewName || 'lab'));
  }
  return { ok: true };
});

ipcMain.handle('nagah-agent:pick-workspace-folder', async () => {
  try {
    const res = await dialog.showOpenDialog(mainWindow || undefined, {
      title: 'اختر مجلد العمل المحلي لملفات نجاح',
      properties: ['openDirectory', 'createDirectory']
    });
    if (res.canceled || !res.filePaths || res.filePaths.length === 0) {
      return { ok: false, canceled: true };
    }
    const chosen = path.join(res.filePaths[0], 'نجاح');
    fs.mkdirSync(chosen, { recursive: true });
    return { ok: true, rootPath: chosen };
  } catch (err) {
    return { ok: false, error: String(err?.message || err) };
  }
});

ipcMain.handle('nagah-agent:capture-screen', async () => {
  try {
    const sources = await desktopCapturer.getSources({
      types: ['screen'],
      thumbnailSize: { width: 960, height: 540 }
    });
    if (!sources || sources.length === 0) {
      return { ok: false, error: 'No screen source available' };
    }
    const jpegBuf = sources[0].thumbnail.toJPEG(62);
    return {
      ok: true,
      frame: `data:image/jpeg;base64,${jpegBuf.toString('base64')}`,
      width: 960,
      height: 540
    };
  } catch (err) {
    return { ok: false, error: String(err?.message || err) };
  }
});

ipcMain.handle('nagah-agent:open-os-app', async (_evt, payload) => {
  try {
    const target = String(payload?.pathOrUrl || '').trim();
    if (!target) return { ok: false, error: 'Missing path' };
    if (/^https?:\/\//i.test(target)) {
      await shell.openExternal(target);
      return { ok: true };
    }
    const errMsg = await shell.openPath(target);
    return { ok: !errMsg, error: errMsg || undefined };
  } catch (err) {
    return { ok: false, error: String(err?.message || err) };
  }
});

app.whenReady().then(() => {
  // Guarantee auto-start on Windows boot/logon for Nagah Lab devices
  if (APP_ROLE === 'lab' && process.platform === 'win32' && app.isPackaged) {
    try {
      app.setLoginItemSettings({ openAtLogin: true, path: process.execPath });
    } catch {}
  }
  try {
    embeddedService = new NagahLabService({ appRole: APP_ROLE });
    embeddedService.start();
  } catch {}
  if (!IS_BACKGROUND_ONLY) {
    createCompanionWindow();
  }
  setupTrayIfTrOrLab();
});

app.on('before-quit', () => {
  isQuitting = true;
});

app.on('will-quit', () => {
  globalShortcut.unregisterAll();
  // Graceful agent stop: only closes IPC & heartbeat without killing student open apps or workspace files
  if (embeddedService) embeddedService.stop();
});

app.on('window-all-closed', () => {
  if (APP_ROLE === 'tr' && !isQuitting) return;
  if (process.platform !== 'darwin') app.quit();
});
