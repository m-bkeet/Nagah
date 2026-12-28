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

function detectWorkspaceRoot(customRoot) {
  if (customRoot && typeof customRoot === 'string' && path.isAbsolute(customRoot)) {
    if (isForbiddenSystemWorkspacePath(customRoot)) {
      throw new Error('مسار النظام غير مسموح كمجلد عمل لطالب المعمل.');
    }
    return path.resolve(customRoot);
  }
  const cfg = readJsonSafe('workspace-config.json', {});
  if (cfg.rootPath && typeof cfg.rootPath === 'string' && !isForbiddenSystemWorkspacePath(cfg.rootPath)) {
    return cfg.rootPath;
  }
  if (process.env.NAGAH_WORKSPACE_ROOT) {
    return process.env.NAGAH_WORKSPACE_ROOT;
  }

  // On Windows, prefer D:\نجاح or E:\نجاح ONLY if those fixed drives actually exist & are writable;
  // otherwise safely place inside user Documents or Home\نجاح (strictly separate from Program Files / AppData exe).
  if (process.platform === 'win32') {
    for (const letter of ['D', 'E', 'F']) {
      const candidateDrive = `${letter}:\\`;
      try {
        if (fs.existsSync(candidateDrive)) {
          const nagahDir = `${candidateDrive}نجاح`;
          fs.mkdirSync(nagahDir, { recursive: true });
          return nagahDir;
        }
      } catch {}
    }
    const docsDir = path.join(os.homedir(), 'Documents', 'نجاح');
    try {
      fs.mkdirSync(docsDir, { recursive: true });
      return docsDir;
    } catch {}
  }

  const fallback = path.join(os.homedir(), 'نجاح');
  try {
    fs.mkdirSync(fallback, { recursive: true });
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
