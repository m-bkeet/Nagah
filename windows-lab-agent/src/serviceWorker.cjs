const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const pkg = require('../package.json');
const {
  ensureDataDir,
  readJsonSafe,
  writeJsonAtomic,
  appendDiagnosticLog,
  LabConnectionManager
} = require('./connectionManager.cjs');
const { SignedCommandExecutor } = require('./commandExecutor.cjs');
const { LabUpdateManager } = require('./updateManager.cjs');
const localWorkspace = require('./localWorkspaceManager.cjs');

const IPC_HOST = '127.0.0.1'; // Strictly loopback only — never exposed to LAN or Internet
const IPC_PORT = Number(process.env.NAGAH_AGENT_IPC_PORT || 47821);

function acquireSingleInstanceLock() {
  const lockFile = path.join(ensureDataDir(), 'service.lock');
  try {
    if (fs.existsSync(lockFile)) {
      const oldPid = parseInt(fs.readFileSync(lockFile, 'utf8').trim(), 10);
      if (oldPid && oldPid !== process.pid) {
        try {
          process.kill(oldPid, 0);
          console.error(`[NagahLabService] Another service instance is already running (PID ${oldPid}).`);
          return false;
        } catch {
          // Stale lock file
        }
      }
    }
    fs.writeFileSync(lockFile, String(process.pid), 'utf8');
    const cleanup = () => {
      try {
        if (fs.existsSync(lockFile) && fs.readFileSync(lockFile, 'utf8').trim() === String(process.pid)) {
          fs.unlinkSync(lockFile);
        }
      } catch {}
    };
    process.on('exit', cleanup);
    process.on('SIGINT', () => { cleanup(); process.exit(0); });
    process.on('SIGTERM', () => { cleanup(); process.exit(0); });
    return true;
  } catch {
    return true;
  }
}

class NagahLabService {
  constructor(options = {}) {
    this.ipcToken = typeof options.ipcToken === 'string' && options.ipcToken.length >= 32
      ? options.ipcToken
      : (process.env.NAGAH_IPC_TOKEN || '');
    this.connectionManager = new LabConnectionManager();
    const roleCfg = readJsonSafe('role-config.json', {});
    const rawRole = String(options.appRole || process.env.NAGAH_APP_ROLE || roleCfg.appRole || 'lab').toLowerCase();
    this.appRole = ['tr', 'nagah_tr', 'teacher', 'trainer', 'accountant'].includes(rawRole) ? 'nagah_tr' : 'nagah_lab';
    this.updateManager = new LabUpdateManager({
      currentVersion: pkg.version,
      connectionManager: this.connectionManager,
      appRole: this.appRole
    });
    this.sessionState = {
      currentStudentCode: null,
      currentStudentName: null,
      currentStudentPhoto: null,
      currentGroupId: null,
      stars: 0,
      rank: null,
      sessionActive: false,
      sessionLocked: false,
      focusLocked: false,
      remoteControlActive: false,
      screenShareActive: false
    };
    this.uiEventsQueue = [];
    this.executor = new SignedCommandExecutor({
      connectionManager: this.connectionManager,
      updateManager: this.updateManager,
      onUiEvent: (evt) => {
        this.uiEventsQueue.push({ ...evt, ts: Date.now() });
        if (this.uiEventsQueue.length > 50) this.uiEventsQueue = this.uiEventsQueue.slice(-50);
        if (evt.type === 'session_locked') this.sessionState.sessionLocked = true;
        if (evt.type === 'session_unlocked') this.sessionState.sessionLocked = false;
        if (evt.type === 'focus_lock') this.sessionState.focusLocked = true;
        if (evt.type === 'focus_unlock') this.sessionState.focusLocked = false;
        if (evt.type === 'request_screen_share') this.sessionState.screenShareActive = true;
        if (evt.type === 'remote_control_start') {
          this.sessionState.remoteControlActive = true;
          this.sessionState.screenShareActive = true;
        }
        if (evt.type === 'remote_control_stop') {
          this.sessionState.remoteControlActive = false;
          this.sessionState.screenShareActive = false;
        }
        if (evt.type === 'end_session') {
          this.sessionState.sessionActive = false;
          this.sessionState.focusLocked = false;
          this.sessionState.remoteControlActive = false;
          this.sessionState.screenShareActive = false;
          this.sessionState.currentStudentCode = null;
          this.sessionState.currentStudentName = null;
          this.sessionState.currentStudentPhoto = null;
          this.sessionState.stars = 0;
          this.sessionState.rank = null;
          this.updateManager.runDeferredUpdateIfSafe(false).catch(() => {});
        }
      }
    });
    this.timer = null;
    this.updateInitTimer = null;
    this.updateIntervalTimer = null;
    this.ipcServer = null;
    this.bootProbed = false;
  }

  getLocalIp() {
    const nets = os.networkInterfaces();
    for (const list of Object.values(nets)) {
      for (const n of list || []) {
        if (n.family === 'IPv4' && !n.internal) return n.address;
      }
    }
    return '127.0.0.1';
  }

  async sendHeartbeatCycle() {
    let cfg = this.connectionManager.getConfig();
    if (!this.bootProbed || !cfg.deviceId || !cfg.deviceToken) {
      this.bootProbed = true;
      await this.connectionManager.probeActiveServer();
      await this.connectionManager.ensureAutoEnrolled(this.appRole, pkg.version);
      cfg = this.connectionManager.getConfig();
      if (!cfg.deviceId || !cfg.deviceToken) {
        return { ok: false, reason: 'unregistered' };
      }
    }

    const totalMem = os.totalmem();
    const freeMem = os.freemem();
    const memoryPercent = Math.round(((totalMem - freeMem) / Math.max(1, totalMem)) * 100);
    const updateState = this.updateManager.getState();

    const payload = {
      deviceId: cfg.deviceId,
      branchId: cfg.branchId,
      appRole: this.appRole,
      ipAddress: this.getLocalIp(),
      osVersion: `${os.type()} ${os.release()} (${os.arch()})`,
      agentVersion: pkg.version,
      connectionMode: cfg.mode,
      activeServerUrl: this.connectionManager.activeEndpoint || this.connectionManager.getHubState().lastWorkingServerUrl || cfg.localServerUrl || cfg.cloudServerUrl,
      memoryPercent,
      currentStudentCode: this.sessionState.currentStudentCode,
      currentStudentName: this.sessionState.currentStudentName,
      currentGroupId: this.sessionState.currentGroupId,
      sessionActive: this.sessionState.sessionActive,
      sessionLocked: this.sessionState.sessionLocked,
      focusLocked: this.sessionState.focusLocked,
      remoteControlActive: this.sessionState.remoteControlActive,
      updateStatus: updateState.updateStatus,
      updatePhase: updateState.updatePhase,
      downloadProgressPct: updateState.downloadProgressPct,
      stagedVersion: updateState.stagedVersion,
      rollbackReason: updateState.rollbackReason,
      updateMessage: updateState.updateMessage
    };

    const res = await this.connectionManager.requestDualJson('/api/lab-agents/agent/heartbeat', {
      method: 'POST',
      body: payload
    });

    if (res.ok && res.data) {
      if (res.data.policy) {
        this.connectionManager.applySignedPolicy(res.data.policy);
      }
      if (res.data.lockPause && typeof res.data.lockPause === 'object') {
        const lp = res.data.lockPause;
        const localPrev = readJsonSafe('lock-pause.json', { active: false, source: 'local_admin' });
        const nextActive = Boolean(lp.active);
        const nextKey = `${nextActive ? 1 : 0}|${lp.mode || 'manual'}|${lp.until || ''}`;
        const prevActive = Boolean(localPrev?.active);
        const prevKey = `${prevActive ? 1 : 0}|${localPrev?.mode || 'manual'}|${localPrev?.until || ''}`;
        // ONLY emit lock_pause_changed when state ACTUALLY transitions (prevents lock/unlock flapping!)
        if (nextKey !== prevKey) {
          if (nextActive) {
            writeJsonAtomic('lock-pause.json', { ...lp, active: true, source: 'server', updatedAt: lp.updatedAt || new Date().toISOString() });
            this.uiEventsQueue.push({ type: 'lock_pause_changed', lockPause: { ...lp, active: true, source: 'server' }, relockNow: false });
          } else if (localPrev?.source !== 'local_admin') {
            writeJsonAtomic('lock-pause.json', { active: false, mode: lp.mode || 'manual', until: null, source: 'server', updatedAt: lp.updatedAt || new Date().toISOString() });
            this.uiEventsQueue.push({ type: 'lock_pause_changed', lockPause: { active: false, mode: lp.mode || 'manual', until: null, source: 'server' }, relockNow: prevActive });
          }
          if (this.uiEventsQueue.length > 50) this.uiEventsQueue = this.uiEventsQueue.slice(-50);
        }
      }
      if (Array.isArray(res.data.pendingCommands) && res.data.pendingCommands.length > 0) {
        for (const cmd of res.data.pendingCommands) {
          const execRes = await this.executor.execute(cmd, this.sessionState);
          const ackBody = {
            deviceId: cmd._serverDeviceId || cfg.deviceId,
            commandId: cmd.commandId,
            nonce: cmd.nonce,
            status: execRes.status,
            exitCode: execRes.exitCode,
            resultMessage: execRes.resultMessage,
            diagnostics: execRes.diagnostics
          };
          const ackSend = await this.connectionManager.requestDualJson('/api/lab-agents/agent/command-ack', {
            method: 'POST',
            body: ackBody,
            idempotencyKey: `ack:${cmd.commandId}`,
            targetUrls: cmd._serverUrl ? [cmd._serverUrl] : null
          });
          if (!ackSend.ok) {
            this.connectionManager.enqueueOfflineEvent(
              '/api/lab-agents/agent/command-ack',
              'POST',
              ackBody,
              `ack:${cmd.commandId}`
            );
          }
        }
      }
      await this.connectionManager.flushOfflineQueue();
    }

    return res;
  }

  startLoopbackIpc() {
    this.ipcServer = http.createServer((req, res) => {
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      const rawUrl = req.url || '/';
      const [pathname, queryStr = ''] = rawUrl.split('?');
      const url = pathname || '/';
      const isPeek = /(?:^|&)peek=1(?:&|$)/.test(queryStr);

      // SECURITY: block browser cross-origin CSRF & DNS-rebinding attacks against 127.0.0.1:47821
      const hostHdr = String(req.headers.host || '').toLowerCase();
      if (hostHdr && hostHdr !== `127.0.0.1:${IPC_PORT}` && hostHdr !== `localhost:${IPC_PORT}`) {
        res.statusCode = 403;
        return res.end(JSON.stringify({ ok: false, error: 'Forbidden Host header' }));
      }
      const originHdr = req.headers.origin ? String(req.headers.origin) : '';
      if (originHdr && !originHdr.startsWith('file://') && originHdr !== 'null') {
        res.statusCode = 403;
        return res.end(JSON.stringify({ ok: false, error: 'Cross-origin loopback access denied' }));
      }
      if (this.ipcToken) {
        const providedTok = String(req.headers['x-nagah-ipc-token'] || '');
        const a = Buffer.from(providedTok, 'utf8');
        const b = Buffer.from(this.ipcToken, 'utf8');
        if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
          res.statusCode = 401;
          return res.end(JSON.stringify({ ok: false, error: 'Unauthorized loopback IPC request' }));
        }
      } else if (req.method === 'POST') {
        // Standalone service fallback: require application/json Content-Type so browser simple no-cors POSTs cannot execute
        const ct = String(req.headers['content-type'] || '').toLowerCase();
        if (!ct.includes('application/json')) {
          res.statusCode = 415;
          return res.end(JSON.stringify({ ok: false, error: 'JSON Content-Type required' }));
        }
      }

      if (req.method === 'GET' && url === '/status') {
        const cfg = this.connectionManager.getConfig();
        const events = isPeek ? [] : [...this.uiEventsQueue];
        if (!isPeek) this.uiEventsQueue = [];
        let buildTimeFormatted = '';
        try {
          const stat = fs.statSync(path.join(__dirname, '..', 'package.json'));
          const d = stat.mtime || new Date();
          const pad = (n) => String(n).padStart(2, '0');
          buildTimeFormatted = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
        } catch {}
        return res.end(
          JSON.stringify({
            ok: true,
            appRole: this.appRole,
            agentVersion: pkg.version,
            buildTimeFormatted,
            registered: Boolean(cfg.deviceId && cfg.deviceToken),
            deviceId: cfg.deviceId,
            machineName: cfg.machineName,
            branchId: cfg.branchId,
            labName: cfg.labName,
            connectionMode: cfg.mode,
            localServerUrl: cfg.localServerUrl || '',
            cloudServerUrl: cfg.cloudServerUrl || 'https://ngah.vercel.app',
            activeChannel: this.connectionManager.activeChannel,
            activeServerUrl: this.connectionManager.activeEndpoint || this.connectionManager.getHubState().lastWorkingServerUrl || cfg.localServerUrl || cfg.cloudServerUrl,
            offlineQueueCount: this.connectionManager.offlineQueue.length,
            sessionState: this.sessionState,
            updateProgress: this.updateManager.getState(),
            workspace: localWorkspace.getWorkspaceDiagnostics(),
            policy: cfg.policy || null,
            lockPause: readJsonSafe('lock-pause.json', { active: false, mode: 'manual', until: null }),
            events
          })
        );
      }

      if (
        req.method === 'POST' &&
        ['/session', '/register', '/workspace/provision', '/workspace/write', '/screen-frame', '/bubble-lab-action', '/student-action', '/unlock-verify', '/check-update', '/retry-connection'].includes(url)
      ) {
        const maxBodyBytes = url === '/screen-frame' ? 5 * 1024 * 1024 : (url === '/workspace/write' ? 15 * 1024 * 1024 : 512 * 1024);
        let raw = '';
        let receivedBytes = 0;
        let abortedForSize = false;
        req.on('data', (chunk) => {
          receivedBytes += chunk.length;
          if (receivedBytes > maxBodyBytes) {
            abortedForSize = true;
            res.statusCode = 413;
            res.end(JSON.stringify({ ok: false, error: 'Payload too large' }));
            req.destroy();
            return;
          }
          raw += chunk;
        });
        req.on('end', async () => {
          if (abortedForSize) return;
          try {
            const body = JSON.parse(raw || '{}');
            if (url === '/retry-connection') {
              const probe = await this.connectionManager.probeActiveServer();
              const hb = await this.sendHeartbeatCycle().catch(() => ({ ok: false }));
              const cfgNow = this.connectionManager.getConfig();
              return res.end(JSON.stringify({
                ok: Boolean(probe.ok || hb?.ok),
                activeChannel: this.connectionManager.activeChannel,
                activeServerUrl: this.connectionManager.activeEndpoint || this.connectionManager.getHubState().lastWorkingServerUrl || cfgNow.localServerUrl || cfgNow.cloudServerUrl,
                registered: Boolean(cfgNow.deviceId && cfgNow.deviceToken),
                deviceId: cfgNow.deviceId
              }));
            }
            if (url === '/unlock-verify') {
              const cfgNow = this.connectionManager.getConfig();
              const unlockPayload = {
                ...body,
                deviceId: body.deviceId || cfgNow.deviceId || 'WIN-LAB'
              };
              const verifyRes = await this.connectionManager.requestDualJson('/api/temp-access/verify-unlock', {
                method: 'POST',
                body: unlockPayload
              });
              return res.end(JSON.stringify(verifyRes.data || { ok: false, error: verifyRes.error || 'فشل التحقق' }));
            }
            if (url === '/check-update') {
              const updateRes = await this.updateManager.checkAndApplyUpdate({
                sessionActive: this.sessionState.sessionActive,
                appRole: this.appRole
              });
              return res.end(JSON.stringify(updateRes));
            }
            if (url === '/session') {
              this.sessionState = {
                ...this.sessionState,
                currentStudentCode: body.studentCode ?? null,
                currentStudentName: body.studentName ?? null,
                currentStudentPhoto: body.studentPhoto ?? this.sessionState.currentStudentPhoto ?? null,
                currentGroupId: body.groupId ?? null,
                stars: typeof body.stars === 'number' ? body.stars : Number(body.stars) || (body.sessionActive ? this.sessionState.stars : 0),
                rank: body.rank !== undefined ? body.rank : (body.sessionActive ? this.sessionState.rank : null),
                sessionActive: Boolean(body.sessionActive)
              };
              if (!this.sessionState.sessionActive) {
                this.sessionState.currentStudentPhoto = null;
                this.sessionState.stars = 0;
                this.sessionState.rank = null;
                this.sessionState.screenShareActive = false;
                this.sessionState.remoteControlActive = false;
                this.uiEventsQueue.push({ type: 'remote_control_stop', ts: Date.now() });
                if (this.uiEventsQueue.length > 50) this.uiEventsQueue = this.uiEventsQueue.slice(-50);
                this.updateManager.runDeferredUpdateIfSafe(false).catch(() => {});
              }
              return res.end(JSON.stringify({ ok: true, sessionState: this.sessionState }));
            }
            if (url === '/register') {
              this.connectionManager.saveRegistration(body);
              await this.sendHeartbeatCycle();
              return res.end(JSON.stringify({ ok: true }));
            }
            if (url === '/workspace/provision') {
              const out = localWorkspace.provisionFolders(body);
              return res.end(JSON.stringify(out));
            }
            if (url === '/workspace/write') {
              const out = localWorkspace.writeWorkspaceFile(body);
              return res.end(JSON.stringify(out));
            }
            if (url === '/screen-frame') {
              const cfg = this.connectionManager.getConfig();
              if (!cfg.deviceId || !cfg.deviceToken || !body.frame) {
                return res.end(JSON.stringify({ ok: false, skipped: true }));
              }
              const roleNorm = String(this.appRole || cfg.appRole || '').trim().toLowerCase();
              if (roleNorm === 'nagah_tr' || roleNorm === 'trainer' || roleNorm === 'teacher' || roleNorm === 'admin') {
                this.sessionState.screenShareActive = false;
                this.sessionState.remoteControlActive = false;
                return res.end(JSON.stringify({ ok: false, skipped: true, stopScreenShare: true, reason: 'trainer_role_blocked' }));
              }
              const isAutoPreview = Boolean(body.isAutoPreview);
              // Block background automatic screenshot loops completely — only stream on explicit active share/request
              if (isAutoPreview || (!this.sessionState.screenShareActive && !this.sessionState.remoteControlActive)) {
                return res.end(JSON.stringify({ ok: false, skipped: true, reason: 'auto_preview_disabled' }));
              }
              const rawCode = String(body.studentCode || this.sessionState.currentStudentCode || '').trim();
              const rawCodeUpper = rawCode.toUpperCase();
              const devIdUpper = String(cfg.deviceId || '').trim().toUpperCase();
              const macUpper = String(cfg.machineName || '').trim().toUpperCase();
              if (!this.sessionState.sessionActive || !rawCode || rawCodeUpper === devIdUpper || (macUpper && rawCodeUpper === macUpper)) {
                this.sessionState.screenShareActive = false;
                this.sessionState.remoteControlActive = false;
                this.uiEventsQueue.push({ type: 'remote_control_stop', ts: Date.now() });
                if (this.uiEventsQueue.length > 50) this.uiEventsQueue = this.uiEventsQueue.slice(-50);
                return res.end(JSON.stringify({ ok: false, skipped: true, stopScreenShare: true, reason: 'no_active_student' }));
              }
              const sCode = rawCode;
              const sName = body.studentName || this.sessionState.currentStudentName || sCode;
              // Fast-path: stream frames straight over live LAN WebSocket when connected (0 HTTP / 0 Cloud overhead!)
              if (this.wsConnected && this.wsClient && this.wsClient.readyState === 1) {
                try {
                  this.wsClient.send(JSON.stringify({
                    event: 'agent:screen_frame',
                    data: { studentCode: sCode, studentName: sName, frame: body.frame, isAutoPreview: false }
                  }));
                  return res.end(JSON.stringify({ ok: true, channel: 'ws_realtime' }));
                } catch {}
              }
              const sendRes = await this.connectionManager.requestDualJson('/api/lab-agents/agent/screen-frame', {
                method: 'POST',
                localOnly: true,
                body: {
                  deviceId: cfg.deviceId,
                  studentCode: sCode,
                  studentName: sName,
                  frame: body.frame,
                  isAutoPreview: false
                }
              });
              if (sendRes?.data?.stopScreenShare) {
                this.sessionState.screenShareActive = false;
                this.sessionState.remoteControlActive = false;
                this.uiEventsQueue.push({ type: 'remote_control_stop', ts: Date.now() });
                if (this.uiEventsQueue.length > 50) this.uiEventsQueue = this.uiEventsQueue.slice(-50);
                return res.end(JSON.stringify({ ok: false, skipped: true, stopScreenShare: true }));
              }
              return res.end(JSON.stringify({
                ok: sendRes.ok,
                channel: this.connectionManager.activeChannel
              }));
            }
            if (url === '/bubble-lab-action') {
              const action = String(body.action || '').trim();
              if (['focus_lock', 'focus_unlock', 'screen_share_start', 'screen_share_stop'].includes(action)) {
                this.uiEventsQueue.push({ type: `bubble_${action}`, ts: Date.now() });
                if (this.uiEventsQueue.length > 50) this.uiEventsQueue = this.uiEventsQueue.slice(-50);
                return res.end(JSON.stringify({ ok: true, action }));
              }
              return res.end(JSON.stringify({ ok: false, error: 'Unsupported action' }));
            }
            if (url === '/student-action') {
              const cfg = this.connectionManager.getConfig();
              const action = String(body.action || '').trim();
              const studentCode = String(this.sessionState.currentStudentCode || cfg.machineName || cfg.deviceId || 'LAB-PC').trim().toUpperCase();
              const studentName = String(this.sessionState.currentStudentName || cfg.machineName || studentCode).trim();
              const branchId = String(cfg.branchId || 'global');
              if (action === 'raise_hand') {
                // Prevent any automatic/non-click raise_hand loop: require explicit userTriggered flag + 2.5s cooldown
                if (body.userTriggered !== true) {
                  return res.end(JSON.stringify({ ok: false, skipped: true, reason: 'requires_user_click' }));
                }
                const nowMs = Date.now();
                if (nowMs - (this._lastRaiseHandTs || 0) < 2500) {
                  return res.end(JSON.stringify({ ok: true, deduped: true, raised: this.sessionState.handRaised }));
                }
                this._lastRaiseHandTs = nowMs;
                const raised = Boolean(body.raised);
                this.sessionState.handRaised = raised;
                await this.connectionManager.requestDualJson('/api/lab/raise-hand', {
                  method: 'POST',
                  localOnly: true,
                  body: { studentCode, studentName, raised, reason: 'رفع اليد من الزر العائم', branchId, userTriggered: true }
                }).catch(() => {});
                this.uiEventsQueue.push({ type: 'notify_student', title: raised ? 'تم رفع يدك للمدرب' : 'تم خفض اليد', message: raised ? 'سيراك المدرب في لوحة المعمل الآن.' : '' });
                return res.end(JSON.stringify({ ok: true, raised }));
              }
              if (action === 'request_help') {
                if (body.userTriggered !== true) {
                  return res.end(JSON.stringify({ ok: false, skipped: true, reason: 'requires_user_click' }));
                }
                const nowMs = Date.now();
                if (nowMs - (this._lastRaiseHandTs || 0) < 2500) {
                  return res.end(JSON.stringify({ ok: true, deduped: true }));
                }
                this._lastRaiseHandTs = nowMs;
                this.sessionState.handRaised = true;
                await this.connectionManager.requestDualJson('/api/lab/raise-hand', {
                  method: 'POST',
                  localOnly: true,
                  body: { studentCode, studentName, raised: true, reason: 'طلب مساعدة من الزر العائم', branchId, userTriggered: true }
                }).catch(() => {});
                this.uiEventsQueue.push({ type: 'notify_student', title: 'تم إرسال طلب المساعدة', message: 'وصل تنبيه للمدرب.' });
                return res.end(JSON.stringify({ ok: true }));
              }
              if (action === 'help_message' && (body.text || body.screenshot)) {
                const text = String(body.text || 'طلب مساعدة (مرفق لقطة شاشة)').slice(0, 300);
                const screenshot = typeof body.screenshot === 'string' && body.screenshot.startsWith('data:image/') ? body.screenshot : undefined;
                await this.connectionManager.requestDualJson('/api/lab/help-message', {
                  method: 'POST',
                  localOnly: true,
                  body: { studentCode, studentName, text, screenshot, branchId, userTriggered: true }
                }).catch(() => {});
                this.uiEventsQueue.push({
                  type: 'notify_student',
                  title: screenshot ? 'تم إرسال طلب المساعدة مع لقطة شاشة' : 'تم إرسال طلب المساعدة',
                  message: text.slice(0, 120)
                });
                return res.end(JSON.stringify({ ok: true }));
              }
              if (action === 'screen_share_toggle') {
                const nextActive = Boolean(body.active);
                this.sessionState.screenShareActive = nextActive;
                if (nextActive) {
                  this.uiEventsQueue.push({ type: 'request_screen_share', bannerText: 'أنت تشارك شاشتك مع المدرب الآن' });
                } else {
                  this.uiEventsQueue.push({ type: 'remote_control_stop' });
                }
                return res.end(JSON.stringify({ ok: true, active: nextActive }));
              }
              if (action === 'laser_toggle') {
                this.uiEventsQueue.push({ type: 'student_laser_toggle', active: Boolean(body.active) });
                return res.end(JSON.stringify({ ok: true }));
              }
              return res.end(JSON.stringify({ ok: false, error: 'Unsupported student action' }));
            }
          } catch (err) {
            res.statusCode = 400;
            return res.end(JSON.stringify({ ok: false, error: String(err?.message || err) }));
          }
        });
        return;
      }

      if (req.method === 'POST' && url === '/stop-agent') {
        this.sessionState.sessionLocked = false;
        this.sessionState.focusLocked = false;
        this.sessionState.remoteControlActive = false;
        res.end(JSON.stringify({ ok: true, preserveUserWorkspaceOnStop: true }));
        setTimeout(() => this.stop(), 150);
        return;
      }

      res.statusCode = 404;
      res.end(JSON.stringify({ ok: false, error: 'Not found' }));
    });

    this.ipcServer.on('error', (err) => {
      if (err && err.code === 'EADDRINUSE') {
        appendDiagnosticLog('WARN', 'ServiceWorker', `IPC port ${IPC_PORT} already in use — reusing running local service without crashing`);
        return;
      }
      appendDiagnosticLog('ERROR', 'ServiceWorker', 'IPC server error', { error: String(err?.message || err) });
    });

    this.ipcServer.listen(IPC_PORT, IPC_HOST, () => {
      appendDiagnosticLog('INFO', 'ServiceWorker', `Loopback IPC listening on http://${IPC_HOST}:${IPC_PORT}`);
    });
  }

  start() {
    this.updateManager.recordHealthyStartup();
    this.startLoopbackIpc();
    const run = async () => {
      try {
        await this.sendHeartbeatCycle();
      } catch (err) {
        appendDiagnosticLog('ERROR', 'ServiceWorker', 'Heartbeat cycle error', { error: String(err?.message || err) });
      } finally {
        const channel = this.connectionManager.activeChannel;
        const cfgNow = this.connectionManager.getConfig();
        const intervalMs =
          channel === 'local'
            ? 3000
            : this.sessionState.sessionActive || this.sessionState.screenShareActive
              ? Math.max(3000, Math.min(4000, (cfgNow.heartbeatIntervalSec || 4) * 1000))
              : Math.max(4000, Math.min(8000, (cfgNow.heartbeatIntervalSec || 4) * 1000));
        this.timer = setTimeout(run, intervalMs);
      }
    };
    run();

    // Zero-cloud-quota policy: when connected on local LAN, never poll cloud/Vercel periodically.
    // Background update checks run strictly against the local LAN server when on LAN, and never hit cloud in background.
    const runAutoUpdateCheck = () => {
      const cfg = this.connectionManager.getConfig();
      if (this.connectionManager.activeChannel !== 'local') return;
      if (cfg.mode === 'local' || this.connectionManager.activeChannel === 'local') {
        this.updateManager.checkAndApplyUpdate({
          sessionActive: this.sessionState.sessionActive,
          appRole: this.appRole,
          localOnly: true
        }).catch(() => {});
      }
    };
    this.updateInitTimer = setTimeout(runAutoUpdateCheck, 15000);
    this.updateIntervalTimer = setInterval(runAutoUpdateCheck, 30 * 60 * 1000);
    this.connectRealtimeAgentWs();
  }

  connectRealtimeAgentWs() {
    if (this.stopped) return;
    const WS = globalThis.WebSocket;
    if (typeof WS !== 'function') return;
    const cfg = this.connectionManager.getConfig();
    const targetHttp = this.connectionManager.activeEndpoint || cfg.localServerUrl || '';
    if (!targetHttp || !cfg.deviceId || !cfg.deviceToken) {
      this.wsRetryTimer = setTimeout(() => this.connectRealtimeAgentWs(), 4000);
      return;
    }
    let wsUrl = '';
    try {
      const parsed = new URL(targetHttp);
      const proto = parsed.protocol === 'https:' ? 'wss:' : 'ws:';
      wsUrl = `${proto}//${parsed.host}/ws/lab?role=agent&branchId=${encodeURIComponent(cfg.branchId || 'global')}`;
    } catch {
      this.wsRetryTimer = setTimeout(() => this.connectRealtimeAgentWs(), 5000);
      return;
    }
    try {
      const sock = new WS(wsUrl);
      this.wsClient = sock;
      sock.onopen = () => {
        sock.send(JSON.stringify({
          event: 'agent:register',
          data: { deviceId: cfg.deviceId, deviceToken: cfg.deviceToken }
        }));
      };
      sock.onmessage = async (ev) => {
        let msg = null;
        try { msg = JSON.parse(String(ev.data || '{}')); } catch { return; }
        if (msg?.event === 'agent:registered') {
          this.wsConnected = Boolean(msg.data?.ok);
          return;
        }
        if (msg?.event === 'lab:stop_screen_share') {
          this.sessionState.screenShareActive = false;
          this.sessionState.remoteControlActive = false;
          this.uiEventsQueue.push({ type: 'remote_control_stop', ts: Date.now() });
          if (this.uiEventsQueue.length > 50) this.uiEventsQueue = this.uiEventsQueue.slice(-50);
          return;
        }
        if ((msg?.event === 'agent:remote_input' || msg?.event === 'agent:command') && msg.data) {
          // SECURITY: strip any client-controlled internal fields (_serverSecret/_serverDeviceId/_serverUrl)
          const cmd = {};
          for (const [k, v] of Object.entries(msg.data || {})) {
            if (!k.startsWith('_')) cmd[k] = v;
          }
          const execRes = await this.executor.execute(cmd, this.sessionState);
          if (msg.event === 'agent:command') {
            try {
              sock.send(JSON.stringify({
                event: 'agent:command_ack',
                data: {
                  commandId: cmd.commandId,
                  type: cmd.type,
                  status: execRes.status,
                  resultMessage: execRes.resultMessage,
                  diagnostics: execRes.diagnostics
                }
              }));
            } catch {}
            // Mirror ACK to HTTP hub so history stays consistent
            this.connectionManager.requestDualJson('/api/lab-agents/agent/command-ack', {
              method: 'POST',
              body: {
                deviceId: cfg.deviceId,
                commandId: cmd.commandId,
                nonce: cmd.nonce,
                status: execRes.status,
                exitCode: execRes.exitCode,
                resultMessage: execRes.resultMessage,
                diagnostics: execRes.diagnostics
              },
              idempotencyKey: `ack:${cmd.commandId}`
            }).catch(() => {});
          }
        }
      };
      sock.onclose = () => {
        this.wsConnected = false;
        this.wsClient = null;
        if (!this.stopped) {
          this.wsRetryTimer = setTimeout(() => this.connectRealtimeAgentWs(), 3000);
        }
      };
      sock.onerror = () => {
        try { sock.close(); } catch {}
      };
    } catch {
      this.wsRetryTimer = setTimeout(() => this.connectRealtimeAgentWs(), 5000);
    }
  }

  stop() {
    this.stopped = true;
    this.wsConnected = false;
    if (this.wsRetryTimer) {
      clearTimeout(this.wsRetryTimer);
      this.wsRetryTimer = null;
    }
    if (this.wsClient) {
      try { this.wsClient.close(); } catch {}
      this.wsClient = null;
    }
    try { require('./interactiveHelper.cjs').stopInputWorker?.(); } catch {}
    // Graceful stop: release locks cleanly and stop timers/IPC; NEVER touch or close student open files/programs
    this.sessionState.sessionLocked = false;
    this.sessionState.focusLocked = false;
    this.sessionState.remoteControlActive = false;
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    if (this.updateInitTimer) {
      clearTimeout(this.updateInitTimer);
      this.updateInitTimer = null;
    }
    if (this.updateIntervalTimer) {
      clearInterval(this.updateIntervalTimer);
      this.updateIntervalTimer = null;
    }
    if (this.ipcServer) {
      try { this.ipcServer.close(); } catch {}
      this.ipcServer = null;
    }
  }
}

if (require.main === module) {
  if (!acquireSingleInstanceLock()) {
    process.exit(0);
  }
  const svc = new NagahLabService();
  svc.start();
}

module.exports = { NagahLabService };
