/**
 * Lightweight Internal Hot-Updater for Nagah Admin Desktop
 * Downloads only the ~2–6 MB UI + server.cjs bundle (NOT the 200–700 MB .exe installer),
 * verifies SHA-256, keeps a rollback backup, and never touches user database folders.
 */
const fs = require('fs');
const path = require('path');
const https = require('https');
const http = require('http');
const crypto = require('crypto');
const { execFile } = require('child_process');

const DEFAULT_MANIFEST_URL =
  'https://github.com/m-bkeet/Nagah/releases/download/nagah-hotupdate-latest/hotupdate-manifest.json';

function compareSemver(a, b) {
  const pa = String(a || '0.0.0').replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
  const pb = String(b || '0.0.0').replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < 3; i++) {
    if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) - (pb[i] || 0);
  }
  return 0;
}

function getHotDirs(userDataDir) {
  const root = path.join(userDataDir, 'hot-update');
  return {
    root,
    current: path.join(root, 'current'),
    backup: path.join(root, 'backup'),
    staging: path.join(root, 'staging'),
    tmpZip: path.join(root, 'hotupdate.zip'),
    metaFile: path.join(root, 'installed-meta.json')
  };
}

function readInstalledHotMeta(userDataDir) {
  try {
    const { metaFile } = getHotDirs(userDataDir);
    if (!fs.existsSync(metaFile)) return null;
    return JSON.parse(fs.readFileSync(metaFile, 'utf8'));
  } catch {
    return null;
  }
}

function isValidHotBundleDir(dirPath) {
  if (!dirPath || !fs.existsSync(dirPath)) return false;
  const hasIndex = fs.existsSync(path.join(dirPath, 'public', 'index.html'));
  const hasServer = fs.existsSync(path.join(dirPath, 'server.cjs'));
  return hasIndex && hasServer;
}

function getActiveHotRuntimeDir(userDataDir, shellVersion) {
  try {
    const { current, backup } = getHotDirs(userDataDir);
    const meta = readInstalledHotMeta(userDataDir);
    if (meta?.minShellVersion && compareSemver(shellVersion, meta.minShellVersion) < 0) {
      return null;
    }
    if (isValidHotBundleDir(current)) {
      return current;
    }
    if (isValidHotBundleDir(backup)) {
      return backup;
    }
  } catch {}
  return null;
}

function fetchJson(url, timeoutMs = 6000, redirects = 5) {
  return new Promise((resolve, reject) => {
    const client = url.startsWith('https:') ? https : http;
    const req = client.get(url, { timeout: timeoutMs, headers: { 'User-Agent': 'Nagah-Desktop-HotUpdater' } }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location && redirects > 0) {
        res.resume();
        const nextUrl = new URL(res.headers.location, url).toString();
        return resolve(fetchJson(nextUrl, timeoutMs, redirects - 1));
      }
      if (res.statusCode !== 200) {
        res.resume();
        return reject(new Error(`HTTP ${res.statusCode}`));
      }
      let body = '';
      res.setEncoding('utf8');
      res.on('data', (chunk) => { body += chunk; });
      res.on('end', () => {
        try {
          resolve(JSON.parse(body));
        } catch (err) {
          reject(err);
        }
      });
    });
    req.on('error', reject);
    req.on('timeout', () => { req.destroy(new Error('timeout')); });
  });
}

function downloadFileWithProgress(url, destPath, onProgress, redirects = 6) {
  return new Promise((resolve, reject) => {
    const client = url.startsWith('https:') ? https : http;
    const req = client.get(url, { timeout: 30000, headers: { 'User-Agent': 'Nagah-Desktop-HotUpdater' } }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location && redirects > 0) {
        res.resume();
        const nextUrl = new URL(res.headers.location, url).toString();
        return resolve(downloadFileWithProgress(nextUrl, destPath, onProgress, redirects - 1));
      }
      if (res.statusCode !== 200) {
        res.resume();
        return reject(new Error(`HTTP ${res.statusCode}`));
      }
      const total = parseInt(res.headers['content-length'] || '0', 10) || 0;
      let received = 0;
      const hash = crypto.createHash('sha256');
      fs.mkdirSync(path.dirname(destPath), { recursive: true });
      const file = fs.createWriteStream(destPath);
      res.on('data', (chunk) => {
        received += chunk.length;
        hash.update(chunk);
        if (total > 0 && typeof onProgress === 'function') {
          onProgress(Math.min(95, Math.round((received / total) * 95)));
        }
      });
      res.pipe(file);
      file.on('finish', () => {
        file.close(() => resolve({ sha256: hash.digest('hex'), sizeBytes: received }));
      });
      file.on('error', (err) => {
        try { fs.unlinkSync(destPath); } catch {}
        reject(err);
      });
    });
    req.on('error', reject);
    req.on('timeout', () => { req.destroy(new Error('download_timeout')); });
  });
}

function extractZip(zipPath, targetDir) {
  return new Promise((resolve, reject) => {
    fs.rmSync(targetDir, { recursive: true, force: true });
    fs.mkdirSync(targetDir, { recursive: true });
    if (process.platform === 'win32') {
      execFile(
        'powershell.exe',
        ['-NoProfile', '-Command', `Expand-Archive -Path '${zipPath.replace(/'/g, "''")}' -DestinationPath '${targetDir.replace(/'/g, "''")}' -Force`],
        { timeout: 60000 },
        (err) => (err ? reject(err) : resolve(true))
      );
    } else {
      execFile('unzip', ['-oq', zipPath, '-d', targetDir], { timeout: 60000 }, (err) =>
        err ? reject(err) : resolve(true)
      );
    }
  });
}

async function checkHotUpdate({ userDataDir, shellVersion, manifestUrl = DEFAULT_MANIFEST_URL }) {
  try {
    const manifest = await fetchJson(`${manifestUrl}?t=${Date.now()}`, 5000);
    if (!manifest || !manifest.version || !manifest.downloadUrl) {
      return { ok: false, updateAvailable: false };
    }
    const installed = readInstalledHotMeta(userDataDir);
    const activeHotVer = installed?.version || shellVersion;
    const minShell = manifest.minShellVersion || '1.0.0';

    if (compareSemver(shellVersion, minShell) < 0) {
      return {
        ok: true,
        updateAvailable: true,
        updateKind: 'shell',
        requiresReinstall: true,
        currentVersion: activeHotVer,
        shellVersion,
        latestVersion: manifest.version,
        minShellVersion: minShell,
        sizeMB: manifest.sizeMB || null,
        releasedAt: manifest.releasedAt || null,
        changelog: manifest.changelog || []
      };
    }

    const sameCommit = installed?.commitSha && manifest.commitSha && installed.commitSha === manifest.commitSha;
    const newer = compareSemver(manifest.version, activeHotVer) > 0 || (!sameCommit && manifest.commitSha && !installed?.commitSha && compareSemver(manifest.version, shellVersion) >= 0);

    return {
      ok: true,
      updateAvailable: Boolean(newer),
      updateKind: 'hot',
      requiresReinstall: false,
      currentVersion: activeHotVer,
      shellVersion,
      latestVersion: manifest.version,
      commitSha: manifest.commitSha || null,
      sizeBytes: manifest.sizeBytes || null,
      sizeMB: manifest.sizeMB || (manifest.sizeBytes ? Number((manifest.sizeBytes / 1048576).toFixed(2)) : null),
      sha256: manifest.sha256 || null,
      downloadUrl: manifest.downloadUrl,
      releasedAt: manifest.releasedAt || null,
      changelog: Array.isArray(manifest.changelog) ? manifest.changelog : []
    };
  } catch (err) {
    return { ok: false, updateAvailable: false, error: String(err?.message || err) };
  }
}

async function applyHotUpdate({ userDataDir, shellVersion, manifest, onProgress }) {
  const dirs = getHotDirs(userDataDir);
  if (!manifest?.downloadUrl) {
    throw new Error('Missing hot-update download URL');
  }
  if (manifest.minShellVersion && compareSemver(shellVersion, manifest.minShellVersion) < 0) {
    throw new Error('SHELL_UPGRADE_REQUIRED');
  }

  fs.mkdirSync(dirs.root, { recursive: true });
  const { sha256 } = await downloadFileWithProgress(manifest.downloadUrl, dirs.tmpZip, onProgress);

  if (manifest.sha256 && sha256.toLowerCase() !== String(manifest.sha256).toLowerCase()) {
    try { fs.unlinkSync(dirs.tmpZip); } catch {}
    throw new Error('SHA-256 verification failed — corrupted download discarded');
  }

  await extractZip(dirs.tmpZip, dirs.staging);
  try { fs.unlinkSync(dirs.tmpZip); } catch {}

  if (!isValidHotBundleDir(dirs.staging)) {
    fs.rmSync(dirs.staging, { recursive: true, force: true });
    throw new Error('Hot-update package incomplete (missing server.cjs or public/index.html)');
  }

  // Preserve current active bundle as rollback backup before swapping
  if (isValidHotBundleDir(dirs.current)) {
    fs.rmSync(dirs.backup, { recursive: true, force: true });
    fs.renameSync(dirs.current, dirs.backup);
  }
  fs.renameSync(dirs.staging, dirs.current);

  const meta = {
    version: manifest.version,
    commitSha: manifest.commitSha || null,
    minShellVersion: manifest.minShellVersion || '1.0.0',
    installedAt: new Date().toISOString(),
    sizeMB: manifest.sizeMB || null,
    sha256
  };
  fs.writeFileSync(dirs.metaFile, JSON.stringify(meta, null, 2), 'utf8');
  if (typeof onProgress === 'function') onProgress(100);
  return { ok: true, meta, runtimeDir: dirs.current };
}

function getHotUpdateStatus(userDataDir, shellVersion) {
  const installed = readInstalledHotMeta(userDataDir);
  const activeDir = getActiveHotRuntimeDir(userDataDir, shellVersion);
  return {
    active: Boolean(activeDir),
    activeDir: activeDir || null,
    shellVersion,
    hotVersion: installed?.version || null,
    commitSha: installed?.commitSha || null,
    installedAt: installed?.installedAt || null,
    sizeMB: installed?.sizeMB || null
  };
}

module.exports = {
  checkHotUpdate,
  applyHotUpdate,
  getActiveHotRuntimeDir,
  getHotUpdateStatus,
  readInstalledHotMeta
};
