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

export interface PortalControlState {
  portals: PortalFlags;
  permissions: PortalPermissionFlags;
  maintenanceMessage: string;
  updatedAt: string;
  updatedBy: string;
  totalBlockedAttempts: number;
  blockedAttempts: BlockedAttemptEntry[];
}

const isServerlessRuntime = Boolean(
  process.env.VERCEL ||
  process.env.AWS_LAMBDA_FUNCTION_NAME ||
  process.env.VERCEL_ENV ||
  process.cwd().startsWith('/var/task') ||
  process.cwd() === '/'
);

const STATE_FILE = isServerlessRuntime
  ? path.join(os.tmpdir(), 'nagah_data', 'portal_control.json')
  : path.join(process.cwd(), 'data', 'portal_control.json');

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
  maintenanceMessage: 'المنصة في فترة راحة وتحديث مؤقت الآن — سنعود قريباً بإذن الله.',
  updatedAt: new Date().toISOString(),
  updatedBy: 'النظام',
  totalBlockedAttempts: 0,
  blockedAttempts: []
};

let state: PortalControlState = loadFromDisk();
const attemptThrottleMap = new Map<string, number>();

function loadFromDisk(): PortalControlState {
  try {
    if (fs.existsSync(STATE_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(STATE_FILE, 'utf-8'));
      if (parsed && typeof parsed === 'object') {
        return {
          portals: { ...DEFAULT_STATE.portals, ...(parsed.portals || {}) },
          permissions: { ...DEFAULT_STATE.permissions, ...(parsed.permissions || {}) },
          maintenanceMessage:
            typeof parsed.maintenanceMessage === 'string' && parsed.maintenanceMessage.trim()
              ? parsed.maintenanceMessage.trim().slice(0, 260)
              : DEFAULT_STATE.maintenanceMessage,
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

export function getPortalControlState(includeAudit = false) {
  if (includeAudit) {
    return {
      ...state,
      portals: { ...state.portals },
      permissions: { ...state.permissions },
      blockedAttempts: state.blockedAttempts.slice(-30)
    };
  }
  return {
    portals: { ...state.portals },
    permissions: { ...state.permissions },
    maintenanceMessage: state.maintenanceMessage,
    updatedAt: state.updatedAt,
    updatedBy: state.updatedBy
  };
}

export function updatePortalControlState(
  patch: {
    portals?: Partial<PortalFlags>;
    permissions?: Partial<PortalPermissionFlags>;
    maintenanceMessage?: string;
    updatedBy?: string;
  },
  labOnly = false
): PortalControlState {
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
  }
  state.updatedAt = new Date().toISOString();
  state.updatedBy = (patch.updatedBy || 'الإدارة').slice(0, 80);
  saveToDisk();
  return getPortalControlState(true) as PortalControlState;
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
