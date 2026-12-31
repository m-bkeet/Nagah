import fs from 'fs';
import os from 'os';
import path from 'path';

export interface PortalFlags {
  lab: boolean;
  student: boolean;
  parent: boolean;
  trainer: boolean;
  register: boolean;
  wall: boolean;
}

export interface PortalPermissionFlags {
  allowWallPost: boolean;
  allowHomeworkSubmit: boolean;
  allowMediaUpload: boolean;
  allowExamStart: boolean;
  allowRegistration: boolean;
  allowProfileEdit: boolean;
}

export interface BlockedAttemptEntry {
  portal: string;
  action: string;
  timestamp: string;
  userHint?: string;
}

export interface CloudFirewallConfig {
  enabled: boolean;
  invitedDeviceIds: string[];
  invitedStudentCodes: string[];
  allowRegisteredStudents: boolean;
}

export interface MasterGatewayLease {
  masterDeviceId: string;
  hostLabel: string;
  mode: 'local_gateway' | 'cloud_fallback';
  updatedAt: number;
  expiresAt: number;
}

export type LabConnectionMode = 'auto' | 'local' | 'cloud';

export interface PortalControlState {
  portals: PortalFlags;
  permissions: PortalPermissionFlags;
  labConnectionMode: LabConnectionMode;
  maintenanceMessage: string;
  cloudFirewall: CloudFirewallConfig;
  masterLease?: MasterGatewayLease | null;
  updatedAt: string;
  updatedBy: string;
  totalBlockedAttempts: number;
  blockedAttempts: BlockedAttemptEntry[];
}

const isServerlessRuntime = Boolean(
  process.env.Cloud ||
  process.env.AWS_LAMBDA_FUNCTION_NAME ||
  process.env.VERCEL_ENV ||
  process.cwd().startsWith('/var/task') ||
  process.cwd() === '/'
);

const STATE_FILE = isServerlessRuntime
  ? path.join(os.tmpdir(), 'nagah_data', 'portal_control.json')
  : path.join(process.cwd(), 'data', 'portal_control.json');

const DEFAULT_FIREWALL: CloudFirewallConfig = {
  enabled: false,
  invitedDeviceIds: [],
  invitedStudentCodes: [],
  allowRegisteredStudents: true
};

const DEFAULT_STATE: PortalControlState = {
  portals: {
    lab: true,
    student: true,
    parent: true,
    trainer: true,
    register: true,
    wall: true
  },
  permissions: {
    allowWallPost: true,
    allowHomeworkSubmit: true,
    allowMediaUpload: true,
    allowExamStart: true,
    allowRegistration: true,
    allowProfileEdit: true
  },
  labConnectionMode: 'auto',
  maintenanceMessage: 'Ø§Ù„Ù…Ù†ØµØ© ÙÙŠ ÙØªØ±Ø© Ø±Ø§Ø­Ø© ÙˆØªØ­Ø¯ÙŠØ« Ù…Ø¤Ù‚Øª Ø§Ù„Ø¢Ù† â€” Ø³Ù†Ø¹ÙˆØ¯ Ù‚Ø±ÙŠØ¨Ø§Ù‹ Ø¨Ø¥Ø°Ù† Ø§Ù„Ù„Ù‡.',
  cloudFirewall: { ...DEFAULT_FIREWALL },
  masterLease: null,
  updatedAt: new Date().toISOString(),
  updatedBy: 'Ø§Ù„Ù†Ø¸Ø§Ù…',
  totalBlockedAttempts: 0,
  blockedAttempts: []
};

let state: PortalControlState = loadFromDisk();
const attemptThrottleMap = new Map<string, number>();

function normalizeStringList(list: unknown, upper = false, cap = 80): string[] {
  if (!Array.isArray(list)) return [];
  const out: string[] = [];
  const seen = new Set<string>();
  for (const raw of list) {
    let val = String(raw || '').trim();
    if (!val) continue;
    if (upper) val = val.toUpperCase();
    val = val.slice(0, 64);
    if (!seen.has(val)) {
      seen.add(val);
      out.push(val);
    }
    if (out.length >= cap) break;
  }
  return out;
}

function normalizeFirewall(raw: any): CloudFirewallConfig {
  return {
    enabled: Boolean(raw?.enabled),
    invitedDeviceIds: normalizeStringList(raw?.invitedDeviceIds, false, 80),
    invitedStudentCodes: normalizeStringList(raw?.invitedStudentCodes, true, 120),
    allowRegisteredStudents: raw?.allowRegisteredStudents !== false
  };
}

function normalizeLabConnectionMode(raw: unknown): LabConnectionMode {
  const val = String(raw || '').trim().toLowerCase();
  if (val === 'local' || val === 'cloud' || val === 'auto') return val;
  return 'auto';
}

function loadFromDisk(): PortalControlState {
  try {
    if (fs.existsSync(STATE_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(STATE_FILE, 'utf-8'));
      if (parsed && typeof parsed === 'object') {
        return {
          portals: { ...DEFAULT_STATE.portals, ...(parsed.portals || {}) },
          permissions: { ...DEFAULT_STATE.permissions, ...(parsed.permissions || {}) },
          labConnectionMode: normalizeLabConnectionMode(parsed.labConnectionMode),
          maintenanceMessage:
            typeof parsed.maintenanceMessage === 'string' && parsed.maintenanceMessage.trim()
              ? parsed.maintenanceMessage.trim().slice(0, 260)
              : DEFAULT_STATE.maintenanceMessage,
          cloudFirewall: normalizeFirewall(parsed.cloudFirewall),
          masterLease: parsed.masterLease && typeof parsed.masterLease === 'object' ? parsed.masterLease : null,
          updatedAt: parsed.updatedAt || DEFAULT_STATE.updatedAt,
          updatedBy: parsed.updatedBy || DEFAULT_STATE.updatedBy,
          totalBlockedAttempts: Number(parsed.totalBlockedAttempts) || 0,
          blockedAttempts: Array.isArray(parsed.blockedAttempts) ? parsed.blockedAttempts.slice(-30) : []
        };
      }
    }
  } catch {}
  return JSON.parse(JSON.stringify(DEFAULT_STATE));
}

function saveToDisk() {
  try {
    const dir = path.dirname(STATE_FILE);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2), 'utf-8');
  } catch {}
}

export function getEffectiveMasterLease(): MasterGatewayLease {
  const now = Date.now();
  const lease = state.masterLease;
  if (lease && Number(lease.expiresAt || 0) > now) {
    return lease;
  }
  return {
    masterDeviceId: lease?.masterDeviceId || '',
    hostLabel: lease?.hostLabel || 'Ø§Ù„Ø³Ø­Ø§Ø¨Ø© Ø§Ù„Ø§Ø­ØªÙŠØ§Ø·ÙŠØ© (ÙˆØ¶Ø¹ Ø§Ù„Ø§Ø³ØªØ¹Ø¯Ø§Ø¯)',
    mode: 'cloud_fallback',
    updatedAt: lease?.updatedAt || now,
    expiresAt: 0
  };
}

export function renewMasterGatewayLease(params: {
  masterDeviceId: string;
  hostLabel?: string;
  mode?: 'local_gateway' | 'cloud_fallback';
  ttlMs?: number;
}): MasterGatewayLease {
  const now = Date.now();
  const ttl = Math.max(30_000, Math.min(5 * 60_000, Number(params.ttlMs || 150_000)));
  const nextLease: MasterGatewayLease = {
    masterDeviceId: String(params.masterDeviceId || 'master-pc').slice(0, 80),
    hostLabel: String(params.hostLabel || 'Ø¬Ù‡Ø§Ø² Ø§Ù„Ù…Ø§Ø³ØªØ± Ø§Ù„Ø±Ø¦ÙŠØ³ÙŠ').slice(0, 80),
    mode: params.mode === 'cloud_fallback' ? 'cloud_fallback' : 'local_gateway',
    updatedAt: now,
    expiresAt: now + ttl
  };
  state.masterLease = nextLease;
  saveToDisk();
  return nextLease;
}

export function getPortalControlState(includeAudit = false) {
  const effectiveLease = getEffectiveMasterLease();
  if (includeAudit) {
    return {
      ...state,
      portals: { ...state.portals },
      permissions: { ...state.permissions },
      labConnectionMode: normalizeLabConnectionMode(state.labConnectionMode),
      cloudFirewall: normalizeFirewall(state.cloudFirewall),
      masterLease: effectiveLease,
      blockedAttempts: state.blockedAttempts.slice(-30)
    };
  }
  return {
    portals: { ...state.portals },
    permissions: { ...state.permissions },
    labConnectionMode: normalizeLabConnectionMode(state.labConnectionMode),
    maintenanceMessage: state.maintenanceMessage,
    cloudFirewall: {
      enabled: Boolean(state.cloudFirewall?.enabled),
      allowRegisteredStudents: state.cloudFirewall?.allowRegisteredStudents !== false,
      invitedDeviceIds: [],
      invitedStudentCodes: []
    },
    masterLease: effectiveLease,
    updatedAt: state.updatedAt,
    updatedBy: state.updatedBy
  };
}

export function exportPortalControlCloudSnapshot() {
  return {
    portals: { ...state.portals },
    permissions: { ...state.permissions },
    labConnectionMode: normalizeLabConnectionMode(state.labConnectionMode),
    maintenanceMessage: state.maintenanceMessage,
    cloudFirewall: normalizeFirewall(state.cloudFirewall),
    masterLease: state.masterLease || null,
    updatedAt: state.updatedAt,
    updatedBy: state.updatedBy
  };
}

export function mergePortalControlCloudSnapshot(remote: any): boolean {
  if (!remote || typeof remote !== 'object') return false;
  const remoteTs = remote.updatedAt ? Date.parse(String(remote.updatedAt)) || 0 : 0;
  const localTs = state.updatedAt ? Date.parse(String(state.updatedAt)) || 0 : 0;
  let changed = false;

  if (remote.masterLease && typeof remote.masterLease === 'object') {
    const rLeaseTs = Number(remote.masterLease.updatedAt || 0);
    const lLeaseTs = Number(state.masterLease?.updatedAt || 0);
    if (rLeaseTs > lLeaseTs) {
      state.masterLease = remote.masterLease;
      changed = true;
    }
  }

  if (remoteTs > localTs && remote.portals) {
    state.portals = { ...state.portals, ...remote.portals };
    if (remote.permissions) {
      state.permissions = { ...state.permissions, ...remote.permissions };
    }
    if (remote.labConnectionMode) {
      state.labConnectionMode = normalizeLabConnectionMode(remote.labConnectionMode);
    }
    if (typeof remote.maintenanceMessage === 'string' && remote.maintenanceMessage.trim()) {
      state.maintenanceMessage = remote.maintenanceMessage.trim().slice(0, 260);
    }
    if (remote.cloudFirewall) {
      state.cloudFirewall = normalizeFirewall(remote.cloudFirewall);
    }
    state.updatedAt = remote.updatedAt;
    state.updatedBy = String(remote.updatedBy || state.updatedBy || 'النظام').slice(0, 80);
    changed = true;
  }

  if (changed) saveToDisk();
  return changed;
}

export function updatePortalControlState(
  patch: {
    portals?: Partial<PortalFlags>;
    permissions?: Partial<PortalPermissionFlags>;
    labConnectionMode?: LabConnectionMode;
    maintenanceMessage?: string;
    cloudFirewall?: Partial<CloudFirewallConfig>;
    updatedBy?: string;
  },
  labOnly = false
): PortalControlState {
  if (patch.labConnectionMode) {
    state.labConnectionMode = normalizeLabConnectionMode(patch.labConnectionMode);
  }
  if (labOnly) {
    if (patch.portals && typeof patch.portals.lab === 'boolean') {
      state.portals.lab = patch.portals.lab;
    }
  } else {
    if (patch.portals && typeof patch.portals === 'object') {
      (Object.keys(DEFAULT_STATE.portals) as (keyof PortalFlags)[]).forEach((k) => {
        if (typeof patch.portals?.[k] === 'boolean') {
          state.portals[k] = patch.portals[k] as boolean;
        }
      });
    }
    if (patch.permissions && typeof patch.permissions === 'object') {
      (Object.keys(DEFAULT_STATE.permissions) as (keyof PortalPermissionFlags)[]).forEach((k) => {
        if (typeof patch.permissions?.[k] === 'boolean') {
          state.permissions[k] = patch.permissions[k] as boolean;
        }
      });
    }
    if (typeof patch.maintenanceMessage === 'string') {
      const cleaned = patch.maintenanceMessage.trim().slice(0, 260);
      state.maintenanceMessage = cleaned || DEFAULT_STATE.maintenanceMessage;
    }
    if (patch.cloudFirewall && typeof patch.cloudFirewall === 'object') {
      const nextFw = normalizeFirewall({
        ...state.cloudFirewall,
        ...patch.cloudFirewall,
        invitedDeviceIds:
          patch.cloudFirewall.invitedDeviceIds !== undefined
            ? patch.cloudFirewall.invitedDeviceIds
            : state.cloudFirewall.invitedDeviceIds,
        invitedStudentCodes:
          patch.cloudFirewall.invitedStudentCodes !== undefined
            ? patch.cloudFirewall.invitedStudentCodes
            : state.cloudFirewall.invitedStudentCodes
      });
      state.cloudFirewall = nextFw;
    }
  }
  state.updatedAt = new Date().toISOString();
  state.updatedBy = (patch.updatedBy || 'الإدارة').slice(0, 80);
  saveToDisk();
  return getPortalControlState(true) as PortalControlState;
}

export function checkCloudFirewallAccess(params: {
  deviceId?: string;
  studentCode?: string;
  isRegisteredStudent?: boolean;
}): { allowed: boolean; reason?: string } {
  const fw = state.cloudFirewall;
  if (!fw || !fw.enabled) return { allowed: true };

  const cleanDev = String(params.deviceId || '').trim();
  const cleanCode = String(params.studentCode || '').trim().toUpperCase();

  if (cleanDev && fw.invitedDeviceIds.includes(cleanDev)) {
    return { allowed: true };
  }
  if (cleanCode && fw.invitedStudentCodes.includes(cleanCode)) {
    return { allowed: true };
  }
  if (fw.allowRegisteredStudents && params.isRegisteredStudent) {
    return { allowed: true };
  }

  return {
    allowed: false,
    reason: 'ðŸ›¡ï¸ Ø§Ù„Ø¯Ø®ÙˆÙ„ Ø§Ù„Ø³Ø­Ø§Ø¨ÙŠ Ù…Ù‚ÙŠØ¯ Ø­Ø§Ù„ÙŠØ§Ù‹ Ø¹Ù„Ù‰ Ø§Ù„Ø£Ø¬Ù‡Ø²Ø© ÙˆØ§Ù„Ø·Ù„Ø§Ø¨ Ø§Ù„Ù…ØµØ±Ø­ Ù„Ù‡Ù… ÙÙ‚Ø· Ù…Ù† Ø¨ÙˆØ§Ø¨Ø© Ø§Ù„Ø¥Ø¯Ø§Ø±Ø©.'
  };
}

export function recordBlockedPortalAttempt(
  portal: string,
  action: string,
  userHint?: string
): boolean {
  const safePortal = String(portal || 'unknown').slice(0, 40);
  const safeAction = String(action || 'open').slice(0, 80);
  const safeHint = userHint ? String(userHint).slice(0, 60) : undefined;
  const throttleKey = `${safePortal}:${safeAction}:${safeHint || 'anon'}`;
  const now = Date.now();
  const lastAt = attemptThrottleMap.get(throttleKey) || 0;
  if (now - lastAt < 15000) return false; // Throttle duplicate logs within 15s
  attemptThrottleMap.set(throttleKey, now);
  if (attemptThrottleMap.size > 200) {
    const firstKey = attemptThrottleMap.keys().next().value;
    if (firstKey) attemptThrottleMap.delete(firstKey);
  }

  state.totalBlockedAttempts += 1;
  state.blockedAttempts.push({
    portal: safePortal,
    action: safeAction,
    timestamp: new Date().toISOString(),
    userHint: safeHint
  });
  if (state.blockedAttempts.length > 30) {
    state.blockedAttempts = state.blockedAttempts.slice(-30);
  }
  saveToDisk();
  return true;
}

export function clearBlockedPortalAttempts() {
  state.totalBlockedAttempts = 0;
  state.blockedAttempts = [];
  attemptThrottleMap.clear();
  saveToDisk();
  return getPortalControlState(true);
}

export function checkPortalPermission(
  portalKey?: keyof PortalFlags,
  permKey?: keyof PortalPermissionFlags
): { allowed: boolean; reason?: string } {
  if (portalKey && !state.portals[portalKey]) {
    return { allowed: false, reason: state.maintenanceMessage };
  }
  if (permKey && !state.permissions[permKey]) {
    return { allowed: false, reason: state.maintenanceMessage };
  }
  return { allowed: true };
}
