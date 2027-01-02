const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('nagahDesktop', {
  getConfig: () => ipcRenderer.invoke('nagah:get-config'),
  verifyPin: (pin) => ipcRenderer.invoke('nagah:verify-pin', pin),
  saveConfig: (patch) => ipcRenderer.invoke('nagah:save-config', patch),
  chooseDataDir: () => ipcRenderer.invoke('nagah:choose-data-dir'),
  getNetworkInfo: () => ipcRenderer.invoke('nagah:get-network-info'),
  switchMode: (mode) => ipcRenderer.invoke('nagah:switch-mode', mode),
  setMode: (mode) => ipcRenderer.invoke('nagah:switch-mode', mode),
  setDefaultView: (view) => ipcRenderer.invoke('nagah:set-default-view', view),
  restartLocalServer: () => ipcRenderer.invoke('nagah:restart-local-server'),
  copyText: (text) => ipcRenderer.invoke('nagah:copy-text', text),
  copyLabUrl: () => ipcRenderer.invoke('nagah:copy-lab-url'),
  getAppVersion: () => ipcRenderer.invoke('nagah:get-app-version'),
  checkForUpdates: () => ipcRenderer.invoke('nagah:check-for-updates'),
  checkForUpdatesSilent: () => ipcRenderer.invoke('nagah:check-for-updates-silent'),
  downloadUpdateBackground: () => ipcRenderer.invoke('nagah:download-update-background'),
  installDownloadedUpdate: () => ipcRenderer.invoke('nagah:install-downloaded-update'),
  startUpdate: (downloadUrl) => ipcRenderer.invoke('nagah:start-update', downloadUrl),
  getReleaseStatus: () => ipcRenderer.invoke('nagah:get-release-status'),
  getHotUpdateStatus: () => ipcRenderer.invoke('nagah:get-hot-update-status'),
  onUpdateProgress: (cb) => {
    const handler = (_event, payload) => {
      if (typeof cb === 'function') cb(payload);
    };
    ipcRenderer.on('nagah:update-progress', handler);
    return () => ipcRenderer.removeListener('nagah:update-progress', handler);
  },
  clearCache: () => ipcRenderer.invoke('nagah:clear-cache'),
  openExternal: (url) => ipcRenderer.invoke('nagah:open-external', url),
  openStudentKiosk: () => ipcRenderer.invoke('nagah:open-student-kiosk'),
  openSettings: () => ipcRenderer.invoke('nagah:open-settings'),
  openLanFirewall: () => ipcRenderer.invoke('nagah:open-lan-firewall'),
  showFloatingToolbar: () => ipcRenderer.invoke('nagah:show-bubble'),
  toggleFloatingToolbar: () => ipcRenderer.invoke('nagah:toggle-bubble'),
  minimizeToFloatingToolbar: () => ipcRenderer.invoke('nagah:minimize-to-floating'),
  setBubblePinned: (pinned) => ipcRenderer.invoke('nagah:set-bubble-pinned', pinned),
  hideFloatingToolbar: () => ipcRenderer.invoke('nagah:hide-bubble'),
  restoreMainWindow: () => ipcRenderer.invoke('nagah:restore-main-window'),
  hideBubble: () => ipcRenderer.invoke('nagah:hide-bubble'),
  moveBubbleBy: (delta) => ipcRenderer.invoke('nagah:move-bubble-by', delta),
  setBubbleCollapsed: (collapsed) => ipcRenderer.invoke('nagah:set-bubble-collapsed', collapsed),
  setBubbleExpanded: (expanded) => ipcRenderer.invoke('nagah:set-bubble-expanded', expanded),
  setBubbleMode: (mode) => ipcRenderer.invoke('nagah:set-bubble-mode', mode),
  getBubbleQuadrant: () => ipcRenderer.invoke('nagah:get-bubble-quadrant'),
  dockBubbleBottomLeft: () => ipcRenderer.invoke('nagah:dock-bubble-bottom-left'),
  setOverlayMode: (mode) => ipcRenderer.invoke('nagah:set-overlay-mode', mode),
  captureScreenSnapshot: () => ipcRenderer.invoke('nagah:capture-screen-snapshot'),
  capturePageSnapshot: () => ipcRenderer.invoke('nagah:capture-page-snapshot'),
  onOverlayModeChanged: (cb) => {
    const handler = (_event, payload) => {
      if (typeof cb === 'function') cb(payload);
    };
    ipcRenderer.on('nagah:overlay-mode-changed', handler);
    return () => ipcRenderer.removeListener('nagah:overlay-mode-changed', handler);
  },
  onOverlayCursor: (cb) => {
    const handler = (_event, pt) => {
      if (typeof cb === 'function') cb(pt);
    };
    ipcRenderer.on('nagah:overlay-cursor', handler);
    return () => ipcRenderer.removeListener('nagah:overlay-cursor', handler);
  },
  triggerTrainerAction: (action) => ipcRenderer.invoke('nagah:trainer-action', action),
  onTrainerAction: (cb) => {
    const handler = (_event, action) => {
      if (typeof cb === 'function') cb(action);
    };
    ipcRenderer.on('nagah:trainer-action', handler);
    return () => ipcRenderer.removeListener('nagah:trainer-action', handler);
  },
  googleOAuthAvailable: () => ipcRenderer.invoke('nagah:google-oauth-available'),
  googleOAuthLoopback: (scopes) => ipcRenderer.invoke('nagah:google-oauth-loopback', scopes),
  flushSyncNow: (reason) => ipcRenderer.invoke('nagah:flush-sync', reason),
  getDeviceTrustInfo: () => ipcRenderer.invoke('nagah:get-device-trust'),
  enrollTrustedOwnerDevice: (payload) => ipcRenderer.invoke('nagah:enroll-owner-device', payload),
  revokeTrustedOwnerDevice: () => ipcRenderer.invoke('nagah:revoke-owner-device'),
  downloadFile: (opts) => ipcRenderer.invoke('nagah:download-file', opts),
  onDownloadProgress: (cb) => {
    const handler = (_event, payload) => {
      if (typeof cb === 'function') cb(payload);
    };
    ipcRenderer.on('nagah:download-progress', handler);
    return () => ipcRenderer.removeListener('nagah:download-progress', handler);
  },
  minimizeWindow: () => ipcRenderer.invoke('nagah:win-minimize'),
  toggleMaximizeWindow: () => ipcRenderer.invoke('nagah:win-toggle-maximize'),
  toggleFullscreen: () => ipcRenderer.invoke('nagah:win-toggle-fullscreen'),
  reloadWindow: () => ipcRenderer.invoke('nagah:win-reload'),
  closeWindow: () => ipcRenderer.invoke('nagah:win-close')
});
