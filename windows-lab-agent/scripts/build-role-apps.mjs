import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const AGENT_ROOT = path.resolve(__dirname, '..');

/**
 * Official Windows Companion Apps Built from windows-lab-agent/:
 *   1. lab -> «نجاح لاب» (Nagah-Lab-Setup-${version}.exe) — Lab & Student Kiosk + Agent Service
 *   2. tr  -> «نجاح TR» (Nagah-TR-Setup-${version}.exe)  — Unified Trainer & Accountant App (Server RBAC isolated)
 * Note: The full Admin desktop app («نجاح») is built independently from /desktop/ (Nagah-Setup-${version}.exe).
 * No separate Accountant desktop .exe is ever produced.
 */
const ROLE_DEFS = {
  lab: {
    appId: 'com.nagah.lab',
    productName: 'Nagah Lab',
    shortcutName: 'نجاح لاب',
    artifactPrefix: 'Nagah-Lab-Setup',
    updateChannel: 'lab',
    description: 'نجاح لاب — تطبيق المعمل وأجهزة الطلاب والتشغيل المحلي والتحديث الآمن'
  },
  tr: {
    appId: 'com.nagah.tr',
    productName: 'Nagah TR',
    shortcutName: 'نجاح TR',
    artifactPrefix: 'Nagah-TR-Setup',
    updateChannel: 'tr',
    description: 'نجاح TR — تطبيق المدرب والمحاسب الموحد بصلاحيات معزولة من الخادم'
  }
};

function normalizeTargetRole(raw) {
  const key = String(raw || 'all').trim().toLowerCase();
  if (key === 'all') return ['lab', 'tr'];
  if (key === 'lab' || key === 'nagah_lab' || key === 'student') return ['lab'];
  if (key === 'tr' || key === 'nagah_tr' || key === 'teacher' || key === 'trainer' || key === 'accountant') return ['tr'];
  if (key === 'admin' || key === 'nagah') {
    console.warn('[NagahBuilder] Admin desktop app «نجاح» is built from /desktop/ rather than windows-lab-agent. Skipping.');
    return [];
  }
  throw new Error(`Unknown role: ${raw}. Supported values: all, lab, tr`);
}

function parseArgs() {
  const args = process.argv.slice(2);
  let role = 'all';
  let dryRun = false;
  let versionOverride = null;
  for (const a of args) {
    if (a.startsWith('--role=')) role = a.split('=')[1].trim().toLowerCase();
    if (a.startsWith('--version=')) versionOverride = a.split('=')[1].trim();
    if (a === '--dry-run') dryRun = true;
  }
  return { role, dryRun, versionOverride };
}

function buildRole(roleKey, { dryRun, versionOverride }) {
  const def = ROLE_DEFS[roleKey];
  if (!def) throw new Error(`Unknown role: ${roleKey}`);

  const pkgPath = path.join(AGENT_ROOT, 'package.json');
  const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
  const originalPkgStr = JSON.stringify(pkg, null, 2);

  const version = versionOverride || pkg.version || '1.3.0';
  const roleConfigPath = path.join(AGENT_ROOT, 'role-config.json');
  const originalRoleCfg = fs.existsSync(roleConfigPath) ? fs.readFileSync(roleConfigPath, 'utf8') : null;

  fs.writeFileSync(
    roleConfigPath,
    JSON.stringify({ appRole: roleKey, version, productName: def.productName, shortcutName: def.shortcutName }, null, 2),
    'utf8'
  );

  const modifiedPkg = {
    ...pkg,
    version,
    description: def.description,
    build: {
      ...pkg.build,
      appId: def.appId,
      productName: def.productName,
      files: ['src/**/*', 'scripts/**/*', 'assets/**/*', 'role-config.json', 'package.json'],
      asarUnpack: [
        'src/serviceWorker.cjs',
        'src/connectionManager.cjs',
        'src/commandExecutor.cjs',
        'src/updateManager.cjs',
        'src/localWorkspaceManager.cjs',
        'src/interactiveHelper.cjs',
        'role-config.json',
        'scripts/**/*'
      ],
      win: {
        ...pkg.build.win,
        artifactName: `${def.artifactPrefix}-\${version}.\${ext}`
      },
      nsis: {
        ...pkg.build.nsis,
        differentialPackage: true,
        shortcutName: def.shortcutName
      },
      publish: [
        {
          provider: 'github',
          owner: 'm-bkeet',
          repo: 'Nagah',
          releaseType: 'release',
          channel: def.updateChannel
        }
      ]
    }
  };

  if (dryRun) {
    console.log(`[dry-run] Role=${roleKey} Product="${def.productName}" Shortcut="${def.shortcutName}" Artifact=${def.artifactPrefix}-${version}.exe Channel=${def.updateChannel} AppId=${def.appId}`);
    if (originalRoleCfg !== null) fs.writeFileSync(roleConfigPath, originalRoleCfg, 'utf8');
    fs.writeFileSync(pkgPath, originalPkgStr + '\n', 'utf8');
    return;
  }

  try {
    fs.writeFileSync(pkgPath, JSON.stringify(modifiedPkg, null, 2) + '\n', 'utf8');
    console.log(`[NagahBuilder] Packaging ${def.productName} (${def.shortcutName}) v${version} [channel=${def.updateChannel}]...`);
    execSync('npx electron-builder --win nsis --x64 --publish never', {
      cwd: AGENT_ROOT,
      stdio: 'inherit'
    });
    // Guarantee distinct role-specific differential update manifest (lab.yml / tr.yml) so it never collides with Admin latest.yml
    const releaseDir = path.join(AGENT_ROOT, 'release');
    const channelYml = path.join(releaseDir, `${def.updateChannel}.yml`);
    const latestYml = path.join(releaseDir, 'latest.yml');
    if (!fs.existsSync(channelYml) && fs.existsSync(latestYml)) {
      fs.copyFileSync(latestYml, channelYml);
    }
    if (fs.existsSync(latestYml) && fs.existsSync(channelYml)) {
      try { fs.unlinkSync(latestYml); } catch {}
    }
  } finally {
    fs.writeFileSync(pkgPath, originalPkgStr + '\n', 'utf8');
    if (originalRoleCfg !== null) {
      fs.writeFileSync(roleConfigPath, originalRoleCfg, 'utf8');
    }
  }
}

const { role, dryRun, versionOverride } = parseArgs();
const targets = normalizeTargetRole(role);
for (const targetRole of targets) {
  buildRole(targetRole, { dryRun, versionOverride });
}
