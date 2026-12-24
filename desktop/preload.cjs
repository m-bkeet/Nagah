const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('nagahDesktop', {
  getConfig: () => ipcRenderer.invoke('nagah:get-config'),
  verifyPin: (pin) => ipcRenderer.invoke('nagah:verify-pin', pin),
  saveConfig: (patch) => ipcRenderer.invoke('nagah:save-config', patch),
  getNetworkInfo: () => ipcRenderer.invoke('nagah:get-network-info'),
  switchMode: (mode) => ipcRenderer.invoke('nagah:switch-mode', mode),
  setMode: (mode) => ipcRenderer.invoke('nagah:switch-mode', mode),
  setDefaultView: (view) => ipcRenderer.invoke('nagah:set-default-view', view),
  restartLocalServer: () => ipcRenderer.invoke('nagah:restart-local-server'),
  copyText: (text) => ipcRenderer.invoke('nagah:copy-text', text),
  copyLabUrl: () => ipcRenderer.invoke('nagah:copy-lab-url'),
  checkForUpdates: () => ipcRenderer.invoke('nagah:check-for-updates'),
  clearCache: () => ipcRenderer.invoke('nagah:clear-cache'),
  openExternal: (url) => ipcRenderer.invoke('nagah:open-external', url),
  openStudentKiosk: () => ipcRenderer.invoke('nagah:open-student-kiosk'),
  openSettings: () => ipcRenderer.invoke('nagah:open-settings'),
  minimizeWindow: () => ipcRenderer.invoke('nagah:win-minimize'),
  toggleMaximizeWindow: () => ipcRenderer.invoke('nagah:win-toggle-maximize'),
  toggleFullscreen: () => ipcRenderer.invoke('nagah:win-toggle-fullscreen'),
  reloadWindow: () => ipcRenderer.invoke('nagah:win-reload'),
  closeWindow: () => ipcRenderer.invoke('nagah:win-close')
});
