const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const { execFileSync } = require('child_process');
const { readJsonSafe, writeJsonAtomic, appendDiagnosticLog } = require('./connectionManager.cjs');

/**
 * Dynamically selects safe local Nagah/ workspace directory OUTSIDE Electron install directory.
 * Never hardcodes D: — inspects configured path or detects writable non-system drives / user Documents.
 */
function isForbiddenSystemWorkspacePath(candidatePath) {
  const norm = path.resolve(String(candidatePath || '')).toLowerCase();
  if (!norm || norm.startsWith('\\\\')) return true;
  const blockedFragments = [
    '\\windows\\',
    '\\system32',
    '\\program files',
    '\\programdata\\microsoft\\windows\\start menu',
    '\\appdata\\roaming\\microsoft\\windows\\start menu',
    '\\startup'
  ];
  return blockedFragments.some((frag) => norm.includes(frag));
}

function isWritableDirectory(dirPath) {
  try {
    fs.mkdirSync(dirPath, { recursive: true });
    const probe = path.join(dirPath, `.write_probe_${process.pid}_${Date.now()}`);
    fs.writeFileSync(probe, 'ok', 'utf8');
    fs.unlinkSync(probe);
    return true;
  } catch {
    return false;
  }
}

function ensureLabSubdirs(baseRoot) {
  try {
    fs.mkdirSync(path.join(baseRoot, 'data'), { recursive: true });
    fs.mkdirSync(path.join(baseRoot, 'media-inbox'), { recursive: true });
  } catch {}
}

function detectWorkspaceRoot(customRoot) {
  if (customRoot && typeof customRoot === 'string' && path.isAbsolute(customRoot)) {
    if (isForbiddenSystemWorkspacePath(customRoot)) {
      throw new Error('مسار النظام غير مسموح كمجلد عمل لطالب المعمل.');
    }
    const resolvedCustom = path.resolve(customRoot);
    if (isWritableDirectory(resolvedCustom)) {
      ensureLabSubdirs(resolvedCustom);
      return resolvedCustom;
    }
  }
  const cfg = readJsonSafe('workspace-config.json', {});
  if (cfg.rootPath && typeof cfg.rootPath === 'string' && !isForbiddenSystemWorkspacePath(cfg.rootPath)) {
    if (isWritableDirectory(cfg.rootPath)) {
      ensureLabSubdirs(cfg.rootPath);
      return cfg.rootPath;
    }
  }
  if (process.env.NAGAH_WORKSPACE_ROOT && isWritableDirectory(process.env.NAGAH_WORKSPACE_ROOT)) {
    ensureLabSubdirs(process.env.NAGAH_WORKSPACE_ROOT);
    return process.env.NAGAH_WORKSPACE_ROOT;
  }

  // Student Lab PCs default to E:\NagahLab (data + media-inbox) after one-time setup,
  // with safe automatic fallback to AppData/userData if E: is missing or read-only.
  if (process.platform === 'win32') {
    const primaryLabDrive = 'E:\\';
    const primaryLabRoot = 'E:\\NagahLab';
    try {
      if (fs.existsSync(primaryLabDrive) && isWritableDirectory(primaryLabRoot)) {
        ensureLabSubdirs(primaryLabRoot);
        writeJsonAtomic('workspace-config.json', {
          rootPath: primaryLabRoot,
          dataDir: path.join(primaryLabRoot, 'data'),
          mediaInboxDir: path.join(primaryLabRoot, 'media-inbox'),
          updatedAt: new Date().toISOString()
        });
        return primaryLabRoot;
      }
    } catch {}

    // Safe fallback to AppData/userData (%LOCALAPPDATA%\NagahLab or %APPDATA%\NagahLab) when E: is missing or read-only
    const appDataBase = process.env.LOCALAPPDATA || process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Local');
    const appDataFallback = path.join(appDataBase, 'NagahLab');
    if (isWritableDirectory(appDataFallback)) {
      ensureLabSubdirs(appDataFallback);
      return appDataFallback;
    }
  }

  const fallback = path.join(os.homedir(), 'NagahLab');
  try {
    fs.mkdirSync(fallback, { recursive: true });
    ensureLabSubdirs(fallback);
  } catch {}
  return fallback;
}

function getWorkspaceDiagnostics(rootPath) {
  const target = rootPath || detectWorkspaceRoot();
  let freeBytes = null;
  let totalBytes = null;
  try {
    if (typeof fs.statfsSync === 'function') {
      const st = fs.statfsSync(target);
      freeBytes = st.bavail * st.bsize;
      totalBytes = st.blocks * st.bsize;
    } else if (process.platform === 'win32') {
      const driveLetter = path.parse(target).root.replace(/\\$/, '');
      const out = execFileSync(
        'powershell.exe',
        ['-NoProfile', '-Command', `(Get-PSDrive -Name '${driveLetter.replace(':', '')}').Free`],
        { timeout: 3000, windowsHide: true }
      ).toString('utf8').trim();
      const parsed = Number(out);
      if (Number.isFinite(parsed)) freeBytes = parsed;
    }
  } catch {}

  const minRecommendedBytes = 2 * 1024 * 1024 * 1024; // 2 GB
  return {
    rootPath: target,
    freeBytes,
    freeGb: freeBytes !== null ? Number((freeBytes / (1024 ** 3)).toFixed(2)) : null,
    totalGb: totalBytes !== null ? Number((totalBytes / (1024 ** 3)).toFixed(2)) : null,
    lowSpaceWarning: freeBytes !== null && freeBytes < minRecommendedBytes
  };
}

function safeResolveUnderRoot(rootPath, relativePath) {
  const rootResolved = path.resolve(rootPath);
  const cleanRel = String(relativePath || '')
    .replace(/^(?:Nagah|نجاح)[\\/]+/i, '')
    .replace(/\.\./g, '')
    .replace(/^[/\\]+/, '');
  const full = path.resolve(rootResolved, cleanRel);
  const rootPrefix = rootResolved.endsWith(path.sep) ? rootResolved : `${rootResolved}${path.sep}`;
  if (full !== rootResolved && !full.startsWith(rootPrefix)) {
    throw new Error('مسار غير مسموح به خارج مجلد نجاح المحلي.');
  }
  return full;
}

function provisionFolders({ rootPath, relativePaths = [] }) {
  const resolvedRoot = detectWorkspaceRoot(rootPath);
  fs.mkdirSync(resolvedRoot, { recursive: true });
  writeJsonAtomic('workspace-config.json', { rootPath: resolvedRoot, updatedAt: new Date().toISOString() });

  let createdCount = 0;
  for (const rel of relativePaths) {
    try {
      const targetDir = safeResolveUnderRoot(resolvedRoot, rel);
      fs.mkdirSync(targetDir, { recursive: true });
      createdCount += 1;
    } catch {}
  }

  return {
    ok: true,
    rootPath: resolvedRoot,
    createdCount,
    diagnostics: getWorkspaceDiagnostics(resolvedRoot)
  };
}

function writeWorkspaceFile({ relativePath, bytes, overwrite = false }) {
  const rootPath = detectWorkspaceRoot();
  let targetFile = safeResolveUnderRoot(rootPath, relativePath);
  fs.mkdirSync(path.dirname(targetFile), { recursive: true });

  if (fs.existsSync(targetFile) && !overwrite) {
    const ext = path.extname(targetFile);
    const base = targetFile.slice(0, targetFile.length - ext.length);
    let idx = 2;
    while (fs.existsSync(`${base}_v${idx}${ext}`) && idx < 50) idx += 1;
    targetFile = `${base}_v${idx}${ext}`;
  }

  const buffer = Buffer.from(Array.isArray(bytes) ? bytes : Buffer.from(bytes || ''));
  const tmp = `${targetFile}.tmp`;
  fs.writeFileSync(tmp, buffer);
  fs.renameSync(tmp, targetFile);

  const sha256 = crypto.createHash('sha256').update(buffer).digest('hex');
  appendDiagnosticLog('INFO', 'LocalWorkspace', `Saved file locally: ${targetFile}`, { sizeBytes: buffer.length });
  return {
    ok: true,
    absolutePath: targetFile,
    rootPath,
    sha256,
    sizeBytes: buffer.length
  };
}

module.exports = {
  detectWorkspaceRoot,
  getWorkspaceDiagnostics,
  safeResolveUnderRoot,
  provisionFolders,
  writeWorkspaceFile
};
