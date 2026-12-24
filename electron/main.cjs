const { app, BrowserWindow } = require('electron');
const path = require('path');
const { fork } = require('child_process');

let mainWindow;
let serverProcess;

function startServer() {
  try {
    const serverPath = path.join(app.getAppPath(), 'server.cjs');
    serverProcess = fork(serverPath, [], {
      env: { ...process.env, PORT: '3000', NODE_ENV: 'production' }
    });
  } catch (e) {
    console.error('Failed to start local server:', e);
  }
}

function createWindow() {
  startServer();
  mainWindow = new BrowserWindow({
    width: 1366,
    height: 850,
    autoHideMenuBar: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true
    },
    icon: path.join(app.getAppPath(), 'public/favicon.ico')
  });

  setTimeout(() => {
    mainWindow.loadURL('http://localhost:3000').catch(() => {
      setTimeout(() => {
        mainWindow.loadURL('http://localhost:3000');
      }, 1000);
    });
  }, 1200);

  mainWindow.on('closed', () => {
    mainWindow = null;
    if (serverProcess) {
      serverProcess.kill();
    }
  });
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (serverProcess) serverProcess.kill();
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
