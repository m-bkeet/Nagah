const fs = require('fs');
const path = require('path');
const os = require('os');

const AGENT_DATA_DIR =
  process.env.NAGAH_LAB_AGENT_DATA_DIR ||
  path.join(process.env.PROGRAMDATA || os.homedir(), 'NagahLabAgent');

function ensureDataDir() {
  fs.mkdirSync(AGENT_DATA_DIR, { recursive: true });
  fs.mkdirSync(path.join(AGENT_DATA_DIR, 'logs'), { recursive: true });
  return AGENT_DATA_DIR;
}

function readJsonSafe(fileName, fallback) {
  try {
    const p = path.join(ensureDataDir(), fileName);
    if (!fs.existsSync(p)) return fallback;
    return JSON.parse(fs.readFileSync(p, 'utf8'));
  } catch {
    return fallback;
  }
}

function writeJsonAtomic(fileName, data) {
  const dir = ensureDataDir();
  const target = path.join(dir, fileName);
  const tmp = `${target}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmp, target);
}

function appendDiagnosticLog(level, component, message, meta) {
  try {
    const logFile = path.join(ensureDataDir(), 'logs', `agent-${new Date().toISOString().slice(0, 10)}.log`);
    const line = JSON.stringify({
      ts: new Date().toISOString(),
      level,
      component,
      message,
      meta: meta || undefined
    });
    fs.appendFileSync(logFile, line + '\n', 'utf8');
  } catch {}
}

class LabConnectionManager {
  constructor() {
    this.config = readJsonSafe('agent-config.json', {
      deviceId: '',
      deviceToken: '',
      branchId: '',
      labName: '',
      machineName: os.hostname(),
      mode: 'dual', // 'local' | 'cloud' | 'dual'
      localServerUrl: 'http://192.168.1.10:3000',
      cloudServerUrl: 'https://ngah.vercel.app',
      localPriority: true,
      autoFailoverToCloud: true,
      heartbeatIntervalSec: 15,
      commandSigningSecret: ''
    });
    this.activeEndpoint = null;
    this.activeChannel = 'offline'; // 'local' | 'cloud' | 'offline'
    this.offlineQueue = readJsonSafe('offline-queue.json', []);
    this.consecutiveFailures = 0;
  }

  getConfig() {
    return { ...this.config };
  }

  saveRegistration({ deviceId, deviceToken, branchId, labName, localServerUrl, cloudServerUrl, mode, commandSigningSecret }) {
    this.config = {
      ...this.config,
      deviceId: deviceId || this.config.deviceId,
      deviceToken: deviceToken || this.config.deviceToken,
      branchId: branchId || this.config.branchId,
      labName: labName || this.config.labName,
      localServerUrl: localServerUrl || this.config.localServerUrl,
      cloudServerUrl: cloudServerUrl || this.config.cloudServerUrl,
      mode: mode || this.config.mode,
      commandSigningSecret: commandSigningSecret || this.config.commandSigningSecret
    };
    writeJsonAtomic('agent-config.json', this.config);
    appendDiagnosticLog('INFO', 'ConnectionManager', 'Saved device registration', {
      deviceId: this.config.deviceId,
      branchId: this.config.branchId,
      mode: this.config.mode
    });
  }

  applySignedPolicy(policy) {
    if (!policy || typeof policy !== 'object') return;
    if (['local', 'cloud', 'dual'].includes(policy.mode)) {
      this.config.mode = policy.mode;
    }
    if (policy.localServerUrl) this.config.localServerUrl = String(policy.localServerUrl).replace(/\/+$/, '');
    if (policy.cloudServerUrl) this.config.cloudServerUrl = String(policy.cloudServerUrl).replace(/\/+$/, '');
    if (typeof policy.localPriority === 'boolean') this.config.localPriority = policy.localPriority;
    if (typeof policy.autoFailoverToCloud === 'boolean') this.config.autoFailoverToCloud = policy.autoFailoverToCloud;
    if (typeof policy.heartbeatIntervalSec === 'number' && policy.heartbeatIntervalSec >= 5) {
      this.config.heartbeatIntervalSec = policy.heartbeatIntervalSec;
    }
    this.config.policy = policy;
    writeJsonAtomic('agent-config.json', this.config);
  }

  getPrimaryMacAddress() {
    try {
      const nets = os.networkInterfaces();
      for (const list of Object.values(nets)) {
        for (const n of list || []) {
          if (n && !n.internal && n.mac && n.mac !== '00:00:00:00:00:00') {
            return n.mac;
          }
        }
      }
    } catch {}
    return '00-00-00-00-00-00';
  }

  async ensureAutoEnrolled(appRole, agentVersion) {
    // If we already have a deviceToken and deviceId, verify via heartbeat or try auto-enroll if unauthorized
    const candidates = this.getCandidateServers();
    const macAddress = this.getPrimaryMacAddress();
    const machineName = this.config.machineName || os.hostname();

    for (const candidate of candidates) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 4000);
      try {
        const res = await fetch(`${candidate.url}/api/lab-agents/agent/auto-enroll`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            deviceId: this.config.deviceId || `DEV-${machineName}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
            deviceToken: this.config.deviceToken || '',
            machineName,
            macAddress,
            appRole: appRole || 'nagah_lab',
            agentVersion: agentVersion || '1.4.0',
            osVersion: `${os.type()} ${os.release()} (${os.arch()})`
          }),
          signal: controller.signal
        });
        clearTimeout(timer);
        const data = await res.json().catch(() => ({}));
        if (res.ok && data?.deviceId && data?.deviceToken) {
          this.saveRegistration({
            deviceId: data.deviceId,
            deviceToken: data.deviceToken,
            branchId: data.branchId || this.config.branchId || 'main',
            labName: data.labName || this.config.labName || 'المعمل الرئيسي',
            commandSigningSecret: data.commandSigningSecret || this.config.commandSigningSecret || ''
          });
          this.activeEndpoint = candidate.url;
          this.activeChannel = candidate.channel;
          this.consecutiveFailures = 0;
          appendDiagnosticLog('INFO', 'ConnectionManager', 'Auto-enrolled device successfully', { deviceId: data.deviceId, channel: candidate.channel });
          return true;
        }
      } catch (err) {
        clearTimeout(timer);
      }
    }
    return false;
  }

  async requestJson(apiPath, { method = 'POST', body, timeoutMs = 2500, idempotencyKey } = {}) {
    const candidates = this.getCandidateServers();
    let lastError = new Error('لا يوجد خادم متصل ضمن سياسة الاتصال الحالية');

    for (const candidate of candidates) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const headers = {
          'Content-Type': 'application/json',
          'X-Lab-Device-Id': this.config.deviceId || ''
        };
        if (this.config.deviceToken) {
          headers['Authorization'] = `Bearer ${this.config.deviceToken}`;
        }
        if (idempotencyKey) {
          headers['X-Idempotency-Key'] = idempotencyKey;
        }
        const res = await fetch(`${candidate.url}${apiPath}`, {
          method,
          headers,
          body: body !== undefined ? JSON.stringify(body) : undefined,
          signal: controller.signal
        });
        clearTimeout(timer);

        const data = await res.json().catch(() => ({}));
        if (res.ok) {
          this.activeEndpoint = candidate.url;
          this.activeChannel = candidate.channel;
          this.consecutiveFailures = 0;
          return { ok: true, status: res.status, channel: candidate.channel, serverUrl: candidate.url, data };
        }
        // Auth failure (401/403) -> try auto-enroll once
        if (res.status === 401 || res.status === 403) {
          const enrolled = await this.ensureAutoEnrolled();
          if (enrolled) {
            // Retry request once with new token
            return this.requestJson(apiPath, { method, body, timeoutMs, idempotencyKey });
          }
          return { ok: false, status: res.status, channel: candidate.channel, serverUrl: candidate.url, data };
        }
        lastError = new Error(data?.error || `HTTP ${res.status}`);
      } catch (err) {
        clearTimeout(timer);
        lastError = err;
      }
    }

    this.activeChannel = 'offline';
    this.consecutiveFailures += 1;
    appendDiagnosticLog('WARN', 'ConnectionManager', 'All configured endpoints unreachable', {
      apiPath,
      error: String(lastError.message || lastError)
    });
    return { ok: false, status: 0, channel: 'offline', serverUrl: null, error: String(lastError.message || lastError) };
  }

  enqueueOfflineEvent(apiPath, method, body, idempotencyKey) {
    const key = idempotencyKey || `${method}:${apiPath}:${Date.now()}`;
    if (this.offlineQueue.some((i) => i.idempotencyKey === key)) return;
    this.offlineQueue.push({
      idempotencyKey: key,
      apiPath,
      method,
      body,
      queuedAt: new Date().toISOString(),
      attempts: 0
    });
    if (this.offlineQueue.length > 300) {
      this.offlineQueue = this.offlineQueue.slice(-300);
    }
    writeJsonAtomic('offline-queue.json', this.offlineQueue);
  }

  async flushOfflineQueue() {
    if (!this.offlineQueue.length) return { flushed: 0, remaining: 0 };
    const remaining = [];
    let flushed = 0;
    for (const item of this.offlineQueue) {
      const res = await this.requestJson(item.apiPath, {
        method: item.method,
        body: item.body,
        idempotencyKey: item.idempotencyKey
      });
      if (res.ok || res.status === 409) {
        flushed += 1;
      } else {
        item.attempts = (item.attempts || 0) + 1;
        if (item.attempts < 15) remaining.push(item);
      }
    }
    this.offlineQueue = remaining;
    writeJsonAtomic('offline-queue.json', this.offlineQueue);
    return { flushed, remaining: remaining.length };
  }
}

module.exports = {
  AGENT_DATA_DIR,
  ensureDataDir,
  readJsonSafe,
  writeJsonAtomic,
  appendDiagnosticLog,
  LabConnectionManager
};
