const { app, BrowserWindow, globalShortcut, ipcMain, shell, Tray, Menu, nativeImage, desktopCapturer, dialog, screen, session } = require('electron');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { spawn } = require('child_process');
const { NagahLabService } = require('./serviceWorker.cjs');
const { readJsonSafe, writeJsonAtomic } = require('./connectionManager.cjs');

// Per-session 256-bit loopback IPC secret shared strictly between main.cjs, serviceWorker.cjs, and top-level file:// preloads
const LOOPBACK_IPC_TOKEN = crypto.randomBytes(32).toString('hex');

let autoUpdater = null;
try {
  ({ autoUpdater } = require('electron-updater'));
} catch {
  autoUpdater = null;
}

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
let differentialUpdateTimer = null;
let lastAgentUpdateProgress = {
  updatePhase: 'idle',
  downloadProgressPct: 0,
  stagedVersion: null,
  tooltipText: '',
  bannerVisible: false
};

function emitAgentUpdateProgress(patch) {
  lastAgentUpdateProgress = {
    ...lastAgentUpdateProgress,
    ...(patch || {})
  };
  try {
    embeddedService?.updateManager?.applyExternalProgress?.(lastAgentUpdateProgress);
  } catch {}
  if (mainWindow && !mainWindow.isDestroyed()) {
    try {
      mainWindow.webContents.send('nagah-agent:update-progress', lastAgentUpdateProgress);
    } catch {}
  }
  if (bubbleWindow && !bubbleWindow.isDestroyed()) {
    try {
      bubbleWindow.webContents.send('nagah-agent:update-progress', lastAgentUpdateProgress);
    } catch {}
  }
}

function setupDifferentialAutoUpdater() {
  if (!autoUpdater || !app.isPackaged) return;
  autoUpdater.channel = APP_ROLE === 'tr' ? 'tr' : 'lab';
  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;
  autoUpdater.disableDifferentialDownload = false; // Fast blockmap delta updates (downloads only changed blocks!)
  autoUpdater.allowDowngrade = false;
  autoUpdater.fullChangelog = false;

  autoUpdater.on('checking-for-update', () => {
    emitAgentUpdateProgress({
      updatePhase: 'verifying',
      downloadProgressPct: 8,
      tooltipText: 'جارٍ التحقق من وجود تحديث تفاضلي سريع...',
      bannerVisible: true
    });
  });

  autoUpdater.on('update-available', (info) => {
    emitAgentUpdateProgress({
      updatePhase: 'downloading',
      downloadProgressPct: 12,
      stagedVersion: info?.version || null,
      tooltipText: `جارٍ تنزيل التحديث التفاضلي السريع (${info?.version || 'جديد'})...`,
      bannerVisible: true
    });
  });

  autoUpdater.on('update-not-available', () => {
    emitAgentUpdateProgress({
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
    emitAgentUpdateProgress({
      updatePhase: 'downloading',
      downloadProgressPct: pct,
      tooltipText: `تحديث تفاضلي سريع ${pct}%${speedSuffix}`,
      bannerVisible: true
    });
  });

  autoUpdater.on('update-downloaded', async (info) => {
    const ver = info?.version || '';
    const sessionActive = Boolean(embeddedService?.sessionState?.sessionActive);
    emitAgentUpdateProgress({
      updatePhase: 'installed',
      downloadProgressPct: 100,
      stagedVersion: ver || null,
      tooltipText: sessionActive
        ? `اكتمل التحديث (${ver}) — سيثبّت تلقائياً فور انتهاء الحصة`
        : `اكتمل التحديث (${ver}) — جاهز لإعادة التشغيل`,
      bannerVisible: true
    });
    if (APP_ROLE === 'tr') {
      try {
        const res = await dialog.showMessageBox(mainWindow && !mainWindow.isDestroyed() ? mainWindow : undefined, {
          type: 'info',
          title: 'التحديث السريع جاهز للتثبيت',
          message: `تم تنزيل الإصدار الجديد (${ver}) بنجاح عبر التحديث التفاضلي السريع.`,
          detail: 'اختر إعادة التشغيل الآن لتطبيق التحديث فوراً، أو لاحقاً عند إغلاق التطبيق.',
          buttons: ['إعادة التشغيل الآن', 'لاحقاً (عند الإغلاق)'],
          defaultId: 0
        });
        if (res.response === 0) {
          isQuitting = true;
          if (embeddedService) embeddedService.stop();
          autoUpdater.quitAndInstall(true, true);
        }
      } catch {}
    } else if (!sessionActive) {
      // Student Lab PC idle -> silently install update without interrupting any class
      setTimeout(() => {
        if (!embeddedService?.sessionState?.sessionActive) {
          isQuitting = true;
          if (embeddedService) embeddedService.stop();
          try { autoUpdater.quitAndInstall(true, true); } catch {}
        }
      }, 4500);
    }
  });

  autoUpdater.on('error', (err) => {
    const msg = String(err?.message || err);
    emitAgentUpdateProgress({
      updatePhase: 'idle',
      downloadProgressPct: 0,
      tooltipText: `تعذر التحديث الآن: ${msg.slice(0, 70)}`,
      bannerVisible: false
    });
  });
}

async function triggerDifferentialUpdateCheck(manual = false) {
  if (!autoUpdater || !app.isPackaged) {
    if (manual && embeddedService?.updateManager) {
      return embeddedService.updateManager.checkAndApplyUpdate({
        sessionActive: Boolean(embeddedService?.sessionState?.sessionActive),
        appRole: APP_ROLE === 'tr' ? 'nagah_tr' : 'nagah_lab'
      });
    }
    return { ok: true, skipped: true };
  }
  try {
    await autoUpdater.checkForUpdates();
    return { ok: true };
  } catch (err) {
    if (manual && embeddedService?.updateManager) {
      return embeddedService.updateManager.checkAndApplyUpdate({
        sessionActive: Boolean(embeddedService?.sessionState?.sessionActive),
        appRole: APP_ROLE === 'tr' ? 'nagah_tr' : 'nagah_lab'
      }).catch(() => ({ ok: false, error: String(err?.message || err) }));
    }
    return { ok: false, error: String(err?.message || err) };
  }
}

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
  process.exit(0);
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
        label: 'التحقق من التحديث التفاضلي السريع الآن',
        click: () => {
          triggerDifferentialUpdateCheck(true).catch(() => {});
        }
      },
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
    mainWindow.maximize();
  }
}

function createCompanionWindow() {
  const isBootLockedLab = APP_ROLE === 'lab' && !isLabUnlocked && !getActiveLocalLockPause().active;
  mainWindow = new BrowserWindow({
    width: APP_ROLE === 'tr' ? 1360 : 1280,
    height: 840,
    minWidth: 960,
    minHeight: 640,
    frame: false,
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
  } else {
    mainWindow.maximize();
  }

  mainWindow.loadFile(path.join(__dirname, 'student-shell.html'), {
    query: { appRole: APP_ROLE }
  });
  mainWindow.webContents.on('did-finish-load', () => {
    if (lastAgentUpdateProgress && lastAgentUpdateProgress.updatePhase !== 'idle') {
      try {
        mainWindow.webContents.send('nagah-agent:update-progress', lastAgentUpdateProgress);
      } catch {}
    }
  });

  globalShortcut.register('CommandOrControl+Shift+Alt+M', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('nagah-agent:open-admin-maintenance');
    }
  });

  mainWindow.on('minimize', () => {
    if (APP_ROLE === 'lab' && !isLabUnlocked && !getActiveLocalLockPause().active) {
      mainWindow.restore();
      return;
    }
    agentBubbleUserDismissed = false;
    showAgentBubbleSafely(true);
  });

  mainWindow.on('hide', () => {
    if (APP_ROLE === 'lab' && !isLabUnlocked && !getActiveLocalLockPause().active) return;
    agentBubbleUserDismissed = false;
    showAgentBubbleSafely(true);
  });

  mainWindow.on('blur', () => {
    if (APP_ROLE !== 'tr') return;
    setTimeout(() => {
      if (!mainWindow || mainWindow.isDestroyed() || mainWindow.isFocused()) return;
      showAgentBubbleSafely(false);
    }, 150);
  });

  mainWindow.on('restore', () => {
    stopAgentBubbleKeepAlive();
    if (bubbleWindow && !bubbleWindow.isDestroyed()) {
      bubbleWindow.hide();
    }
  });

  mainWindow.on('focus', () => {
    if (APP_ROLE === 'tr') {
      stopAgentBubbleKeepAlive();
      if (bubbleWindow && !bubbleWindow.isDestroyed()) {
        bubbleWindow.hide();
      }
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
      agentBubbleUserDismissed = false;
      showAgentBubbleSafely(true);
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

let agentBubbleKeepAliveTimer = null;
let agentBubbleUserDismissed = false;

function stopAgentBubbleKeepAlive() {
  if (agentBubbleKeepAliveTimer) {
    clearInterval(agentBubbleKeepAliveTimer);
    agentBubbleKeepAliveTimer = null;
  }
}

function startAgentBubbleKeepAlive() {
  if (agentBubbleKeepAliveTimer) return;
  agentBubbleKeepAliveTimer = setInterval(() => {
    if (!bubbleWindow || bubbleWindow.isDestroyed() || !bubbleWindow.isVisible()) {
      stopAgentBubbleKeepAlive();
      return;
    }
    try {
      bubbleWindow.setAlwaysOnTop(true, 'screen-saver', 1);
      bubbleWindow.moveTop();
    } catch {}
  }, 2500);
}

function createFloatingBubbleWindow(showImmediately = false) {
  if (bubbleWindow && !bubbleWindow.isDestroyed()) return bubbleWindow;
  const display = screen.getPrimaryDisplay();
  const area = display?.workArea || { x: 0, y: 0, width: 1280, height: 720 };
  const isTr = APP_ROLE === 'tr';
  const w = isTr ? 92 : 112;
  const h = isTr ? 92 : 126;
  bubbleWindow = new BrowserWindow({
    width: w,
    height: h,
    x: area.x + area.width - w - 12,
    y: area.y + (isTr ? 16 : Math.max(24, Math.round(area.height * 0.34))),
    frame: false,
    transparent: true,
    resizable: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    hasShadow: false,
    show: Boolean(showImmediately),
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });
  try {
    bubbleWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  } catch {}
  bubbleWindow.setAlwaysOnTop(true, 'screen-saver', 1);
  bubbleWindow.loadFile(path.join(__dirname, 'floating-bubble.html'), {
    query: { appRole: APP_ROLE }
  });
  bubbleWindow.webContents.on('did-finish-load', () => {
    if (lastAgentUpdateProgress && lastAgentUpdateProgress.updatePhase !== 'idle') {
      try {
        bubbleWindow.webContents.send('nagah-agent:update-progress', lastAgentUpdateProgress);
      } catch {}
    }
  });
  bubbleWindow.on('closed', () => {
    stopAgentBubbleKeepAlive();
    bubbleWindow = null;
  });
  return bubbleWindow;
}

function showAgentBubbleSafely(force = false) {
  if (!force && agentBubbleUserDismissed) return;
  const bubble = createFloatingBubbleWindow(false);
  if (!bubble || bubble.isDestroyed()) return;
  const surface = () => {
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
    startAgentBubbleKeepAlive();
  };
  if (bubble.webContents.isLoading()) {
    bubble.webContents.once('did-finish-load', surface);
  } else {
    surface();
  }
  setTimeout(surface, 160);
}

ipcMain.handle('nagah-agent:get-app-role', () => APP_ROLE);
ipcMain.handle('nagah-agent:get-update-progress', () => lastAgentUpdateProgress);
ipcMain.handle('nagah-agent:check-differential-update', () => triggerDifferentialUpdateCheck(true));
ipcMain.handle('nagah-agent:install-downloaded-update', () => {
  if (autoUpdater && app.isPackaged && lastAgentUpdateProgress?.updatePhase === 'installed') {
    isQuitting = true;
    if (embeddedService) embeddedService.stop();
    autoUpdater.quitAndInstall(true, true);
    return { ok: true };
  }
  return { ok: false };
});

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
    agentBubbleUserDismissed = true;
    stopAgentBubbleKeepAlive();
    if (bubbleWindow && !bubbleWindow.isDestroyed()) bubbleWindow.hide();
    return { ok: true, mode: 'desktop_hidden_bubble' };
  }
  agentBubbleUserDismissed = false;
  showAgentBubbleSafely(true);
  return { ok: true, mode: 'bubble' };
});

ipcMain.handle('nagah-agent:toggle-maximize', () => {
  if (mainWindow && !mainWindow.isDestroyed()) {
    if (mainWindow.isMaximized()) {
      mainWindow.unmaximize();
    } else {
      mainWindow.maximize();
    }
    return { ok: true, isMaximized: mainWindow.isMaximized() };
  }
  return { ok: false };
});

ipcMain.handle('nagah-agent:close-window', () => {
  if (APP_ROLE === 'lab' && !isLabUnlocked) {
    return { ok: false, error: 'الجهاز مقفل حالياً — فك القفل أولاً أو استخدم رمز الصيانة' };
  }
  try {
    if (bubbleWindow && !bubbleWindow.isDestroyed()) {
      bubbleWindow.destroy();
    }
  } catch {}
  try {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.setKiosk(false);
      mainWindow.setFullScreen(false);
      mainWindow.setAlwaysOnTop(false);
      mainWindow.setClosable(true);
      mainWindow.destroy();
    }
  } catch {}
  app.quit();
  return { ok: true };
});

ipcMain.handle('nagah-agent:hide-bubble', () => {
  agentBubbleUserDismissed = true;
  stopAgentBubbleKeepAlive();
  if (bubbleWindow && !bubbleWindow.isDestroyed()) {
    bubbleWindow.hide();
  }
  return { ok: true };
});

ipcMain.handle('nagah-agent:set-bubble-expanded', (_evt, expanded) => {
  if (!bubbleWindow || bubbleWindow.isDestroyed()) {
    return { ok: false };
  }
  const isTr = APP_ROLE === 'tr';
  const [curX, curY] = bubbleWindow.getPosition();
  const [curW, curH] = bubbleWindow.getSize();
  const centerX = curX + Math.round(curW / 2);
  const centerY = curY + Math.round(curH / 2);
  const nextW = expanded ? 310 : (isTr ? 92 : 112);
  const nextH = expanded ? 310 : (isTr ? 92 : 126);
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
      thumbnailSize: { width: 800, height: 450 }
    });
    if (!sources || sources.length === 0) {
      return { ok: false, error: 'No screen source available' };
    }
    const thumb = sources[0].thumbnail;
    let frame = '';
    for (const q of [54, 40, 28]) {
      const buf = thumb.toJPEG(q);
      const candidate = `data:image/jpeg;base64,${buf.toString('base64')}`;
      frame = candidate;
      if (candidate.length <= 145000) break;
    }
    return {
      ok: true,
      frame,
      width: 800,
      height: 450
    };
  } catch (err) {
    return { ok: false, error: String(err?.message || err) };
  }
});

ipcMain.handle('nagah-agent:get-ipc-token', (event) => {
  const senderUrl = String(event?.senderFrame?.url || event?.sender?.getURL?.() || '');
  const isTrustedWindow =
    (mainWindow && !mainWindow.isDestroyed() && event.sender === mainWindow.webContents) ||
    (bubbleWindow && !bubbleWindow.isDestroyed() && event.sender === bubbleWindow.webContents);
  if (!isTrustedWindow || !senderUrl.startsWith('file://')) {
    return '';
  }
  return LOOPBACK_IPC_TOKEN;
});

ipcMain.handle('nagah-agent:open-os-app', async (event, payload) => {
  try {
    const senderUrl = String(event?.senderFrame?.url || event?.sender?.getURL?.() || '');
    if (!senderUrl.startsWith('file://')) {
      return { ok: false, error: 'Unauthorized frame origin' };
    }
    const target = String(payload?.pathOrUrl || '').trim();
    if (!target) return { ok: false, error: 'Missing path' };
    if (/^https?:\/\//i.test(target)) {
      await shell.openExternal(target);
      return { ok: true };
    }
    // Block UNC network shares and executable/script extensions to prevent arbitrary binary execution
    if (target.startsWith('\\\\') || target.startsWith('//')) {
      return { ok: false, error: 'فتح المسارات الشبكية (UNC) غير مسموح' };
    }
    const ext = path.extname(target).toLowerCase();
    const ALLOWED_DOC_EXTS = new Set(['.pdf', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx', '.txt', '.md', '.csv', '.png', '.jpg', '.jpeg', '.webp', '.gif', '.mp4', '.webm', '.mp3', '.wav']);
    if (!ALLOWED_DOC_EXTS.has(ext)) {
      return { ok: false, error: `امتداد الملف (${ext || 'غير معروف'}) غير مسموح بفتحه تلقائياً لأسباب أمنية` };
    }
    const errMsg = await shell.openPath(target);
    return { ok: !errMsg, error: errMsg || undefined };
  } catch (err) {
    return { ok: false, error: String(err?.message || err) };
  }
});

ipcMain.handle('nagah-agent:get-build-info', () => {
  const pkgPath = path.join(__dirname, '..', 'package.json');
  let version = '1.6.0';
  let buildDate = new Date();
  try {
    const pkgData = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
    if (pkgData?.version) version = String(pkgData.version);
    const stat = fs.statSync(pkgPath);
    if (stat?.mtime) buildDate = stat.mtime;
  } catch {}
  const pad = (n) => String(n).padStart(2, '0');
  const buildTimeFormatted = `${buildDate.getFullYear()}-${pad(buildDate.getMonth() + 1)}-${pad(buildDate.getDate())} ${pad(buildDate.getHours())}:${pad(buildDate.getMinutes())}:${pad(buildDate.getSeconds())}`;
  return {
    version,
    appRole: APP_ROLE,
    buildTimeIso: buildDate.toISOString(),
    buildTimeFormatted
  };
});

app.whenReady().then(() => {
  if (!gotLock) return;
  try {
    session.defaultSession.setDisplayMediaRequestHandler((_request, callback) => {
      desktopCapturer.getSources({ types: ['screen'] }).then((sources) => {
        if (sources && sources[0]) callback({ video: sources[0] });
        else callback({});
      }).catch(() => callback({}));
    });
  } catch {}
  // Guarantee auto-start on Windows boot/logon for Nagah Lab devices
  if (APP_ROLE === 'lab' && process.platform === 'win32' && app.isPackaged) {
    try {
      app.setLoginItemSettings({ openAtLogin: true, path: process.execPath });
    } catch {}
  }
  try {
    embeddedService = new NagahLabService({ appRole: APP_ROLE, ipcToken: LOOPBACK_IPC_TOKEN });
    embeddedService.start();
  } catch {}
  if (!IS_BACKGROUND_ONLY) {
    createCompanionWindow();
  }
  setupTrayIfTrOrLab();
  setupDifferentialAutoUpdater();
  // Fast differential blockmap update check strictly against GitHub Releases (0% Vercel/Firestore quota)
  setTimeout(() => {
    triggerDifferentialUpdateCheck(false).catch(() => {});
  }, 6000);
  differentialUpdateTimer = setInterval(() => {
    triggerDifferentialUpdateCheck(false).catch(() => {});
  }, 30 * 60 * 1000);
});

app.on('before-quit', () => {
  isQuitting = true;
});

app.on('will-quit', () => {
  globalShortcut.unregisterAll();
  if (differentialUpdateTimer) {
    clearInterval(differentialUpdateTimer);
    differentialUpdateTimer = null;
  }
  // Graceful agent stop: only closes IPC & heartbeat without killing student open apps or workspace files
  if (embeddedService) embeddedService.stop();
});

app.on('window-all-closed', () => {
  if (APP_ROLE === 'tr' && !isQuitting) return;
  if (process.platform !== 'darwin') app.quit();
});
