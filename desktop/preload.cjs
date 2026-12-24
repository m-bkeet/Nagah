const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('nagahDesktop', {
  getConfig: () => ipcRenderer.invoke('nagah:get-config'),
  saveConfig: (patch) => ipcRenderer.invoke('nagah:save-config', patch),
  getNetworkInfo: () => ipcRenderer.invoke('nagah:get-network-info'),
  switchMode: (mode) => ipcRenderer.invoke('nagah:switch-mode', mode),
  restartLocalServer: () => ipcRenderer.invoke('nagah:restart-local-server'),
  copyText: (text) => ipcRenderer.invoke('nagah:copy-text', text),
  checkForUpdates: () => ipcRenderer.invoke('nagah:check-for-updates'),
  openExternal: (url) => ipcRenderer.invoke('nagah:open-external', url),
  openStudentKiosk: () => ipcRenderer.invoke('nagah:open-student-kiosk')
});
