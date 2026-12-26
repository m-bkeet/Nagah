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

function isDeadEphemeralUrl(url) {
  const s = String(url || '').toLowerCase();
  return s.includes('ais-pre-') || s.includes('ais-dev-');
}

function isLocalLanUrl(url) {
  try {
    const parsed = new URL(url);
    const h = parsed.hostname.toLowerCase();
    if (h === 'localhost' || h === '127.0.0.1' || h === '::1') return true;
    if (/^192\.168\.\d{1,3}\.\d{1,3}$/.test(h)) return true;
    if (/^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(h)) return true;
    if (/^172\.(1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3}$/.test(h)) return true;
  } catch {}
  return false;
}

class LabConnectionManager {
  constructor() {
    const savedConfig = readJsonSafe('agent-config.json', {});
    this.hubState = readJsonSafe('hub-state.json', {
      lastWorkingServerUrl: '',
      lastWorkingChannel: 'offline',
      updatedAt: null
    });
    const cleanCloud = isDeadEphemeralUrl(savedConfig.cloudServerUrl)
      ? 'https://ngah.vercel.app'
      : (savedConfig.cloudServerUrl || 'https://ngah.vercel.app');

    this.config = {
      deviceId: '',
      deviceToken: '',
      branchId: '',
      labName: '',
      machineName: os.hostname(),
      mode: 'dual', // 'local' | 'cloud' | 'dual'
      localServerUrl: 'http://192.168.1.10:3000',
      cloudServerUrl: cleanCloud,
      localPriority: true,
      autoFailoverToCloud: true,
      heartbeatIntervalSec: 15,
      commandSigningSecret: '',
      ...savedConfig,
      cloudServerUrl: cleanCloud
    };
    this.activeEndpoint =
      this.hubState.lastWorkingServerUrl && !isDeadEphemeralUrl(this.hubState.lastWorkingServerUrl)
        ? this.hubState.lastWorkingServerUrl
        : null;
    this.activeChannel = this.activeEndpoint
      ? (isLocalLanUrl(this.activeEndpoint) ? 'local' : 'cloud')
      : 'offline'; // 'local' | 'cloud' | 'offline'
    this.offlineQueue = readJsonSafe('offline-queue.json', []);
    this.consecutiveFailures = 0;
  }

  getConfig() {
    return { ...this.config };
  }

  getHubState() {
    return { ...this.hubState };
  }

  persistWorkingServer(url, channel) {
    const normalized = String(url || '').trim().replace(/\/+$/, '');
    if (!normalized || isDeadEphemeralUrl(normalized)) return;
    const resolvedChannel = channel || (isLocalLanUrl(normalized) ? 'local' : 'cloud');
    this.activeEndpoint = normalized;
    this.activeChannel = resolvedChannel;
    this.consecutiveFailures = 0;

    if (
      this.hubState.lastWorkingServerUrl !== normalized ||
      this.hubState.lastWorkingChannel !== resolvedChannel
    ) {
      this.hubState = {
        lastWorkingServerUrl: normalized,
        lastWorkingChannel: resolvedChannel,
        updatedAt: new Date().toISOString()
      };
      try {
        writeJsonAtomic('hub-state.json', this.hubState);
      } catch {}
    }

    if (resolvedChannel === 'local' && this.config.localServerUrl !== normalized && !normalized.includes('127.0.0.1') && !normalized.includes('localhost')) {
      this.config.localServerUrl = normalized;
      try {
        writeJsonAtomic('agent-config.json', this.config);
      } catch {}
    }
  }

  saveRegistration({ deviceId, deviceToken, branchId, labName, localServerUrl, cloudServerUrl, mode, commandSigningSecret }) {
    const safeCloud = cloudServerUrl && !isDeadEphemeralUrl(cloudServerUrl)
      ? String(cloudServerUrl).trim().replace(/\/+$/, '')
      : this.config.cloudServerUrl;
    this.config = {
      ...this.config,
      deviceId: deviceId || this.config.deviceId,
      deviceToken: deviceToken || this.config.deviceToken,
      branchId: branchId || this.config.branchId,
      labName: labName || this.config.labName,
      localServerUrl: localServerUrl ? String(localServerUrl).trim().replace(/\/+$/, '') : this.config.localServerUrl,
      cloudServerUrl: safeCloud,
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
    if (policy.cloudServerUrl && !isDeadEphemeralUrl(policy.cloudServerUrl)) {
      this.config.cloudServerUrl = String(policy.cloudServerUrl).replace(/\/+$/, '');
    }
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

  getActiveLanIpv4s() {
    const ips = [];
    try {
      const nets = os.networkInterfaces();
      for (const list of Object.values(nets)) {
        for (const n of list || []) {
          if (n && n.family === 'IPv4' && !n.internal && n.address) {
            ips.push(n.address);
          }
        }
      }
    } catch {}
    return ips;
  }

  getLanDiscoveryCandidates() {
    const urls = [];
    const seen = new Set();
    const push = (u) => {
      if (!u || seen.has(u)) return;
      seen.add(u);
      urls.push(u);
    };
    const ips = this.getActiveLanIpv4s();
    for (const ip of ips) {
      push(`http://${ip}:3000`);
      const parts = ip.split('.');
      if (parts.length === 4 && (parts[0] === '192' && parts[1] === '168' || parts[0] === '10')) {
        const prefix = `${parts[0]}.${parts[1]}.${parts[2]}`;
        for (const host of [1, 2, 10, 11, 20, 50, 100, 101, 200]) {
          push(`http://${prefix}.${host}:3000`);
        }
      }
    }
    return urls;
  }

  getCandidateServers({ localOnly = false } = {}) {
    const clean = (u) => String(u || '').trim().replace(/\/+$/, '');
    const mode = ['local', 'cloud', 'dual'].includes(this.config.mode) ? this.config.mode : 'dual';
    const localUrl = clean(this.config.localServerUrl);
    const savedWorking = clean(this.hubState.lastWorkingServerUrl);
    const rawCloudUrl = clean(this.config.cloudServerUrl || 'https://ngah.vercel.app');
    const cloudUrl = isDeadEphemeralUrl(rawCloudUrl) ? '' : rawCloudUrl;
    const seen = new Set();
    const list = [];
    const add = (url, channel) => {
      const normalized = clean(url);
      if (!normalized || isDeadEphemeralUrl(normalized) || seen.has(normalized)) return;
      seen.add(normalized);
      list.push({ url: normalized, channel });
    };

    const addLocal = () => {
      if (this.activeEndpoint && isLocalLanUrl(this.activeEndpoint)) {
        add(this.activeEndpoint, 'local');
      }
      if (savedWorking && isLocalLanUrl(savedWorking)) {
        add(savedWorking, 'local');
      }
      if (localUrl) add(localUrl, 'local');
      add('http://localhost:3000', 'local');
      add('http://127.0.0.1:3000', 'local');
      for (const ip of this.getActiveLanIpv4s()) {
        add(`http://${ip}:3000`, 'local');
      }
    };
    const addCloud = () => {
      if (localOnly) return;
      if (cloudUrl) add(cloudUrl, 'cloud');
    };

    if (localOnly || mode === 'local') {
      addLocal();
    } else if (mode === 'cloud') {
      // Even in cloud mode, allow instant silent fallback to local LAN if cloud is unreachable/404
      addCloud();
      addLocal();
    } else {
      if (this.config.localPriority !== false) {
        addLocal();
        if (this.config.autoFailoverToCloud !== false) addCloud();
      } else {
        addCloud();
        addLocal();
      }
    }
    return list;
  }

  getTimeoutForCandidate(candidate, explicitTimeoutMs) {
    if (typeof explicitTimeoutMs === 'number' && explicitTimeoutMs > 0) return explicitTimeoutMs;
    // Fast 2s cap for cloud probes so dead/404 cloud URLs never block LAN startup
    return candidate?.channel === 'cloud' ? 2000 : 1500;
  }

  async checkCandidateHealth(url, timeoutMs = 1500) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(`${url}/api/health`, {
        method: 'GET',
        signal: controller.signal
      });
      clearTimeout(timer);
      return Boolean(res.ok && res.status !== 404);
    } catch {
      clearTimeout(timer);
      return false;
    }
  }

  async discoverLanServerFast() {
    const lanUrls = this.getLanDiscoveryCandidates();
    if (!lanUrls.length) return null;
    const checks = lanUrls.map(async (url) => {
      const ok = await this.checkCandidateHealth(url, 1200);
      if (ok) return url;
      throw new Error('unreachable');
    });
    try {
      return await Promise.any(checks);
    } catch {
      return null;
    }
  }

  async probeActiveServer({ localOnly = false } = {}) {
    const candidates = this.getCandidateServers({ localOnly });
    const localCandidates = candidates.filter((c) => c.channel === 'local');
    const cloudCandidates = localOnly ? [] : candidates.filter((c) => c.channel === 'cloud');

    // First try configured/direct candidates in priority order
    for (const candidate of candidates) {
      const ok = await this.checkCandidateHealth(candidate.url, this.getTimeoutForCandidate(candidate));
      if (ok) {
        this.persistWorkingServer(candidate.url, candidate.channel);
        return { ok: true, serverUrl: candidate.url, channel: candidate.channel };
      }
      // If a cloud candidate failed in cloud-first mode, immediately run fast parallel LAN discovery before giving up
      if (candidate.channel === 'cloud' && localCandidates.length === 0) {
        const discovered = await this.discoverLanServerFast();
        if (discovered) {
          this.persistWorkingServer(discovered, 'local');
          return { ok: true, serverUrl: discovered, channel: 'local' };
        }
      }
    }

    // Fast parallel LAN subnet auto-discovery (Zero-Touch) if direct candidates did not respond
    const discovered = await this.discoverLanServerFast();
    if (discovered) {
      this.persistWorkingServer(discovered, 'local');
      appendDiagnosticLog('INFO', 'ConnectionManager', 'Auto-discovered LAN server', { serverUrl: discovered });
      return { ok: true, serverUrl: discovered, channel: 'local' };
    }

    // Final fallback to cloud only if allowed and not yet checked
    for (const candidate of cloudCandidates) {
      const ok = await this.checkCandidateHealth(candidate.url, 2000);
      if (ok) {
        this.persistWorkingServer(candidate.url, 'cloud');
        return { ok: true, serverUrl: candidate.url, channel: 'cloud' };
      }
    }

    this.activeChannel = 'offline';
    return { ok: false, serverUrl: null, channel: 'offline' };
  }

  async ensureAutoEnrolled(appRole, agentVersion) {
    const candidates = this.getCandidateServers();
    const macAddress = this.getPrimaryMacAddress();
    const machineName = this.config.machineName || os.hostname();
    const safeHost = String(machineName || 'PC').replace(/[^A-Za-z0-9]/g, '').slice(0, 12).toUpperCase() || 'PC';

    for (const candidate of candidates) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), this.getTimeoutForCandidate(candidate));
      try {
        const res = await fetch(`${candidate.url}/api/lab-agents/agent/auto-enroll`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            deviceId: this.config.deviceId || `DEV-${safeHost}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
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
        const dev = data?.device || data;
        const enrolledDeviceId = dev?.deviceId || data?.deviceId;
        const enrolledToken = data?.deviceToken || dev?.deviceToken;
        if (res.ok && enrolledDeviceId && enrolledToken) {
          this.saveRegistration({
            deviceId: enrolledDeviceId,
            deviceToken: enrolledToken,
            branchId: dev?.branchId || data?.branchId || this.config.branchId || 'main',
            labName: dev?.labName || data?.labName || this.config.labName || 'المعمل الرئيسي',
            commandSigningSecret: data?.commandSigningSecret || this.config.commandSigningSecret || ''
          });
          if (data?.policy) {
            this.applySignedPolicy(data.policy);
          }
          this.persistWorkingServer(candidate.url, candidate.channel);
          appendDiagnosticLog('INFO', 'ConnectionManager', 'Auto-enrolled device successfully', {
            deviceId: enrolledDeviceId,
            channel: candidate.channel,
            alreadyExisted: Boolean(data?.alreadyExisted)
          });
          return true;
        }
      } catch {
        clearTimeout(timer);
      }
    }
    return false;
  }

  async requestJson(apiPath, { method = 'POST', body, timeoutMs, idempotencyKey, localOnly = false, _retried = false } = {}) {
    // Zero-quota safeguard: if already connected locally and caller requested localOnly (or mode is local), never touch cloud
    const effectiveLocalOnly = Boolean(localOnly || this.config.mode === 'local');
    const candidates = this.getCandidateServers({ localOnly: effectiveLocalOnly });
    let lastError = new Error('لا يوجد خادم متصل ضمن سياسة الاتصال الحالية');

    for (const candidate of candidates) {
      const controller = new AbortController();
      const effectiveTimeout = this.getTimeoutForCandidate(candidate, timeoutMs);
      const timer = setTimeout(() => controller.abort(), effectiveTimeout);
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
          this.persistWorkingServer(candidate.url, candidate.channel);
          return { ok: true, status: res.status, channel: candidate.channel, serverUrl: candidate.url, data };
        }
        // Only auto-enroll on 401/403 for lab agent endpoints (never on unlock password rejection!)
        if (
          (res.status === 401 || res.status === 403) &&
          !_retried &&
          apiPath.startsWith('/api/lab-agents/agent/') &&
          !apiPath.includes('auto-enroll')
        ) {
          const enrolled = await this.ensureAutoEnrolled();
          if (enrolled) {
            return this.requestJson(apiPath, { method, body, timeoutMs, idempotencyKey, localOnly: effectiveLocalOnly, _retried: true });
          }
          return { ok: false, status: res.status, channel: candidate.channel, serverUrl: candidate.url, data };
        }
        // For non-agent 4xx responses (like wrong unlock code/password), return immediately without failover spam
        if (res.status >= 400 && res.status < 500 && res.status !== 404) {
          this.persistWorkingServer(candidate.url, candidate.channel);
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
