const crypto = require('crypto');
const os = require('os');
const fs = require('fs');
const path = require('path');
const { execFile } = require('child_process');
const { readJsonSafe, writeJsonAtomic, appendDiagnosticLog } = require('./connectionManager.cjs');
const interactiveHelper = require('./interactiveHelper.cjs');
const localWorkspace = require('./localWorkspaceManager.cjs');

function execWinCommand(exe, args, timeoutMs = 15000) {
  return new Promise((resolve) => {
    execFile(exe, args, { timeout: timeoutMs, windowsHide: true }, (error, stdout, stderr) => {
      if (error) {
        resolve({
          ok: false,
          exitCode: typeof error.code === 'number' ? error.code : 1,
          stdout: String(stdout || '').trim(),
          stderr: String(stderr || error.message || '').trim()
        });
      } else {
        resolve({
          ok: true,
          exitCode: 0,
          stdout: String(stdout || '').trim(),
          stderr: String(stderr || '').trim()
        });
      }
    });
  });
}

class SignedCommandExecutor {
  constructor({ connectionManager, onUiEvent, updateManager }) {
    this.connectionManager = connectionManager;
    this.onUiEvent = onUiEvent || (() => {});
    this.updateManager = updateManager || null;
    this.usedNonces = readJsonSafe('used-nonces.json', {});
  }

  verifyCommandSignature(cmd) {
    const cfg = this.connectionManager.getConfig();
    if (!cmd || !cmd.commandId || !cmd.nonce || !cmd.expiresAt) {
      return { valid: false, reason: 'بنية الأمر غير مكتملة' };
    }
    if (new Date(cmd.expiresAt).getTime() < Date.now()) {
      return { valid: false, reason: 'انتهت صلاحية الأمر (Anti-Replay Expiry)' };
    }
    if (this.usedNonces[cmd.nonce]) {
      return { valid: false, reason: 'تم تنفيذ هذا الـ Nonce مسبقاً (Replay Blocked)' };
    }
    const expectedDevId = cmd._serverDeviceId || cfg.deviceId;
    if (expectedDevId && cmd.deviceId !== expectedDevId) {
      return { valid: false, reason: 'الأمر مخصص لجهاز آخر' };
    }
    // Verify HMAC signature if signing secret is configured locally
    // Fail-CLOSED: a command is only accepted when a signing secret is configured and the HMAC matches.
    const signingSecret = cmd._serverSecret || cfg.commandSigningSecret;
    if (!signingSecret || String(signingSecret).length < 16) {
      return { valid: false, reason: 'لا يوجد مفتاح توقيع مُعدّ على هذا الجهاز — تم رفض الأمر (Fail-Closed)' };
    }
    {
      const canonicalizeValue = (val) => {
        if (Array.isArray(val)) return val.map(canonicalizeValue);
        if (val && typeof val === 'object') {
          const out = {};
          for (const k of Object.keys(val).sort()) {
            if (val[k] !== undefined) out[k] = canonicalizeValue(val[k]);
          }
          return out;
        }
        return val;
      };
      const signPayload = {
        commandId: cmd.commandId,
        deviceId: cmd.deviceId,
        type: cmd.type,
        payload: cmd.payload || {},
        nonce: cmd.nonce,
        issuedAt: cmd.issuedAt,
        expiresAt: cmd.expiresAt,
        issuedById: cmd.issuedById
      };
      const canonical = JSON.stringify(canonicalizeValue(signPayload));
      const expected = crypto
        .createHmac('sha256', signingSecret)
        .update(canonical)
        .digest('hex');
      const a = Buffer.from(String(cmd.signature || ''), 'utf8');
      const b = Buffer.from(expected, 'utf8');
      if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
        return { valid: false, reason: 'توقيع الأمر غير صالح (Invalid HMAC Signature)' };
      }
    }
    return { valid: true };
  }

  markNonceUsed(nonce) {
    this.usedNonces[nonce] = Date.now();
    const cutoff = Date.now() - 24 * 60 * 60 * 1000;
    for (const [k, ts] of Object.entries(this.usedNonces)) {
      if (ts < cutoff) delete this.usedNonces[k];
    }
    writeJsonAtomic('used-nonces.json', this.usedNonces);
  }

  async collectSystemDiagnostics() {
    const totalMem = os.totalmem();
    const freeMem = os.freemem();
    const memUsedPct = Math.round(((totalMem - freeMem) / Math.max(1, totalMem)) * 100);
    const cpus = os.cpus() || [];
    return {
      platform: process.platform,
      osRelease: os.release(),
      hostname: os.hostname(),
      uptimeSec: Math.round(os.uptime()),
      cpuCores: cpus.length,
      memoryUsedPct: memUsedPct,
      freeMemoryMb: Math.round(freeMem / (1024 * 1024)),
      activeChannel: this.connectionManager.activeChannel,
      activeEndpoint: this.connectionManager.activeEndpoint,
      offlineQueueLength: this.connectionManager.offlineQueue.length
    };
  }

  async execute(cmd, sessionState = {}) {
    const verification = this.verifyCommandSignature(cmd);
    if (!verification.valid) {
      appendDiagnosticLog('WARN', 'CommandExecutor', 'Rejected command', {
        commandId: cmd?.commandId,
        reason: verification.reason
      });
      return {
        status: 'rejected',
        exitCode: 403,
        resultMessage: verification.reason
      };
    }

    this.markNonceUsed(cmd.nonce);
    const isWin = process.platform === 'win32';
    appendDiagnosticLog('INFO', 'CommandExecutor', `Executing ${cmd.type}`, {
      commandId: cmd.commandId,
      issuedBy: cmd.issuedByName
    });

    try {
      switch (cmd.type) {
        case 'lock_session': {
          if (cmd.payload?.lockPause && typeof cmd.payload.lockPause === 'object') {
            writeJsonAtomic('lock-pause.json', { ...cmd.payload.lockPause, source: 'server' });
            this.onUiEvent({ type: 'lock_pause_changed', lockPause: { ...cmd.payload.lockPause, source: 'server' } });
          }
          this.onUiEvent({ type: 'session_locked', reason: cmd.payload?.reason || 'تم قفل الجلسة بواسطة المدرب' });
          if (isWin && cmd.payload?.lockOs !== false) {
            const r = await execWinCommand('rundll32.exe', ['user32.dll,LockWorkStation']);
            return {
              status: r.ok ? 'executed' : 'failed',
              exitCode: r.exitCode,
              resultMessage: r.ok ? 'تم قفل شاشة Windows وجلسة الطالب فعلياً' : `فشل LockWorkStation: ${r.stderr}`
            };
          }
          return { status: 'executed', exitCode: 0, resultMessage: 'تم قفل واجهة الطالب بنجاح' };
        }

        case 'unlock_session': {
          if (cmd.payload?.lockPause && typeof cmd.payload.lockPause === 'object') {
            writeJsonAtomic('lock-pause.json', { ...cmd.payload.lockPause, source: 'server' });
            this.onUiEvent({ type: 'lock_pause_changed', lockPause: { ...cmd.payload.lockPause, source: 'server' } });
          }
          this.onUiEvent({ type: 'session_unlocked' });
          return { status: 'executed', exitCode: 0, resultMessage: 'تم فتح جلسة الطالب بنجاح' };
        }

        case 'sign_out_student':
        case 'end_session': {
          this.onUiEvent({ type: 'end_session', reason: cmd.payload?.reason || 'انتهت جلسة المعمل' });
          if (isWin && cmd.payload?.windowsLogoff === true) {
            const r = await execWinCommand('shutdown.exe', ['/l']);
            return {
              status: r.ok ? 'executed' : 'failed',
              exitCode: r.exitCode,
              resultMessage: r.ok ? 'تم إنهاء الجلسة وتسجيل الخروج من حساب Windows' : r.stderr
            };
          }
          return { status: 'executed', exitCode: 0, resultMessage: 'تم إنهاء جلسة الطالب وإعادة شاشة الدخول' };
        }

        case 'start_session': {
          this.onUiEvent({ type: 'start_session', payload: cmd.payload || {} });
          return { status: 'executed', exitCode: 0, resultMessage: 'تم بدء الجلسة التعليمية على الجهاز' };
        }

        case 'restart_pc': {
          if (!isWin) {
            return { status: 'failed', exitCode: 126, resultMessage: 'الأمر يتطلب نظام Windows فعلي للتنفيذ' };
          }
          const delaySec = Math.max(5, Math.min(120, Number(cmd.payload?.delaySec) || 15));
          const r = await execWinCommand('shutdown.exe', [
            '/r',
            '/t',
            String(delaySec),
            '/c',
            'إعادة تشغيل مصرح بها من إدارة معمل النجاح'
          ]);
          return {
            status: r.ok ? 'executed' : 'failed',
            exitCode: r.exitCode,
            resultMessage: r.ok ? `تمت جدولة إعادة تشغيل Windows خلال ${delaySec} ثانية` : r.stderr
          };
        }

        case 'shutdown_pc': {
          if (!isWin) {
            return { status: 'failed', exitCode: 126, resultMessage: 'الأمر يتطلب نظام Windows فعلي للتنفيذ' };
          }
          const delaySec = Math.max(5, Math.min(120, Number(cmd.payload?.delaySec) || 15));
          const r = await execWinCommand('shutdown.exe', [
            '/s',
            '/t',
            String(delaySec),
            '/c',
            'إيقاف تشغيل مصرح به من إدارة معمل النجاح'
          ]);
          return {
            status: r.ok ? 'executed' : 'failed',
            exitCode: r.exitCode,
            resultMessage: r.ok ? `تمت جدولة إيقاف تشغيل Windows خلال ${delaySec} ثانية` : r.stderr
          };
        }

        case 'notify_student': {
          const message = String(cmd.payload?.message || 'تنبيه من إدارة المعمل').slice(0, 300);
          this.onUiEvent({ type: 'notify_student', message, title: cmd.payload?.title || 'تنبيه من المدرب' });
          return { status: 'executed', exitCode: 0, resultMessage: 'تم عرض الإشعار على شاشة الطالب' };
        }

        case 'set_allowed_apps': {
          const apps = Array.isArray(cmd.payload?.allowedApps) ? cmd.payload.allowedApps : [];
          writeJsonAtomic('allowed-apps.json', { allowedApps: apps, updatedAt: new Date().toISOString() });
          this.onUiEvent({ type: 'allowed_apps_updated', allowedApps: apps });
          return { status: 'executed', exitCode: 0, resultMessage: `تم تحديث قائمة التطبيقات المسموح بها (${apps.length} تطبيق)` };
        }

        case 'update_policy': {
          if (cmd.payload?.policy) {
            this.connectionManager.applySignedPolicy(cmd.payload.policy);
            this.onUiEvent({ type: 'policy_updated', policy: cmd.payload.policy });
          }
          return { status: 'executed', exitCode: 0, resultMessage: 'تم تطبيق سياسة الاتصال والمعمل بنجاح' };
        }

        case 'trigger_update': {
          if (!this.updateManager) {
            return { status: 'failed', exitCode: 1, resultMessage: 'مدير التحديث غير مهيأ' };
          }
          const res = await this.updateManager.checkAndApplyUpdate({
            manifest: cmd.payload?.manifest,
            sessionActive: Boolean(sessionState.sessionActive)
          });
          return {
            status: res.ok ? 'executed' : 'failed',
            exitCode: res.ok ? 0 : 1,
            resultMessage: res.message
          };
        }

        case 'request_screen_share': {
          this.onUiEvent({
            type: 'request_screen_share',
            requestedBy: cmd.issuedByName,
            requireExplicitConsent: true
          });
          return { status: 'executed', exitCode: 0, resultMessage: 'تم إرسال طلب مشاركة الشاشة بموافقة الطالب الصريحة' };
        }

        case 'collect_diagnostics': {
          const diagnostics = await this.collectSystemDiagnostics();
          diagnostics.workspace = localWorkspace.getWorkspaceDiagnostics();
          return { status: 'executed', exitCode: 0, resultMessage: 'تم جمع بيانات التشخيص بنجاح', diagnostics };
        }

        case 'focus_lock': {
          this.onUiEvent({
            type: 'focus_lock',
            reason: cmd.payload?.reason || 'انتظر وتابع الشرح',
            trainerName: cmd.issuedByName,
            scope: cmd.payload?.scope || 'all'
          });
          return { status: 'executed', exitCode: 0, resultMessage: 'تم تفعيل وضع التركيز الموحد (انتظر وتابع الشرح) دون فقد التطبيقات المفتوحة' };
        }

        case 'focus_unlock': {
          this.onUiEvent({ type: 'focus_unlock', trainerName: cmd.issuedByName });
          return { status: 'executed', exitCode: 0, resultMessage: 'تم إنهاء وضع التركيز وإعادة الحرية لشاشة الطالب' };
        }

        case 'remote_control_start': {
          this.onUiEvent({
            type: 'remote_control_start',
            trainerName: cmd.issuedByName,
            bannerText: 'تحت عرض وتحكم المدرب — اضغط Esc لإشعار المدرب'
          });
          return { status: 'executed', exitCode: 0, resultMessage: `تم تفعيل وضع التحكم عن بُعد بشفافية بواسطة ${cmd.issuedByName}` };
        }

        case 'remote_control_stop': {
          this.onUiEvent({ type: 'remote_control_stop' });
          return { status: 'executed', exitCode: 0, resultMessage: 'تم إيقاف جلسة التحكم عن بُعد' };
        }

        case 'remote_mouse_move': {
          const r = await interactiveHelper.moveMouseNormalized(cmd.payload?.xNorm, cmd.payload?.yNorm);
          return {
            status: r.ok ? 'executed' : 'failed',
            exitCode: r.exitCode,
            resultMessage: r.ok ? `تم تحريك المؤشر إلى (${r.stdout})` : r.stderr
          };
        }

        case 'remote_mouse_click': {
          const r = await interactiveHelper.clickMouseNormalized(
            cmd.payload?.xNorm,
            cmd.payload?.yNorm,
            cmd.payload?.button || 'left',
            Boolean(cmd.payload?.doubleClick)
          );
          return {
            status: r.ok ? 'executed' : 'failed',
            exitCode: r.exitCode,
            resultMessage: r.ok ? `تم النقر بنجاح (${r.stdout})` : r.stderr
          };
        }

        case 'remote_mouse_wheel': {
          const r = await interactiveHelper.scrollMouseNormalized(
            cmd.payload?.xNorm,
            cmd.payload?.yNorm,
            cmd.payload?.deltaY
          );
          return {
            status: r.ok ? 'executed' : 'failed',
            exitCode: r.exitCode,
            resultMessage: r.ok ? `تم تمرير العجلة (${r.stdout})` : r.stderr
          };
        }

        case 'remote_key_press': {
          const r = await interactiveHelper.sendInteractiveKeys(cmd.payload?.keys || cmd.payload?.text || '');
          return {
            status: r.ok ? 'executed' : 'failed',
            exitCode: r.exitCode,
            resultMessage: r.ok ? 'تم إرسال المدخلات للجلسة التفاعلية' : r.stderr
          };
        }

        case 'sleep_pc': {
          const r = await interactiveHelper.executePowerAction('sleep');
          return {
            status: r.ok ? 'executed' : 'failed',
            exitCode: r.exitCode,
            resultMessage: r.ok ? 'تم وضع الجهاز في وضع السكون' : r.stderr
          };
        }

        case 'install_package': {
          const r = await interactiveHelper.installApprovedPackage({
            mode: cmd.payload?.mode === 'url' ? 'url' : 'winget',
            target: cmd.payload?.target || ''
          });
          return {
            status: r.ok ? 'executed' : 'failed',
            exitCode: r.exitCode,
            resultMessage: r.ok ? `تم تثبيت الحزمة (${cmd.payload?.target}) بنجاح` : r.stderr
          };
        }

        case 'launch_approved_app': {
          const cfg = this.connectionManager.getConfig();
          const allowed = cfg.policy?.allowedApps || [];
          const r = await interactiveHelper.launchApprovedApplication(
            cmd.payload?.executable || '',
            cmd.payload?.argPath || '',
            allowed
          );
          return {
            status: r.ok ? 'executed' : 'failed',
            exitCode: r.exitCode,
            resultMessage: r.ok ? `تم تشغيل التطبيق المعتمد (${cmd.payload?.executable})` : r.stderr
          };
        }

        case 'distribute_file': {
          const fileName = String(cmd.payload?.fileName || 'shared-file.txt');
          const relativePath = cmd.payload?.relativePath || `Shared/Approved Materials/${fileName}`;
          const base64Data = String(cmd.payload?.base64Content || '');
          const bytes = base64Data ? Buffer.from(base64Data, 'base64') : Buffer.from(String(cmd.payload?.textContent || ''), 'utf8');
          const written = localWorkspace.writeWorkspaceFile({ relativePath, bytes, overwrite: true });
          this.onUiEvent({ type: 'notify_student', title: 'تم استلام ملف من المدرب', message: `${fileName} -> ${written.absolutePath}` });
          return {
            status: 'executed',
            exitCode: 0,
            resultMessage: `تم توزيع وحفظ الملف محلياً في ${written.absolutePath}`,
            diagnostics: { absolutePath: written.absolutePath, sha256: written.sha256 }
          };
        }

        case 'collect_file': {
          const targetRel = String(cmd.payload?.relativePath || '');
          const root = localWorkspace.detectWorkspaceRoot();
          const full = localWorkspace.safeResolveUnderRoot(root, targetRel);
          if (!fs.existsSync(full) || !fs.statSync(full).isFile()) {
            return { status: 'failed', exitCode: 404, resultMessage: `الملف غير موجود في مساحة الطالب: ${targetRel}` };
          }
          const stat = fs.statSync(full);
          const buf = fs.readFileSync(full);
          const maxCollectBytes = 5 * 1024 * 1024;
          if (buf.length > maxCollectBytes) {
            return { status: 'failed', exitCode: 413, resultMessage: 'حجم الملف يتجاوز حد التجميع السريع (5MB)' };
          }
          return {
            status: 'executed',
            exitCode: 0,
            resultMessage: `تم تجميع الملف (${path.basename(full)}) بنجاح`,
            diagnostics: {
              fileName: path.basename(full),
              sizeBytes: stat.size,
              base64Content: buf.toString('base64')
            }
          };
        }

        case 'broadcast_screen_start':
        case 'broadcast_screen_stop': {
          this.onUiEvent({ type: cmd.type, url: cmd.payload?.url, trainerName: cmd.issuedByName });
          return {
            status: 'executed',
            exitCode: 0,
            resultMessage: cmd.type === 'broadcast_screen_start' ? 'بدأ استقبال بث شاشة المدرب' : 'توقف بث شاشة المدرب'
          };
        }

        default:
          return { status: 'rejected', exitCode: 400, resultMessage: `أمر غير معروف: ${cmd.type}` };
      }
    } catch (err) {
      appendDiagnosticLog('ERROR', 'CommandExecutor', `Command failed: ${cmd.type}`, {
        error: String(err?.message || err)
      });
      return { status: 'failed', exitCode: 1, resultMessage: String(err?.message || err) };
    }
  }
}

module.exports = { SignedCommandExecutor };
