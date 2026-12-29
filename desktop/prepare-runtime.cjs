const fs = require('fs');
const path = require('path');

const rootDir = path.resolve(__dirname, '..');
const runtimeDir = path.join(__dirname, 'server-runtime');

fs.rmSync(runtimeDir, { recursive: true, force: true });
fs.mkdirSync(runtimeDir, { recursive: true });

const copyIfExists = (relSrc, relDst) => {
  const src = path.join(rootDir, relSrc);
  const dst = path.join(runtimeDir, relDst);
  if (fs.existsSync(src)) {
    fs.cpSync(src, dst, { recursive: true, force: true });
  }
};

copyIfExists('dist', 'dist');
copyIfExists('server.cjs', 'server.cjs');
copyIfExists('firebase-applet-config.json', 'firebase-applet-config.json');
copyIfExists('public', 'public');
copyIfExists(path.join('server', 'assets'), path.join('server', 'assets'));

// Ensure Nagah Center circular logo icons are synced for Electron window, taskbar, and NSIS installer
const logoPngSrc = fs.existsSync(path.join(rootDir, 'public', 'nagah-logo-circle.png'))
  ? path.join(rootDir, 'public', 'nagah-logo-circle.png')
  : path.join(rootDir, 'public', 'icon-512.png');
const logoIcoSrc = fs.existsSync(path.join(rootDir, 'public', 'nagah-logo-circle.ico'))
  ? path.join(rootDir, 'public', 'nagah-logo-circle.ico')
  : path.join(rootDir, 'public', 'favicon.ico');
if (fs.existsSync(logoPngSrc)) {
  fs.copyFileSync(logoPngSrc, path.join(__dirname, 'icon.png'));
}
if (fs.existsSync(logoIcoSrc)) {
  fs.copyFileSync(logoIcoSrc, path.join(__dirname, 'icon.ico'));
}
const transparentLogoSrc = path.join(rootDir, 'public', 'logo-transparent.png');
if (fs.existsSync(transparentLogoSrc)) {
  fs.copyFileSync(transparentLogoSrc, path.join(__dirname, 'logo-transparent.png'));
}

const rootPkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'));
const keep = [
  '@google/genai',
  'body-parser',
  'cors',
  'express',
  'firebase',
  'jszip',
  'pg',
  'proxy-addr',
  'read-excel-file',
  'write-excel-file',
  'ws'
];

const deps = {};
for (const name of keep) {
  if (rootPkg.dependencies && rootPkg.dependencies[name]) {
    deps[name] = rootPkg.dependencies[name];
  }
}

const runtimePkg = {
  name: 'nagah-server-runtime',
  version: rootPkg.version || '1.0.0',
  private: true,
  main: 'server.cjs',
  dependencies: deps
};

fs.writeFileSync(
  path.join(runtimeDir, 'package.json'),
  JSON.stringify(runtimePkg, null, 2) + '\n',
  'utf8'
);

console.log('[prepare-runtime] Prepared slim desktop/server-runtime with', Object.keys(deps).length, 'runtime packages and synced Nagah icons.');
