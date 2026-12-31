import fs from 'fs';
import path from 'path';

const distVersionPath = path.resolve(process.cwd(), 'dist', 'version.json');
const publicVersionPath = path.resolve(process.cwd(), 'public', 'version.json');

try {
  const sourcePath = fs.existsSync(distVersionPath) ? distVersionPath : publicVersionPath;
  if (!fs.existsSync(sourcePath)) {
    process.exit(0);
  }
  const raw = fs.readFileSync(sourcePath, 'utf8');
  const data = JSON.parse(raw);
  const nowIso = new Date().toISOString();
  const rawSha =
    process.env.WORKERS_CI_COMMIT_SHA ||
    process.env.GITHUB_SHA ||
    process.env.CF_PAGES_COMMIT_SHA ||
    process.env.VERCEL_GIT_COMMIT_SHA ||
    '';
  const commitSha = String(rawSha).trim().slice(0, 7);

  data.builtAt = nowIso;
  data.releasedAt = nowIso;
  if (commitSha) {
    data.commitSha = commitSha;
  }
  data.cumulativeUpdates = true;

  if (fs.existsSync(path.dirname(distVersionPath))) {
    fs.writeFileSync(distVersionPath, JSON.stringify(data, null, 2) + '\n', 'utf8');
    console.log(`[stamp-version] Stamped dist/version.json -> v${data.version} @ ${nowIso}${commitSha ? ` (${commitSha})` : ''}`);
  }
} catch (err) {
  console.warn('[stamp-version] Non-fatal warning:', err?.message || err);
}
