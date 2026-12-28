const fs = require('fs');
const path = require('path');
const os = require('os');
const dgram = require('dgram');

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

const DEFAULT_VERCEL_CLOUD_URL = 'https://ngah.vercel.app';
const SHARED_CLOUD_RUN_URL = 'https://ais-pre-7wkppak7c63am6ebvulppu-481160813332.europe-west2.run.app';

function isDeadEphemeralUrl(url) {
  const s = String(url || '').toLowerCase();
  // Block only auth-gated ais-dev- preview containers; keep ais-pre- (persistent WebSocket Cloud Run hub) allowed!
  return s.includes('ais-dev-');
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
      heartbeatIntervalSec: 4,
      commandSigningSecret: '',
      tokensByServer: {},
      ...savedConfig,
      cloudServerUrl: cleanCloud,
      tokensByServer: (savedConfig && typeof savedConfig.tokensByServer === 'object' && savedConfig.tokensByServer)
        ? savedConfig.tokensByServer
        : {}
    };
    this.activeEndpoint =
      this.hubState.lastWorkingServerUrl && !isDeadEphemeralUrl(this.hubState.lastWorkingServerUrl)
        ? this.hubState.lastWorkingServerUrl
        : null;
    this.activeChannel = this.activeEndpoint
      ? (isLocalLanUrl(this.activeEndpoint) ? 'local' : 'cloud')
      : 'offline'; // 'local' | 'cloud' | 'dual' | 'offline'
    this.offlineQueue = readJsonSafe('offline-queue.json', []);
    this.consecutiveFailures = 0;
  }

  normalizeServerUrl(url) {
    return String(url || '').trim().replace(/\/+$/, '');
  }

  getCredentialsForUrl(url) {
    const key = this.normalizeServerUrl(url);
    const map = this.config.tokensByServer && typeof this.config.tokensByServer === 'object'
      ? this.config.tokensByServer
      : {};
    const entry = key && map[key] ? map[key] : null;
    if (entry && entry.deviceId && entry.deviceToken) {
      return {
        deviceId: entry.deviceId,
        deviceToken: entry.deviceToken,
        commandSigningSecret: entry.commandSigningSecret || this.config.commandSigningSecret || ''
      };
    }
    return {
      deviceId: this.config.deviceId || '',
      deviceToken: this.config.deviceToken || '',
      commandSigningSecret: this.config.commandSigningSecret || ''
    };
  }

  saveCredentialsForUrl(url, creds) {
    const key = this.normalizeServerUrl(url);
    if (!key || !creds?.deviceId || !creds?.deviceToken) return;
    const nextMap = {
      ...(this.config.tokensByServer && typeof this.config.tokensByServer === 'object' ? this.config.tokensByServer : {})
    };
    nextMap[key] = {
      deviceId: creds.deviceId,
      deviceToken: creds.deviceToken,
      commandSigningSecret: creds.commandSigningSecret || nextMap[key]?.commandSigningSecret || this.config.commandSigningSecret || '',
      updatedAt: new Date().toISOString()
    };
    this.config.tokensByServer = nextMap;
    this.config.deviceId = creds.deviceId;
    this.config.deviceToken = creds.deviceToken;
    if (creds.commandSigningSecret) {
      this.config.commandSigningSecret = creds.commandSigningSecret;
    }
    try {
      writeJsonAtomic('agent-config.json', this.config);
    } catch {}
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
    const nextLocal = localServerUrl ? String(localServerUrl).trim().replace(/\/+$/, '') : this.config.localServerUrl;
    const nextTokens = {
      ...(this.config.tokensByServer && typeof this.config.tokensByServer === 'object' ? this.config.tokensByServer : {})
    };
    const finalDeviceId = deviceId || this.config.deviceId;
    const finalDeviceToken = deviceToken || this.config.deviceToken;
    const finalSecret = commandSigningSecret || this.config.commandSigningSecret;
    if (finalDeviceId && finalDeviceToken) {
      if (nextLocal) {
        nextTokens[nextLocal] = { deviceId: finalDeviceId, deviceToken: finalDeviceToken, commandSigningSecret: finalSecret };
      }
      if (safeCloud) {
        nextTokens[safeCloud] = { deviceId: finalDeviceId, deviceToken: finalDeviceToken, commandSigningSecret: finalSecret };
      }
    }
    this.config = {
      ...this.config,
      deviceId: finalDeviceId,
      deviceToken: finalDeviceToken,
      branchId: branchId || this.config.branchId,
      labName: labName || this.config.labName,
      localServerUrl: nextLocal,
      cloudServerUrl: safeCloud,
      mode: mode || this.config.mode,
      commandSigningSecret: finalSecret,
      tokensByServer: nextTokens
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
    if (typeof policy.heartbeatIntervalSec === 'number' && policy.heartbeatIntervalSec >= 3) {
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
      if (parts.length === 4 && ((parts[0] === '192' && parts[1] === '168') || parts[0] === '10' || (parts[0] === '172' && Number(parts[1]) >= 16 && Number(parts[1]) <= 31))) {
        const prefix = `${parts[0]}.${parts[1]}.${parts[2]}`;
        // Prioritize common trainer IPs first, then sweep entire /24 subnet so no DHCP IP is ever missed!
        const priority = [1, 2, 10, 11, 20, 50, 100, 101, 200];
        for (const host of priority) push(`http://${prefix}.${host}:3000`);
        for (let host = 1; host <= 254; host++) {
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
      if (cloudUrl && cloudUrl !== DEFAULT_VERCEL_CLOUD_URL) {
        add(cloudUrl, 'cloud');
      }
      // Prefer persistent Cloud Run WebSocket server (ais-pre-) over stateless Vercel when LAN isn't reachable
      add(SHARED_CLOUD_RUN_URL, 'cloud');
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
      if (!res.ok || res.status === 404) {
        clearTimeout(timer);
        return false;
      }
      const txt = await res.text().catch(() => '');
      clearTimeout(timer);
      if (!txt || /<html/i.test(txt)) return false;
      return txt.includes('ok') || txt.includes('healthy') || txt.includes('status') || txt.startsWith('{');
    } catch {
      clearTimeout(timer);
      return false;
    }
  }

  discoverViaUdpBeacon(timeoutMs = 950) {
    return new Promise((resolve) => {
      let settled = false;
      let sock = null;
      const done = (val) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        if (sock) {
          try { sock.close(); } catch {}
        }
        resolve(val);
      };
      const timer = setTimeout(() => done(null), timeoutMs);
      try {
        sock = dgram.createSocket({ type: 'udp4', reuseAddr: true });
        sock.on('error', () => done(null));
        sock.on('message', (msg) => {
          try {
            const parsed = JSON.parse(msg.toString('utf8'));
            if (parsed && parsed.service === 'nagah-lan-server' && parsed.url) {
              done(String(parsed.url).replace(/\/+$/, ''));
            }
          } catch {}
        });
        sock.bind(0, () => {
          try {
            sock.setBroadcast(true);
            const payload = Buffer.from('NAGAH_LAN_DISCOVER');
            sock.send(payload, 47822, '255.255.255.255', () => {});
            for (const ip of this.getActiveLanIpv4s()) {
              const p = ip.split('.');
              if (p.length === 4) {
                sock.send(payload, 47822, `${p[0]}.${p[1]}.${p[2]}.255`, () => {});
              }
            }
          } catch {
            done(null);
          }
        });
      } catch {
        done(null);
      }
    });
  }

  async discoverLanServerFast() {
    // 1. Sub-second UDP broadcast discovery finds Desktop server on ANY DHCP IP
    const udpFound = await this.discoverViaUdpBeacon(950);
    if (udpFound && (await this.checkCandidateHealth(udpFound, 1000))) {
      return udpFound;
    }
    // 2. Fallback: fast batched sweep across entire /24 subnet
    const lanUrls = this.getLanDiscoveryCandidates();
    if (!lanUrls.length) return null;
    const batchSize = 44;
    for (let i = 0; i < lanUrls.length; i += batchSize) {
      const slice = lanUrls.slice(i, i + batchSize);
      const checks = slice.map(async (url) => {
        const ok = await this.checkCandidateHealth(url, 600);
        if (ok) return url;
        throw new Error('unreachable');
      });
      try {
        return await Promise.any(checks);
      } catch {
        // continue next batch
      }
    }
    return null;
  }

  async probeActiveServer({ localOnly = false } = {}) {
    const candidates = this.getCandidateServers({ localOnly });
    const localCandidates = candidates.filter((c) => c.channel === 'local');
    const cloudCandidates = localOnly ? [] : candidates.filter((c) => c.channel === 'cloud');
    const mode = ['local', 'cloud', 'dual'].includes(this.config.mode) ? this.config.mode : 'dual';
    const preferLocalFirst = localOnly || mode === 'local' || (mode === 'dual' && this.config.localPriority !== false);

    if (preferLocalFirst) {
      // 1. Check saved / direct local LAN candidates first
      for (const candidate of localCandidates) {
        const ok = await this.checkCandidateHealth(candidate.url, this.getTimeoutForCandidate(candidate));
        if (ok) {
          this.persistWorkingServer(candidate.url, 'local');
          return { ok: true, serverUrl: candidate.url, channel: 'local' };
        }
      }

      // 2. CRITICAL FIX: Run fast UDP broadcast + /24 subnet LAN discovery BEFORE falling back to Cloud!
      // Previously, cloud candidates ran first and succeeded, so LAN discovery NEVER executed when internet was up.
      const discovered = await this.discoverLanServerFast();
      if (discovered) {
        this.persistWorkingServer(discovered, 'local');
        appendDiagnosticLog('INFO', 'ConnectionManager', 'Auto-discovered LAN server (pre-cloud)', { serverUrl: discovered });
        return { ok: true, serverUrl: discovered, channel: 'local' };
      }

      // 3. Failover cleanly to Cloud when no Local LAN Desktop server is running on this router
      for (const candidate of cloudCandidates) {
        const ok = await this.checkCandidateHealth(candidate.url, this.getTimeoutForCandidate(candidate));
        if (ok) {
          this.persistWorkingServer(candidate.url, 'cloud');
          return { ok: true, serverUrl: candidate.url, channel: 'cloud' };
        }
      }
    } else {
      // Cloud-first mode: check cloud first, then direct local + LAN discovery if cloud is unreachable or quota-limited
      for (const candidate of cloudCandidates) {
        const ok = await this.checkCandidateHealth(candidate.url, this.getTimeoutForCandidate(candidate));
        if (ok) {
          this.persistWorkingServer(candidate.url, 'cloud');
          return { ok: true, serverUrl: candidate.url, channel: 'cloud' };
        }
      }
      for (const candidate of localCandidates) {
        const ok = await this.checkCandidateHealth(candidate.url, this.getTimeoutForCandidate(candidate));
        if (ok) {
          this.persistWorkingServer(candidate.url, 'local');
          return { ok: true, serverUrl: candidate.url, channel: 'local' };
        }
      }
      const discovered = await this.discoverLanServerFast();
      if (discovered) {
        this.persistWorkingServer(discovered, 'local');
        appendDiagnosticLog('INFO', 'ConnectionManager', 'Auto-discovered LAN server (cloud fallback)', { serverUrl: discovered });
        return { ok: true, serverUrl: discovered, channel: 'local' };
      }
    }

    this.activeChannel = 'offline';
    return { ok: false, serverUrl: null, channel: 'offline' };
  }

  async enrollOnCandidate(candidate, appRole, agentVersion) {
    if (!candidate?.url) return false;
    const macAddress = this.getPrimaryMacAddress();
    const machineName = this.config.machineName || os.hostname();
    const safeHost = String(machineName || 'PC').replace(/[^A-Za-z0-9]/g, '').slice(0, 12).toUpperCase() || 'PC';
    const existingCreds = this.getCredentialsForUrl(candidate.url);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.getTimeoutForCandidate(candidate));
    try {
      const res = await fetch(`${candidate.url}/api/lab-agents/agent/auto-enroll`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          deviceId: existingCreds.deviceId || this.config.deviceId || `DEV-${safeHost}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
          deviceToken: existingCreds.deviceToken || this.config.deviceToken || '',
          machineName,
          macAddress,
          appRole: appRole || 'nagah_lab',
          agentVersion: agentVersion || '1.5.0',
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
        this.saveCredentialsForUrl(candidate.url, {
          deviceId: enrolledDeviceId,
          deviceToken: enrolledToken,
          commandSigningSecret: data?.commandSigningSecret || existingCreds.commandSigningSecret || this.config.commandSigningSecret || ''
        });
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
        return true;
      }
    } catch {
      clearTimeout(timer);
    }
    return false;
  }

  async ensureAutoEnrolled(appRole, agentVersion, targetCandidate = null) {
    if (targetCandidate) {
      return this.enrollOnCandidate(targetCandidate, appRole, agentVersion);
    }
    const candidates = this.getCandidateServers();
    if (this.config.mode === 'dual') {
      const localCands = candidates.filter((c) => c.channel === 'local');
      const cloudCands = candidates.filter((c) => c.channel === 'cloud');
      let anySuccess = false;
      for (const lc of localCands) {
        if (await this.enrollOnCandidate(lc, appRole, agentVersion)) {
          anySuccess = true;
          break;
        }
      }
      for (const cc of cloudCands) {
        if (await this.enrollOnCandidate(cc, appRole, agentVersion)) {
          anySuccess = true;
          break;
        }
      }
      return anySuccess;
    }
    for (const candidate of candidates) {
      if (await this.enrollOnCandidate(candidate, appRole, agentVersion)) {
        return true;
      }
    }
    return false;
  }

  getLocalLanTarget() {
    const all = this.getCandidateServers({ localOnly: true });
    if (this.activeEndpoint && isLocalLanUrl(this.activeEndpoint)) {
      return { url: this.normalizeServerUrl(this.activeEndpoint), channel: 'local' };
    }
    return all.find((c) => c.channel === 'local') || null;
  }

  getDualChannelTargets() {
    const mode = ['local', 'cloud', 'dual'].includes(this.config.mode) ? this.config.mode : 'dual';
    const all = this.getCandidateServers({ localOnly: mode === 'local' });
    if (mode === 'local') return all.slice(0, 1);
    if (mode === 'cloud') {
      const cloudTarget = all.find((c) => c.channel === 'cloud');
      return cloudTarget ? [cloudTarget] : all.slice(0, 1);
    }
    const targets = [];
    const primaryLocal = this.getLocalLanTarget();
    if (primaryLocal) targets.push(primaryLocal);
    const cloudTarget = all.find((c) => c.channel === 'cloud');
    if (cloudTarget && (!primaryLocal || cloudTarget.url !== primaryLocal.url)) {
      targets.push(cloudTarget);
    }
    return targets;
  }

  async sendSingleCandidateJson(candidate, apiPath, { method = 'POST', body, timeoutMs, idempotencyKey, _retried = false } = {}) {
    const creds = this.getCredentialsForUrl(candidate.url);
    const effectiveDeviceId = creds.deviceId || this.config.deviceId || '';
    const effectiveToken = creds.deviceToken || this.config.deviceToken || '';
    const payloadBody = body && typeof body === 'object' && !Array.isArray(body) && 'deviceId' in body && effectiveDeviceId
      ? { ...body, deviceId: effectiveDeviceId }
      : body;

    const controller = new AbortController();
    const effectiveTimeout = this.getTimeoutForCandidate(candidate, timeoutMs || (candidate.channel === 'cloud' ? 5000 : 2200));
    const timer = setTimeout(() => controller.abort(), effectiveTimeout);
    try {
      const headers = {
        'Content-Type': 'application/json',
        'X-Lab-Device-Id': effectiveDeviceId
      };
      if (effectiveToken) headers['Authorization'] = `Bearer ${effectiveToken}`;
      if (idempotencyKey) headers['X-Idempotency-Key'] = idempotencyKey;
      const res = await fetch(`${candidate.url}${apiPath}`, {
        method,
        headers,
        body: payloadBody !== undefined ? JSON.stringify(payloadBody) : undefined,
        signal: controller.signal
      });
      clearTimeout(timer);
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        return { ok: true, status: res.status, channel: candidate.channel, serverUrl: candidate.url, creds, data };
      }
      if (
        (res.status === 401 || res.status === 403) &&
        !_retried &&
        apiPath.startsWith('/api/lab-agents/agent/') &&
        !apiPath.includes('auto-enroll')
      ) {
        const enrolled = await this.enrollOnCandidate(candidate);
        if (enrolled) {
          return this.sendSingleCandidateJson(candidate, apiPath, {
            method, body, timeoutMs, idempotencyKey, _retried: true
          });
        }
      }
      return { ok: false, status: res.status, channel: candidate.channel, serverUrl: candidate.url, creds, data, error: data?.error || `HTTP ${res.status}` };
    } catch (err) {
      clearTimeout(timer);
      return { ok: false, status: 0, channel: candidate.channel, serverUrl: candidate.url, creds, data: null, error: String(err?.message || err) };
    }
  }

  async requestDualJson(apiPath, { method = 'POST', body, timeoutMs, idempotencyKey, targetUrls = null, localOnly = false } = {}) {
    const mode = ['local', 'cloud', 'dual'].includes(this.config.mode) ? this.config.mode : 'dual';
    if (localOnly || (mode === 'local' && !targetUrls)) {
      return this.requestJson(apiPath, { method, body, timeoutMs, idempotencyKey, localOnly: true });
    }
    if (mode === 'cloud' && !targetUrls) {
      return this.requestJson(apiPath, { method, body, timeoutMs, idempotencyKey, localOnly: false });
    }
    const targets = Array.isArray(targetUrls) && targetUrls.length > 0
      ? targetUrls.map((u) => this.normalizeServerUrl(u)).filter(Boolean).map((u) => ({ url: u, channel: isLocalLanUrl(u) ? 'local' : 'cloud' }))
      : this.getDualChannelTargets();

    if (!targets.length) {
      return this.requestJson(apiPath, { method, body, timeoutMs, idempotencyKey });
    }
    const settled = await Promise.allSettled(
      targets.map((t) => this.sendSingleCandidateJson(t, apiPath, { method, body, timeoutMs, idempotencyKey }))
    );
    const results = settled.filter((s) => s.status === 'fulfilled').map((s) => s.value);
    const successes = results.filter((r) => r.ok);
    if (successes.length === 0) {
      const clientErr = results.find((r) => r.status >= 400 && r.status < 500 && r.status !== 404);
      if (clientErr) {
        return { ok: false, status: clientErr.status, channel: clientErr.channel, serverUrl: clientErr.serverUrl, data: clientErr.data || {}, error: clientErr.error };
      }
      return this.requestJson(apiPath, { method, body, timeoutMs, idempotencyKey });
    }

    const localOk = successes.find((r) => r.channel === 'local');
    const cloudOk = successes.find((r) => r.channel === 'cloud');
    const primary = localOk || cloudOk || successes[0];
    this.persistWorkingServer(primary.serverUrl, primary.channel);
    if (localOk && cloudOk) this.activeChannel = 'dual';

    const seenCmdIds = new Set();
    const mergedCommands = [];
    let bestPolicy = primary.data?.policy || null;
    let bestLockPause = primary.data?.lockPause || null;
    for (const okRes of successes) {
      const cmds = Array.isArray(okRes.data?.pendingCommands) ? okRes.data.pendingCommands : [];
      for (const cmd of cmds) {
        if (!cmd || !cmd.commandId || seenCmdIds.has(cmd.commandId)) continue;
        seenCmdIds.add(cmd.commandId);
        mergedCommands.push({
          ...cmd,
          _serverUrl: okRes.serverUrl,
          _serverChannel: okRes.channel,
          _serverDeviceId: okRes.creds?.deviceId || this.config.deviceId,
          _serverSecret: okRes.creds?.commandSigningSecret || this.config.commandSigningSecret
        });
      }
      if (okRes.data?.policy) {
        const curVer = Number(bestPolicy?.policyVersion || 0);
        const candVer = Number(okRes.data.policy?.policyVersion || 0);
        if (!bestPolicy || candVer > curVer) bestPolicy = okRes.data.policy;
      }
      if (okRes.data?.lockPause && (!bestLockPause || (okRes.data.lockPause.active && !bestLockPause.active))) {
        bestLockPause = okRes.data.lockPause;
      }
    }

    const unlockedMatch = successes.find((r) => r.data && r.data.unlocked === true);
    const mergedData = unlockedMatch
      ? unlockedMatch.data
      : {
          ...(primary.data || {}),
          ...(mergedCommands.length > 0 || Array.isArray(primary.data?.pendingCommands) ? { pendingCommands: mergedCommands } : {}),
          ...(bestPolicy ? { policy: bestPolicy } : {}),
          ...(bestLockPause ? { lockPause: bestLockPause } : {})
        };
    return {
      ok: true,
      status: primary.status,
      channel: localOk && cloudOk ? 'dual' : primary.channel,
      serverUrl: primary.serverUrl,
      data: mergedData,
      channelsSucceeded: successes.map((s) => s.channel)
    };
  }

  async requestJson(apiPath, { method = 'POST', body, timeoutMs, idempotencyKey, localOnly = false, _retried = false } = {}) {
    const effectiveLocalOnly = Boolean(localOnly || this.config.mode === 'local');
    const candidates = this.getCandidateServers({ localOnly: effectiveLocalOnly });
    let lastError = new Error('لا يوجد خادم متصل ضمن سياسة الاتصال الحالية');

    for (const candidate of candidates) {
      const creds = this.getCredentialsForUrl(candidate.url);
      const effectiveDeviceId = creds.deviceId || this.config.deviceId || '';
      const effectiveToken = creds.deviceToken || this.config.deviceToken || '';
      const payloadBody = body && typeof body === 'object' && !Array.isArray(body) && 'deviceId' in body && effectiveDeviceId
        ? { ...body, deviceId: effectiveDeviceId }
        : body;

      const controller = new AbortController();
      const effectiveTimeout = this.getTimeoutForCandidate(candidate, timeoutMs);
      const timer = setTimeout(() => controller.abort(), effectiveTimeout);
      try {
        const headers = {
          'Content-Type': 'application/json',
          'X-Lab-Device-Id': effectiveDeviceId
        };
        if (effectiveToken) headers['Authorization'] = `Bearer ${effectiveToken}`;
        if (idempotencyKey) headers['X-Idempotency-Key'] = idempotencyKey;
        const res = await fetch(`${candidate.url}${apiPath}`, {
          method,
          headers,
          body: payloadBody !== undefined ? JSON.stringify(payloadBody) : undefined,
          signal: controller.signal
        });
        clearTimeout(timer);
        const data = await res.json().catch(() => ({}));
        if (res.ok) {
          this.persistWorkingServer(candidate.url, candidate.channel);
          if (typeof data?.commandSigningSecret === 'string' && data.commandSigningSecret.length >= 24) {
            const curSecret = creds.commandSigningSecret || this.config.commandSigningSecret;
            if (curSecret !== data.commandSigningSecret) {
              creds.commandSigningSecret = data.commandSigningSecret;
              this.config.commandSigningSecret = data.commandSigningSecret;
              try {
                if (typeof this.saveServerCredential === 'function') {
                  this.saveServerCredential(candidate.url, { ...creds, commandSigningSecret: data.commandSigningSecret });
                }
              } catch {}
            }
          }
          if (Array.isArray(data?.pendingCommands)) {
            data.pendingCommands = data.pendingCommands.map((cmd) => ({
              ...cmd,
              _serverUrl: candidate.url,
              _serverChannel: candidate.channel,
              _serverDeviceId: creds.deviceId || this.config.deviceId,
              _serverSecret: data?.commandSigningSecret || creds.commandSigningSecret || this.config.commandSigningSecret
            }));
          }
          return { ok: true, status: res.status, channel: candidate.channel, serverUrl: candidate.url, data };
        }
        if (
          (res.status === 401 || res.status === 403) &&
          !_retried &&
          apiPath.startsWith('/api/lab-agents/agent/') &&
          !apiPath.includes('auto-enroll')
        ) {
          const enrolled = await this.enrollOnCandidate(candidate);
          if (enrolled) {
            return this.requestJson(apiPath, { method, body, timeoutMs, idempotencyKey, localOnly: effectiveLocalOnly, _retried: true });
          }
          return { ok: false, status: res.status, channel: candidate.channel, serverUrl: candidate.url, data };
        }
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
