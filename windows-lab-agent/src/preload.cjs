const { contextBridge, ipcRenderer } = require('electron');

const IPC_BASE = 'http://127.0.0.1:47821';

contextBridge.exposeInMainWorld('nagahLabAgent', {
  getAppRole: () => ipcRenderer.invoke('nagah-agent:get-app-role'),
  getBuildInfo: () => ipcRenderer.invoke('nagah-agent:get-build-info'),
  verifyUnlock: async (payload) => {
    const res = await fetch(`${IPC_BASE}/unlock-verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    return res.json();
  },
  checkUpdate: async () => {
    const res = await fetch(`${IPC_BASE}/check-update`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    });
    return res.json();
  },
  retryConnection: async () => {
    const res = await fetch(`${IPC_BASE}/retry-connection`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    });
    return res.json();
  },
  getStatus: async () => {
    const res = await fetch(`${IPC_BASE}/status`);
    return res.json();
  },
  updateSession: async (session) => {
    const res = await fetch(`${IPC_BASE}/session`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(session)
    });
    return res.json();
  },
  registerDevice: async (payload) => {
    const res = await fetch(`${IPC_BASE}/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    return res.json();
  },
  workspaceProvision: async (payload) => {
    const res = await fetch(`${IPC_BASE}/workspace/provision`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    return res.json();
  },
  workspaceWriteFile: async (payload) => {
    const res = await fetch(`${IPC_BASE}/workspace/write`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    return res.json();
  },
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
  studentBubbleAction: async (payload) => {
    const res = await fetch(`${IPC_BASE}/student-action`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    return res.json();
  },
  openMagnifier: () => ipcRenderer.invoke('nagah-agent:launch-magnifier'),
  bubbleOpenView: (view) => ipcRenderer.invoke('nagah-agent:bubble-open-view', view),
  bubbleLabAction: async (payload) => {
    const res = await fetch(`${IPC_BASE}/bubble-lab-action`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    return res.json();
  },
  pickWorkspaceFolder: () => ipcRenderer.invoke('nagah-agent:pick-workspace-folder'),
  captureScreenFrame: () => ipcRenderer.invoke('nagah-agent:capture-screen'),
  pushScreenFrame: async (payload) => {
    const res = await fetch(`${IPC_BASE}/screen-frame`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    return res.json();
  },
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
