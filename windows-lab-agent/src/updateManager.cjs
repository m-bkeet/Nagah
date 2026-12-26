const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const { ensureDataDir, readJsonSafe, writeJsonAtomic, appendDiagnosticLog } = require('./connectionManager.cjs');

function compareSemver(a, b) {
  const pa = String(a || '0.0.0').split('.').map((n) => parseInt(n, 10) || 0);
  const pb = String(b || '0.0.0').split('.').map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < 3; i++) {
    if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) - (pb[i] || 0);
  }
  return 0;
}

function sha256File(filePath) {
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash('sha256');
    const stream = fs.createReadStream(filePath);
    stream.on('data', (chunk) => hash.update(chunk));
    stream.on('end', () => resolve(hash.digest('hex')));
    stream.on('error', reject);
  });
}

class LabUpdateManager {
  constructor({ currentVersion, connectionManager, appRole = 'student' }) {
    this.currentVersion = currentVersion || '1.4.0';
    this.connectionManager = connectionManager;
    this.appRole = appRole;
    this.status = 'up_to_date';
    this.updatePhase = 'idle'; // 'idle' | 'downloading' | 'verifying' | 'installing' | 'installed' | 'rollback' | 'failed'
    this.downloadProgressPct = 0;
    this.targetVersion = null;
    this.statusMessage = '';
    this.rollbackReason = null;
    this.deferredManifest = null;
  }

  getRingTooltipText() {
    if (this.updatePhase === 'downloading') {
      return `جارٍ تنزيل التحديث ${this.downloadProgressPct}%`;
    }
    if (this.updatePhase === 'verifying' || this.updatePhase === 'installing') {
      return 'جارٍ تثبيت التحديث';
    }
    if (this.updatePhase === 'installed') {
      return 'تم التحديث بنجاح';
    }
    if (this.updatePhase === 'rollback') {
      return `تم التراجع التلقائي للإصدار الآمن (${this.currentVersion})`;
    }
    if (this.updatePhase === 'failed') {
      return this.statusMessage || 'تعذر إكمال التحديث';
    }
    return `الإصدار ${this.currentVersion} محدث`;
  }

  getState() {
    return {
      currentVersion: this.currentVersion,
      updateStatus: this.status,
      updatePhase: this.updatePhase,
      downloadProgressPct: this.downloadProgressPct,
      stagedVersion: this.targetVersion,
      rollbackReason: this.rollbackReason,
      updateMessage: this.statusMessage,
      tooltipText: this.getRingTooltipText(),
      bannerVisible: this.updatePhase === 'downloading' || this.updatePhase === 'verifying' || this.updatePhase === 'installing'
    };
  }

  applyExternalProgress(patch = {}) {
    if (!patch || typeof patch !== 'object') return this.getState();
    if (patch.updatePhase) this.updatePhase = patch.updatePhase;
    if (patch.updateStatus) this.status = patch.updateStatus;
    else if (patch.updatePhase) {
      this.status = patch.updatePhase === 'idle' ? 'up_to_date' : patch.updatePhase;
    }
    if (patch.downloadProgressPct !== undefined) {
      this.downloadProgressPct = Math.max(0, Math.min(100, Math.round(Number(patch.downloadProgressPct) || 0)));
    }
    if (patch.stagedVersion !== undefined) this.targetVersion = patch.stagedVersion;
    if (patch.tooltipText) this.statusMessage = patch.tooltipText;
    else if (patch.updateMessage) this.statusMessage = patch.updateMessage;
    return this.getState();
  }

  recordHealthyStartup() {
    const meta = readJsonSafe('update-state.json', {});
    // Detect if a previous update failed startup verification -> trigger automatic rollback tracking
    let rollbackDetected = null;
    if (
      meta.pendingVerificationVersion &&
      meta.pendingVerificationVersion !== this.currentVersion &&
      meta.previousVersion
    ) {
      rollbackDetected = `فشل التحقق من تشغيل الإصدار ${meta.pendingVerificationVersion} — استمر الإصدار المستقر ${this.currentVersion}`;
      this.status = 'rollback';
      this.updatePhase = 'rollback';
      this.rollbackReason = rollbackDetected;
      this.statusMessage = rollbackDetected;
      appendDiagnosticLog('WARN', 'UpdateManager', rollbackDetected, meta);
    }

    writeJsonAtomic('update-state.json', {
      ...meta,
      lastKnownGoodVersion: this.currentVersion,
      lastHealthyStartupAt: new Date().toISOString(),
      pendingVerificationVersion: null,
      lastRollbackReason: rollbackDetected || meta.lastRollbackReason || null
    });
  }

  /**
   * Resumable chunked/HTTP Range download into a `.part` file backed by `download-progress.json`
   * so network drops or shutdowns never lose downloaded bytes.
   */
  async downloadWithResume(url, partPath, expectedTotalBytes = 0, onProgress) {
    let existingBytes = 0;
    if (fs.existsSync(partPath)) {
      existingBytes = fs.statSync(partPath).size;
    }

    const headers = {};
    if (existingBytes > 0) {
      headers['Range'] = `bytes=${existingBytes}-`;
    }

    const resp = await fetch(url, { headers });
    // If server returned 416 Range Not Satisfiable, either file is complete or stale -> restart fresh
    if (resp.status === 416) {
      fs.unlinkSync(partPath);
      existingBytes = 0;
      const retryResp = await fetch(url);
      if (!retryResp.ok) throw new Error(`HTTP ${retryResp.status}`);
      return this.streamResponseToFile(retryResp, partPath, 0, expectedTotalBytes, onProgress);
    }

    if (!resp.ok && resp.status !== 206) {
      throw new Error(`فشل تنزيل التحديث (HTTP ${resp.status})`);
    }

    const append = resp.status === 206 && existingBytes > 0;
    const baseOffset = append ? existingBytes : 0;
    if (!append && fs.existsSync(partPath)) {
      fs.unlinkSync(partPath);
    }
    return this.streamResponseToFile(resp, partPath, baseOffset, expectedTotalBytes, onProgress);
  }

  async streamResponseToFile(resp, partPath, baseOffset, expectedTotalBytes, onProgress) {
    const contentLenHeader = Number(resp.headers.get('content-length') || 0);
    const totalBytes =
      expectedTotalBytes > 0
        ? expectedTotalBytes
        : contentLenHeader > 0
        ? baseOffset + contentLenHeader
        : 0;

    let received = baseOffset;
    const writeStream = fs.createWriteStream(partPath, { flags: baseOffset > 0 ? 'a' : 'w' });

    try {
      if (resp.body && typeof resp.body.getReader === 'function') {
        const reader = resp.body.getReader();
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          if (value) {
            await new Promise((res, rej) =>
              writeStream.write(Buffer.from(value), (err) => (err ? rej(err) : res()))
            );
            received += value.byteLength;
            const pct = totalBytes > 0 ? Math.min(99, Math.round((received / totalBytes) * 100)) : 50;
            if (onProgress) onProgress(pct, received, totalBytes);
          }
        }
      } else {
        const buf = Buffer.from(await resp.arrayBuffer());
        await new Promise((res, rej) => writeStream.write(buf, (err) => (err ? rej(err) : res())));
        received += buf.length;
        if (onProgress) onProgress(100, received, Math.max(totalBytes, received));
      }
    } finally {
      await new Promise((res) => writeStream.end(res));
    }

    writeJsonAtomic('download-progress.json', {
      partPath,
      receivedBytes: received,
      totalBytes: Math.max(totalBytes, received),
      updatedAt: new Date().toISOString()
    });
    return received;
  }

  async checkAndApplyUpdate({ manifest, sessionActive = false, appRole, localOnly = false } = {}) {
    try {
      const role = appRole || this.appRole || 'student';
      let targetManifest = manifest;
      if (!targetManifest) {
        const res = await this.connectionManager.requestJson(`/api/lab-agents/manifest?app=${encodeURIComponent(role)}`, {
          method: 'GET',
          localOnly
        });
        if (!res.ok || !res.data?.manifest) {
          return { ok: false, message: 'تعذر جلب بيان التحديث المركزي' };
        }
        targetManifest = res.data.manifest;
      }

      if (compareSemver(targetManifest.version, this.currentVersion) <= 0) {
        this.status = 'up_to_date';
        this.updatePhase = 'idle';
        this.downloadProgressPct = 100;
        this.statusMessage = `الإصدار الحالي (${this.currentVersion}) محدّث بالكامل`;
        return { ok: true, message: this.statusMessage };
      }

      // Reject unverified / placeholder SHA-256 hashes (security requirement)
      if (!targetManifest.sha256 || !/^[a-f0-9]{64}$/i.test(String(targetManifest.sha256))) {
        this.status = 'failed';
        this.updatePhase = 'failed';
        this.statusMessage = 'تم رفض التحديث: توقيع/بصمة SHA-256 غير صالحة أو غير معتمدة';
        appendDiagnosticLog('WARN', 'UpdateManager', this.statusMessage, { version: targetManifest.version });
        return { ok: false, message: this.statusMessage };
      }

      this.targetVersion = targetManifest.version;

      // Defer restart/install when a student/teacher session is active (downloads silently in background!)
      const updatesDir = path.join(ensureDataDir(), 'updates');
      fs.mkdirSync(updatesDir, { recursive: true });
      const fileName = targetManifest.fileName || `Nagah-${role}-Setup-${targetManifest.version}.exe`;
      const installerPath = path.join(updatesDir, fileName);
      const partPath = `${installerPath}.part`;

      this.status = 'downloading';
      this.updatePhase = 'downloading';
      this.downloadProgressPct = 5;
      this.statusMessage = `جارٍ تنزيل الإصدار ${targetManifest.version}...`;

      await this.downloadWithResume(
        targetManifest.downloadUrl,
        partPath,
        Number(targetManifest.sizeBytes) || 0,
        (pct) => {
          this.downloadProgressPct = pct;
          this.statusMessage = `جارٍ تنزيل التحديث ${pct}%`;
        }
      );

      this.status = 'verifying';
      this.updatePhase = 'verifying';
      this.downloadProgressPct = 100;
      this.statusMessage = 'جارٍ التحقق من البصمة الرقمية SHA-256...';

      const computedHash = await sha256File(partPath);
      if (computedHash.toLowerCase() !== String(targetManifest.sha256).toLowerCase()) {
        fs.unlinkSync(partPath);
        this.status = 'failed';
        this.updatePhase = 'failed';
        this.downloadProgressPct = 0;
        this.statusMessage = 'تم إلغاء التحديث: عدم تطابق SHA-256 (الحزمة تالفة أو غير موثوقة)';
        appendDiagnosticLog('ERROR', 'UpdateManager', this.statusMessage, { expected: targetManifest.sha256, actual: computedHash });
        return { ok: false, message: this.statusMessage };
      }

      fs.renameSync(partPath, installerPath);
      try {
        const progFile = path.join(ensureDataDir(), 'download-progress.json');
        if (fs.existsSync(progFile)) fs.unlinkSync(progFile);
      } catch {}

      if (sessionActive) {
        this.deferredManifest = { ...targetManifest, _verifiedInstallerPath: installerPath };
        this.status = 'deferred_until_session_end';
        this.updatePhase = 'verifying';
        this.statusMessage = `تم تنزيل الإصدار ${targetManifest.version} بالكامل وسيُثبّت فور انتهاء الجلسة دون فقد ملفات المستخدم`;
        appendDiagnosticLog('INFO', 'UpdateManager', this.statusMessage);
        return { ok: true, message: this.statusMessage };
      }

      // Save safe-point rollback metadata before silent install (NEVER touches Nagah/ workspace folder)
      writeJsonAtomic('update-state.json', {
        previousVersion: this.currentVersion,
        previousInstallerBackup: path.join(updatesDir, `rollback-${role}-${this.currentVersion}.exe`),
        pendingVerificationVersion: targetManifest.version,
        verifiedInstallerPath: installerPath,
        verifiedSha256: computedHash,
        preserveWorkspace: true,
        installStartedAt: new Date().toISOString()
      });

      if (process.platform === 'win32') {
        this.status = 'installing';
        this.updatePhase = 'installing';
        this.statusMessage = 'جارٍ تثبيت التحديث';
        const child = spawn(installerPath, ['/S'], {
          detached: true,
          stdio: 'ignore',
          windowsHide: true
        });
        child.unref();
        this.status = 'installed';
        this.updatePhase = 'installed';
        this.statusMessage = `تم التحقق من SHA-256 وبدء التثبيت الصامت للإصدار ${targetManifest.version}`;
        appendDiagnosticLog('INFO', 'UpdateManager', this.statusMessage);
        return { ok: true, message: this.statusMessage };
      }

      this.status = 'installed';
      this.updatePhase = 'installed';
      this.statusMessage = `تم تنزيل والتحقق من SHA-256 للحزمة بنجاح (التثبيت الفعلي لـ .exe يتطلب نظام Windows)`;
      return { ok: true, message: this.statusMessage };
    } catch (err) {
      this.status = 'failed';
      this.updatePhase = 'failed';
      this.statusMessage = `فشل التحديث (تم الحفاظ على الملفات المؤقتة للاستكمال): ${err?.message || err}`;
      appendDiagnosticLog('ERROR', 'UpdateManager', this.statusMessage);
      return { ok: false, message: this.statusMessage };
    }
  }

  async runDeferredUpdateIfSafe(sessionActive) {
    if (!sessionActive && this.deferredManifest) {
      const m = this.deferredManifest;
      this.deferredManifest = null;
      return this.checkAndApplyUpdate({ manifest: m, sessionActive: false });
    }
    return null;
  }
}

module.exports = { LabUpdateManager, compareSemver, sha256File };
