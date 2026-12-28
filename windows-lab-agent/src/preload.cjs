const { contextBridge, ipcRenderer } = require('electron');

const IPC_BASE = 'http://127.0.0.1:47821';
let ipcTokenPromise = null;
function getIpcToken() {
  if (!ipcTokenPromise) {
    ipcTokenPromise = ipcRenderer.invoke('nagah-agent:get-ipc-token').catch(() => '');
  }
  return ipcTokenPromise;
}
async function ipcFetch(pathname, options = {}) {
  const tok = await getIpcToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
    ...(tok ? { 'X-Nagah-Ipc-Token': tok } : {})
  };
  const res = await fetch(`${IPC_BASE}${pathname}`, { ...options, headers });
  return res.json();
}

contextBridge.exposeInMainWorld('nagahLabAgent', {
  getAppRole: () => ipcRenderer.invoke('nagah-agent:get-app-role'),
  getBuildInfo: () => ipcRenderer.invoke('nagah-agent:get-build-info'),
  verifyUnlock: (payload) => ipcFetch('/unlock-verify', { method: 'POST', body: JSON.stringify(payload) }),
  checkUpdate: () => ipcFetch('/check-update', { method: 'POST', body: '{}' }),
  retryConnection: () => ipcFetch('/retry-connection', { method: 'POST', body: '{}' }),
  getStatus: (opts) => ipcFetch(opts && opts.peek ? '/status?peek=1' : '/status', { method: 'GET' }),
  updateSession: (session) => ipcFetch('/session', { method: 'POST', body: JSON.stringify(session) }),
  registerDevice: (payload) => ipcFetch('/register', { method: 'POST', body: JSON.stringify(payload) }),
  workspaceProvision: (payload) => ipcFetch('/workspace/provision', { method: 'POST', body: JSON.stringify(payload) }),
  workspaceWriteFile: (payload) => ipcFetch('/workspace/write', { method: 'POST', body: JSON.stringify(payload) }),
  openWithOsApp: (payload) => ipcRenderer.invoke('nagah-agent:open-os-app', payload),
  setKiosk: (enabled) => ipcRenderer.invoke('nagah-agent:set-kiosk', Boolean(enabled)),
  setUnlockState: (payload) => ipcRenderer.invoke('nagah-agent:set-unlock-state', payload),
  getLockPause: () => ipcRenderer.invoke('nagah-agent:get-lock-pause'),
  setLockPause: (payload) => ipcRenderer.invoke('nagah-agent:set-lock-pause', payload),
  minimizeToBubble: (opts) => ipcRenderer.invoke('nagah-agent:minimize-to-bubble', opts),
  toggleMaximize: () => ipcRenderer.invoke('nagah-agent:toggle-maximize'),
  closeWindow: () => ipcRenderer.invoke('nagah-agent:close-window'),
  hideBubble: () => ipcRenderer.invoke('nagah-agent:hide-bubble'),
  restoreFromBubble: () => ipcRenderer.invoke('nagah-agent:restore-from-bubble'),
  setBubbleExpanded: (expanded) => ipcRenderer.invoke('nagah-agent:set-bubble-expanded', Boolean(expanded)),
  moveBubbleBy: (delta) => ipcRenderer.invoke('nagah-agent:move-bubble-by', delta),
  logoutAndLock: () => ipcRenderer.invoke('nagah-agent:logout-and-lock'),
  studentBubbleAction: (payload) => ipcFetch('/student-action', { method: 'POST', body: JSON.stringify(payload) }),
  openMagnifier: () => ipcRenderer.invoke('nagah-agent:launch-magnifier'),
  bubbleOpenView: (view) => ipcRenderer.invoke('nagah-agent:bubble-open-view', view),
  bubbleLabAction: (payload) => ipcFetch('/bubble-lab-action', { method: 'POST', body: JSON.stringify(payload) }),
  pickWorkspaceFolder: () => ipcRenderer.invoke('nagah-agent:pick-workspace-folder'),
  captureScreenFrame: () => ipcRenderer.invoke('nagah-agent:capture-screen'),
  pushScreenFrame: (payload) => ipcFetch('/screen-frame', { method: 'POST', body: JSON.stringify(payload) }),
  getUpdateProgress: () => ipcRenderer.invoke('nagah-agent:get-update-progress'),
  checkDifferentialUpdate: () => ipcRenderer.invoke('nagah-agent:check-differential-update'),
  installDownloadedUpdate: () => ipcRenderer.invoke('nagah-agent:install-downloaded-update'),
  onUpdateProgress: (cb) => {
    const handler = (_evt, payload) => {
      if (typeof cb === 'function') cb(payload);
    };
    ipcRenderer.on('nagah-agent:update-progress', handler);
    return () => ipcRenderer.removeListener('nagah-agent:update-progress', handler);
  },
  onOpenAdminMaintenance: (cb) => {
    ipcRenderer.on('nagah-agent:open-admin-maintenance', () => cb());
  },
  onOpenView: (cb) => {
    ipcRenderer.on('nagah-agent:open-view', (_evt, viewName) => cb(viewName));
  },
  onForceLogoutLock: (cb) => {
    ipcRenderer.on('nagah-agent:force-logout-lock', () => cb());
  }
});
