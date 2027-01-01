import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

import { verifyBranchPairingKey } from './branchGatewayAndTestStore.ts';
import { loadLabAgentsHubCloud, saveLabAgentsHubCloud } from './firestoreStorage.ts';

export type LabConnectionMode = 'cloud' | 'local' | 'dual';
export type ReleaseChannel = 'stable' | 'testing';
export type CanonicalDesktopApp = 'nagah' | 'nagah_lab' | 'nagah_tr';
export type DesktopAppRole = CanonicalDesktopApp | 'student' | 'teacher' | 'admin' | 'accountant' | 'lab' | 'tr';
export type UpdateRingPhase = 'idle' | 'downloading' | 'verifying' | 'installing' | 'installed' | 'rollback' | 'failed';

export function normalizeDesktopAppRole(raw?: string | null): CanonicalDesktopApp {
  const key = String(raw || '').trim().toLowerCase();
  if (key === 'nagah' || key === 'admin') return 'nagah';
  if (key === 'nagah_tr' || key === 'tr' || key === 'teacher' || key === 'trainer' || key === 'accountant' || key === 'collector') {
    return 'nagah_tr';
  }
  return 'nagah_lab';
}

export type LabAgentCommandType =
  | 'lock_session'
  | 'unlock_session'
  | 'focus_lock'
  | 'focus_unlock'
  | 'sign_out_student'
  | 'start_session'
  | 'end_session'
  | 'restart_pc'
  | 'shutdown_pc'
  | 'sleep_pc'
  | 'notify_student'
  | 'set_allowed_apps'
  | 'update_policy'
  | 'trigger_update'
  | 'collect_diagnostics'
  | 'request_screen_share'
  | 'remote_control_start'
  | 'remote_control_stop'
  | 'remote_mouse_move'
  | 'remote_mouse_click'
  | 'remote_mouse_wheel'
  | 'remote_key_press'
  | 'launch_approved_app'
  | 'install_package'
  | 'distribute_file'
  | 'collect_file'
  | 'broadcast_screen_start'
  | 'broadcast_screen_stop';

export interface LabConnectionPolicy {
  mode: LabConnectionMode;
  localServerUrl: string;
  cloudServerUrl: string;
  localPriority: boolean;
  autoFailoverToCloud: boolean;
  heartbeatIntervalSec: number;
  kioskEnabled: boolean;
  autoLaunchStudentUi: boolean;
  allowTaskManager: boolean;
  allowUsbStorage: boolean;
  autoCloseSessionOnTimeout: boolean;
  sessionTimeoutMinutes: number;
  allowedApps: string[];
  targetAgentVersion: string;
  releaseChannel: ReleaseChannel;
  silentUpdateEnabled: boolean;
  deferUpdateDuringActiveSession: boolean;
  policyVersion: number;
  updatedBy?: string;
  updatedAt: string;
  signature?: string;
}

export interface LabAgentRecord {
  deviceId: string;
  machineName: string;
  labSeatLabel?: string;
  branchId: string;
  branchName?: string;
  labName: string;
  macAddress?: string;
  ipAddress?: string;
  osVersion?: string;
  agentVersion: string;
  appRole?: DesktopAppRole;
  connectionMode: LabConnectionMode;
  activeServerUrl?: string;
  status: 'online' | 'offline' | 'revoked';
  registeredAt: string;
  lastHeartbeatAt: string;
  latencyMs?: number;
  cpuPercent?: number;
  memoryPercent?: number;
  diskFreeGb?: number;
  currentStudentCode?: string | null;
  currentStudentName?: string | null;
  currentStudentPhoto?: string | null;
  currentGroupId?: string | null;
  sessionActive: boolean;
  sessionLocked: boolean;
  focusLocked?: boolean;
  remoteControlActive?: boolean;
  updateStatus: 'up_to_date' | 'available' | 'downloading' | 'verifying' | 'installing' | 'deferred_until_session_end' | 'installed' | 'rollback' | 'failed';
  updatePhase?: UpdateRingPhase;
  downloadProgressPct?: number;
  stagedVersion?: string;
  rollbackReason?: string;
  updateMessage?: string;
  lastCommandId?: string;
  lastCommandType?: LabAgentCommandType;
  lastCommandStatus?: string;
  lastCommandAt?: string;
  alerts: string[];
  deviceTokenHash: string;
  commandSigningSecret?: string;
  revokedAt?: string;
  lastClearedAt?: number;
  lastClearedStudentCode?: string | null;
  lastLoginOverrideAt?: number;
}

export interface SignedLabCommand {
  commandId: string;
  idempotencyKey: string;
  deviceId: string;
  branchId?: string;
  labName?: string;
  type: LabAgentCommandType;
  payload: Record<string, any>;
  nonce: string;
  issuedAt: string;
  expiresAt: string;
  issuedById: string;
  issuedByName: string;
  issuedByRole: string;
  signature: string;
  status: 'queued' | 'dispatched' | 'executed' | 'failed' | 'rejected' | 'expired';
  dispatchedAt?: string;
  executedAt?: string;
  exitCode?: number;
  resultMessage?: string;
  diagnostics?: Record<string, any>;
}

export interface LabAgentAuditEntry {
  id: string;
  timestamp: string;
  action: string;
  deviceId?: string;
  branchId?: string;
  actorId: string;
  actorName: string;
  actorRole: string;
  status: 'ok' | 'failed' | 'denied';
  details: string;
}

export interface LabReleaseManifest {
  canonicalApp: CanonicalDesktopApp;
  appRole?: DesktopAppRole;
  product: string;
  productAr: string;
  subtitleAr?: string;
  shortcutName?: string;
  triggerLocation?: string;
  channel: ReleaseChannel;
  version: string;
  minCompatibleVersion: string;
  packageType: 'nsis-exe' | 'portable-zip';
  fileName: string;
  downloadUrl: string;
  releasePageUrl: string;
  sha256: string;
  sizeBytes: number;
  signatureAlgorithm: string;
  signatureStatus: string;
  releasedAt: string;
  hasPublishedAsset?: boolean;
  releaseSource?: 'github_releases_api' | 'local_manifest' | 'configured_fallback';
  releaseNotes?: string;
  notesAr: string[];
  notesEn: string[];
  components: string[];
}

interface LabAgentHubState {
  hubSigningSecret?: string;
  policy: LabConnectionPolicy;
  devices: Record<string, LabAgentRecord>;
  commands: SignedLabCommand[];
  auditLogs: LabAgentAuditEntry[];
  usedNonces: Record<string, number>;
  deletedDeviceIds?: string[];
}

const COMMAND_TTL_MS = 10 * 60 * 1000; // 10 minutes anti-replay window
const HEARTBEAT_ONLINE_WINDOW_MS = 90 * 1000; // 90 seconds

function getDataDir(): string {
  return (process.env.NAGAH_LOCAL_DATA_DIR || '').trim() || path.join(process.cwd(), 'data');
}

function getHubFilePath(): string {
  return path.join(getDataDir(), 'lab-agents-hub.json');
}

function getSigningKey(): string {
  // 1. Prefer the unified Firestore-synced hub signing secret so Cloud, AI Studio, and Desktop ALL sign identically!
  if (hubState?.hubSigningSecret && hubState.hubSigningSecret.length >= 24) {
    return hubState.hubSigningSecret;
  }
  const envKey = (process.env.LAB_COMMAND_SIGNING_SECRET || process.env.SESSION_SECRET || '').trim();
  if (envKey.length >= 24) {
    if (hubState) hubState.hubSigningSecret = envKey;
    return envKey;
  }
  const keyFile = path.join(getDataDir(), '.lab_signing_secret');
  try {
    if (fs.existsSync(keyFile)) {
      const existing = fs.readFileSync(keyFile, 'utf-8').trim();
      if (existing.length >= 32) {
        if (hubState) hubState.hubSigningSecret = existing;
        return existing;
      }
    }
    const generated = crypto.randomBytes(48).toString('hex');
    fs.mkdirSync(path.dirname(keyFile), { recursive: true });
    fs.writeFileSync(keyFile, generated, { mode: 0o600 });
    if (hubState) hubState.hubSigningSecret = generated;
    return generated;
  } catch {
    // SECURITY: never fall back to a predictable/hardcoded key. Use an ephemeral random secret for this process
    // and require LAB_COMMAND_SIGNING_SECRET (>= 24 chars) in serverless environments.
    console.error('[LabAgentHub] LAB_COMMAND_SIGNING_SECRET is not configured and no writable data dir exists â€” using an ephemeral per-process signing key. Set LAB_COMMAND_SIGNING_SECRET in the environment.');
    const ephemeral = crypto.randomBytes(48).toString('hex');
    if (hubState && !hubState.hubSigningSecret) hubState.hubSigningSecret = ephemeral;
    return hubState?.hubSigningSecret || ephemeral;
  }
}

export function deriveDeviceCommandKey(deviceId: string): string {
  return crypto
    .createHmac('sha256', getSigningKey())
    .update(`nagah-device-cmd-key:${String(deviceId || '').trim()}`)
    .digest('hex');
}

function canonicalizeValue(val: any): any {
  if (Array.isArray(val)) return val.map(canonicalizeValue);
  if (val && typeof val === 'object') {
    const out: Record<string, any> = {};
    for (const k of Object.keys(val).sort()) {
      if (val[k] !== undefined) out[k] = canonicalizeValue(val[k]);
    }
    return out;
  }
  return val;
}

export function signLabPayload(payload: Record<string, any>, secretOverride?: string): string {
  const canonical = JSON.stringify(canonicalizeValue(payload));
  return crypto.createHmac('sha256', secretOverride || getSigningKey()).update(canonical).digest('hex');
}

export function hashDeviceToken(rawToken: string): string {
  return crypto.createHash('sha256').update(String(rawToken || '')).digest('hex');
}

function defaultPolicy(): LabConnectionPolicy {
  const base: LabConnectionPolicy = {
    mode: 'dual',
    localServerUrl: process.env.NAGAH_LOCAL_LAN_URL || 'http://localhost:3000',
    cloudServerUrl: process.env.PUBLIC_APP_URL || process.env.APP_URL || 'https://t.nagah.workers.dev',
    localPriority: true,
    autoFailoverToCloud: true,
    heartbeatIntervalSec: 4,
    kioskEnabled: false,
    autoLaunchStudentUi: true,
    allowTaskManager: true,
    allowUsbStorage: true,
    autoCloseSessionOnTimeout: true,
    sessionTimeoutMinutes: 90,
    allowedApps: ['NagahLabStudent', 'msedge.exe', 'chrome.exe', 'code.exe', 'notepad.exe'],
    targetAgentVersion: '1.4.0',
    releaseChannel: 'stable',
    silentUpdateEnabled: true,
    deferUpdateDuringActiveSession: true,
    policyVersion: 1,
    updatedBy: 'system',
    updatedAt: new Date().toISOString()
  };
  base.signature = signLabPayload({
    mode: base.mode,
    localServerUrl: base.localServerUrl,
    cloudServerUrl: base.cloudServerUrl,
    policyVersion: base.policyVersion,
    targetAgentVersion: base.targetAgentVersion
  });
  return base;
}

let hubState: LabAgentHubState | null = null;

function loadHub(): LabAgentHubState {
  if (hubState) return hubState;
  try {
    const filePath = getHubFilePath();
    if (fs.existsSync(filePath)) {
      const parsed = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
      const mergedPolicy = { ...defaultPolicy(), ...(parsed.policy || {}) };
      if (mergedPolicy.heartbeatIntervalSec === 15 && ((mergedPolicy.policyVersion || 1) <= 1 || !mergedPolicy.updatedBy || mergedPolicy.updatedBy === 'system')) {
        mergedPolicy.heartbeatIntervalSec = 4;
      }
      const envLanUrl = (process.env.NAGAH_LOCAL_LAN_URL || '').trim().replace(/\/+$/, '');
      if (envLanUrl && /^http:\/\/(192\.168\.|10\.|172\.)/.test(envLanUrl)) {
        mergedPolicy.localServerUrl = envLanUrl;
      }
      hubState = {
        hubSigningSecret: typeof parsed.hubSigningSecret === 'string' && parsed.hubSigningSecret.length >= 24 ? parsed.hubSigningSecret : undefined,
        policy: mergedPolicy,
        devices: parsed.devices || {},
        commands: Array.isArray(parsed.commands) ? parsed.commands.slice(-400) : [],
        auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs.slice(-500) : [],
        usedNonces: parsed.usedNonces || {},
        deletedDeviceIds: []
      };
      return hubState;
    }
  } catch {}
  hubState = {
    hubSigningSecret: undefined,
    policy: defaultPolicy(),
    devices: {},
    commands: [],
    auditLogs: [],
    usedNonces: {},
    deletedDeviceIds: []
  };
  return hubState;
}

function writeHubToDisk(h: LabAgentHubState) {
  try {
    const filePath = getHubFilePath();
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    const tmp = `${filePath}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(h, null, 2), 'utf-8');
    fs.renameSync(tmp, filePath);
  } catch {
    // On Cloud serverless / read-only FS, local disk write is skipped gracefully
  }
}

function persistHub(forceCloud = false) {
  const h = loadHub();
  if (!h.hubSigningSecret) h.hubSigningSecret = getSigningKey();
  writeHubToDisk(h);
  try {
    saveLabAgentsHubCloud(
      {
        hubSigningSecret: h.hubSigningSecret,
        devices: h.devices,
        commands: h.commands,
        policy: h.policy,
        deletedDeviceIds: h.deletedDeviceIds
      },
      forceCloud
    ).catch(() => {});
  } catch {}
}

export async function persistLabAgentsHubToCloud(forceCloud = true): Promise<boolean> {
  const h = loadHub();
  if (!h.hubSigningSecret) h.hubSigningSecret = getSigningKey();
  writeHubToDisk(h);
  try {
    const ok = await saveLabAgentsHubCloud(
      {
        hubSigningSecret: h.hubSigningSecret,
        devices: h.devices,
        commands: h.commands,
        policy: h.policy,
        deletedDeviceIds: h.deletedDeviceIds
      },
      forceCloud
    );
    if (ok && h.deletedDeviceIds?.length) {
      h.deletedDeviceIds = [];
    }
    return ok;
  } catch {
    return false;
  }
}

const HUB_CMD_RANK: Record<string, number> = {
  queued: 1,
  dispatched: 2,
  executed: 3,
  failed: 3,
  rejected: 3,
  expired: 3
};

export async function syncLabAgentsHubFromCloud(force = false): Promise<void> {
  try {
    const snap = await loadLabAgentsHubCloud(force);
    if (!snap || typeof snap !== 'object') return;
    const h = loadHub();
    let changed = false;

    // Always adopt the canonical cloud hubSigningSecret so every server/Lambda verifies & signs identically
    if (snap.hubSigningSecret && snap.hubSigningSecret.length >= 24 && h.hubSigningSecret !== snap.hubSigningSecret) {
      h.hubSigningSecret = snap.hubSigningSecret;
      changed = true;
    }

    const deletedSet = new Set(h.deletedDeviceIds || []);
    const cloudDevices = snap.devices || {};
    for (const [id, cd] of Object.entries(cloudDevices)) {
      if (!cd || typeof cd !== 'object' || !id || deletedSet.has(id)) continue;
      const local = h.devices[id];
      const cloudHb = Date.parse(String(cd.lastHeartbeatAt || '0')) || 0;
      const localHb = local ? Date.parse(String(local.lastHeartbeatAt || '0')) || 0 : -1;
      const hasNewSecret = Boolean(cd.commandSigningSecret && (!local || local.commandSigningSecret !== cd.commandSigningSecret));
      if (!local || cloudHb > localHb || hasNewSecret || (cd.status === 'revoked' && local.status !== 'revoked')) {
        h.devices[id] = {
          ...(local || {}),
          ...cd,
          deviceId: cd.deviceId || id
        };
        changed = true;
      }
    }

    const cloudCommands = Array.isArray(snap.commands) ? snap.commands : [];
    if (cloudCommands.length > 0) {
      const cmdMap = new Map<string, SignedLabCommand>();
      for (const lc of h.commands) {
        if (lc?.commandId) cmdMap.set(lc.commandId, lc);
      }
      for (const rc of cloudCommands) {
        if (!rc?.commandId) continue;
        const prev = cmdMap.get(rc.commandId);
        if (!prev || (HUB_CMD_RANK[rc.status] || 0) > (HUB_CMD_RANK[prev.status] || 0)) {
          cmdMap.set(rc.commandId, { ...(prev || {}), ...rc });
          changed = true;
        }
      }
      h.commands = Array.from(cmdMap.values())
        .sort((a, b) => (Date.parse(b.issuedAt || '') || 0) - (Date.parse(a.issuedAt || '') || 0))
        .slice(0, 400);
    }

    if (snap.policy && typeof snap.policy === 'object') {
      const cloudVer = Number(snap.policy.policyVersion || 0);
      const localVer = Number(h.policy?.policyVersion || 0);
      if (cloudVer > localVer) {
        h.policy = { ...h.policy, ...snap.policy };
        changed = true;
      }
    }

    if (changed) {
      writeHubToDisk(h);
    }
  } catch {}
}

export function appendLabAudit(entry: Omit<LabAgentAuditEntry, 'id' | 'timestamp'>) {
  const h = loadHub();
  h.auditLogs.unshift({
    id: `labaud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
    ...entry
  });
  if (h.auditLogs.length > 500) h.auditLogs = h.auditLogs.slice(0, 500);
  persistHub();
}

export function getLabConnectionPolicy(): LabConnectionPolicy {
  return { ...loadHub().policy };
}

export function updateLabConnectionPolicy(
  patch: Partial<LabConnectionPolicy>,
  actor: { id: string; name: string; role: string }
): LabConnectionPolicy {
  const h = loadHub();
  const nextVersion = (h.policy.policyVersion || 0) + 1;
  const updated: LabConnectionPolicy = {
    ...h.policy,
    ...patch,
    allowedApps: Array.isArray(patch.allowedApps) ? patch.allowedApps : h.policy.allowedApps,
    policyVersion: nextVersion,
    updatedBy: actor.name,
    updatedAt: new Date().toISOString()
  };
  updated.signature = signLabPayload({
    mode: updated.mode,
    localServerUrl: updated.localServerUrl,
    cloudServerUrl: updated.cloudServerUrl,
    policyVersion: updated.policyVersion,
    targetAgentVersion: updated.targetAgentVersion
  });
  h.policy = updated;
  appendLabAudit({
    action: 'policy_updated',
    actorId: actor.id,
    actorName: actor.name,
    actorRole: actor.role,
    status: 'ok',
    details: `Mode=${updated.mode}, Local=${updated.localServerUrl}, TargetVersion=${updated.targetAgentVersion}, v${nextVersion}`
  });
  return { ...updated };
}

export function registerLabAgentDevice(params: {
  deviceId?: string;
  machineName: string;
  labSeatLabel?: string;
  branchId: string;
  branchName?: string;
  branchApiKey?: string;
  labName: string;
  macAddress?: string;
  ipAddress?: string;
  osVersion?: string;
  agentVersion?: string;
  appRole?: DesktopAppRole;
  actor: { id: string; name: string; role: string };
}): { device: Omit<LabAgentRecord, 'deviceTokenHash'>; deviceToken: string; commandSigningSecret: string; policy: LabConnectionPolicy } | { error: string; statusCode?: number } {
  const branchCheck = verifyBranchPairingKey(params.branchId, params.branchApiKey);
  if (!branchCheck.valid) {
    appendLabAudit({
      action: 'device_register_rejected_branch_key',
      deviceId: params.deviceId,
      branchId: params.branchId,
      actorId: params.actor.id,
      actorName: params.actor.name,
      actorRole: params.actor.role,
      status: 'denied',
      details: branchCheck.reason || 'Branch key mismatch'
    });
    return { error: branchCheck.reason || 'Ù…ÙØªØ§Ø­ Ø§Ù„ÙØ±Ø¹ ØºÙŠØ± ØµØ§Ù„Ø­', statusCode: 403 };
  }

  const h = loadHub();
  const cleanLab = String(params.labName || 'LAB1').replace(/[^A-Za-z0-9_-]/g, '').toUpperCase() || 'LAB1';
  const cleanMachine = String(params.machineName || 'PC').trim();
  const existingByName = Object.values(h.devices).find(
    (d) =>
      d.status !== 'revoked' &&
      ((params.deviceId && d.deviceId === params.deviceId) ||
        (d.branchId === params.branchId && d.machineName.toLowerCase() === cleanMachine.toLowerCase()) ||
        (params.macAddress && d.macAddress && d.macAddress.toLowerCase() === params.macAddress.toLowerCase()))
  );

  // Prevent cross-branch hijacking of an existing deviceId bound to a different branch
  if (existingByName && existingByName.branchId && existingByName.branchId !== params.branchId) {
    return {
      error: `403 Forbidden: Ù…Ø¹Ø±Ù Ø§Ù„Ø¬Ù‡Ø§Ø² (${existingByName.deviceId}) Ù…Ø³Ø¬Ù„ Ù„ÙØ±Ø¹ Ø¢Ø®Ø± (${existingByName.branchId}) ÙˆÙ„Ø§ ÙŠÙ…ÙƒÙ† Ø§Ø³ØªØ®Ø¯Ø§Ù…Ù‡ Ù‡Ù†Ø§.`,
      statusCode: 403
    };
  }

  const deviceId =
    existingByName?.deviceId ||
    params.deviceId ||
    `WIN-${cleanLab}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

  const rawDeviceToken = `nglab_${crypto.randomBytes(24).toString('base64url')}`;
  const nowIso = new Date().toISOString();

  const record: LabAgentRecord = {
    deviceId,
    machineName: cleanMachine,
    labSeatLabel: params.labSeatLabel || existingByName?.labSeatLabel || cleanMachine,
    branchId: params.branchId,
    branchName: params.branchName || existingByName?.branchName,
    labName: params.labName || 'Ø§Ù„Ù…Ø¹Ù…Ù„ Ø§Ù„Ø±Ø¦ÙŠØ³ÙŠ',
    macAddress: params.macAddress || existingByName?.macAddress,
    ipAddress: params.ipAddress || existingByName?.ipAddress,
    osVersion: params.osVersion || existingByName?.osVersion || 'Windows 10/11 x64',
    agentVersion: params.agentVersion || h.policy.targetAgentVersion,
    appRole: params.appRole || existingByName?.appRole || 'student',
    connectionMode: h.policy.mode,
    activeServerUrl: h.policy.mode === 'cloud' ? h.policy.cloudServerUrl : h.policy.localServerUrl,
    status: 'online',
    registeredAt: existingByName?.registeredAt || nowIso,
    lastHeartbeatAt: nowIso,
    currentStudentCode: existingByName?.currentStudentCode || null,
    currentStudentName: existingByName?.currentStudentName || null,
    currentStudentPhoto: existingByName?.currentStudentPhoto || null,
    currentGroupId: existingByName?.currentGroupId || null,
    sessionActive: existingByName?.sessionActive || false,
    sessionLocked: existingByName?.sessionLocked || false,
    focusLocked: existingByName?.focusLocked || false,
    updateStatus: 'up_to_date',
    updatePhase: 'idle',
    downloadProgressPct: 0,
    alerts: [],
    deviceTokenHash: hashDeviceToken(rawDeviceToken),
    commandSigningSecret: deriveDeviceCommandKey(deviceId)
  };

  h.devices[deviceId] = record;
  appendLabAudit({
    action: 'device_registered',
    deviceId,
    branchId: record.branchId,
    actorId: params.actor.id,
    actorName: params.actor.name,
    actorRole: params.actor.role,
    status: 'ok',
    details: `Registered ${record.machineName} (${record.labName}, role=${record.appRole}) in branch ${record.branchId}`
  });
  persistHub(true);

  const { deviceTokenHash: _hidden, commandSigningSecret: _secret, ...publicDevice } = record;
  return {
    device: publicDevice,
    deviceToken: rawDeviceToken,
    commandSigningSecret: record.commandSigningSecret!,
    policy: getLabConnectionPolicy()
  };
}

export async function autoEnrollLabAgentDevice(params: {
  deviceId?: string;
  deviceToken?: string;
  branchApiKey?: string;
  isAuthorizedStaff?: boolean;
  isPrivateLanRequest?: boolean;
  machineName: string;
  macAddress?: string;
  ipAddress?: string;
  osVersion?: string;
  agentVersion?: string;
  appRole?: DesktopAppRole;
  branchId?: string;
  branchName?: string;
  labName?: string;
}): Promise<{
  device: Omit<LabAgentRecord, 'deviceTokenHash'>;
  deviceToken: string;
  commandSigningSecret: string;
  policy: LabConnectionPolicy;
  alreadyExisted: boolean;
}> {
  await syncLabAgentsHubFromCloud(true);
  const h = loadHub();
  const cleanMachine = String(params.machineName || 'LAB-PC').trim() || 'LAB-PC';
  const normMac = String(params.macAddress || '').trim().toLowerCase();
  const normRole = normalizeDesktopAppRole(params.appRole || 'nagah_lab');

  const existing = Object.values(h.devices).find(
    (d) =>
      d.status !== 'revoked' &&
      ((params.deviceId && d.deviceId === params.deviceId) ||
        (normMac && d.macAddress && d.macAddress.toLowerCase() === normMac) ||
        (d.machineName.toLowerCase() === cleanMachine.toLowerCase() &&
          normalizeDesktopAppRole(d.appRole) === normRole))
  );

  const safeHostSlug = cleanMachine.replace(/[^A-Za-z0-9_-]/g, '').toUpperCase().slice(0, 14) || 'PC';
  const deviceId =
    existing?.deviceId ||
    (params.deviceId && /^WIN-/i.test(params.deviceId) ? params.deviceId : null) ||
    `WIN-${normRole === 'nagah_tr' ? 'TR' : 'LAB'}-${safeHostSlug}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

  // Preserve valid token if caller already holds the registered bearer token (prevents multi-server token thrashing)
  const providedTok = String(params.deviceToken || '').trim();
  const providedMatchesExisting = Boolean(
    existing && providedTok && existing.deviceTokenHash && hashDeviceToken(providedTok) === existing.deviceTokenHash
  );

  // SECURITY: prevent unauthenticated internet callers from hijacking an already-enrolled lab PC by guessing machineName/deviceId
  if (existing && existing.deviceTokenHash && !providedMatchesExisting) {
    const validBranchKey = Boolean(
      params.branchApiKey && verifyBranchPairingKey(existing.branchId || params.branchId || 'branch-1', params.branchApiKey)
    );
    const sameMacOnTrustedLan = Boolean(
      params.isPrivateLanRequest &&
      normMac &&
      existing.macAddress &&
      existing.macAddress.toLowerCase() === normMac
    );
    if (!params.isAuthorizedStaff && !validBranchKey && !sameMacOnTrustedLan) {
      const authErr: any = new Error('Ù‡Ø°Ø§ Ø§Ù„Ø¬Ù‡Ø§Ø² Ù…Ø³Ø¬Ù„ Ù…Ø³Ø¨Ù‚Ø§Ù‹ â€” ÙŠÙ„Ø²Ù… ØªÙ‚Ø¯ÙŠÙ… Ø±Ù…Ø² Ø§Ù„Ø¬Ù‡Ø§Ø² Ø§Ù„Ø­Ø§Ù„ÙŠ Ø£Ùˆ Ù…ÙØªØ§Ø­ Ø¥Ù‚Ø±Ø§Ù† Ø§Ù„ÙØ±Ø¹ Ù„Ø¥Ø¹Ø§Ø¯Ø© Ø§Ù„Ø±Ø¨Ø·.');
      authErr.statusCode = 403;
      throw authErr;
    }
  }
  const rawDeviceToken = providedMatchesExisting ? providedTok : `nglab_${crypto.randomBytes(24).toString('base64url')}`;
  const nowIso = new Date().toISOString();

  const record: LabAgentRecord = {
    deviceId,
    machineName: existing?.machineName || cleanMachine,
    labSeatLabel: existing?.labSeatLabel || cleanMachine,
    branchId: existing?.branchId || params.branchId || 'branch-1',
    branchName: existing?.branchName || params.branchName || 'Ø§Ù„ÙØ±Ø¹ Ø§Ù„Ø±Ø¦ÙŠØ³ÙŠ',
    labName: existing?.labName || params.labName || 'Ø§Ù„Ù…Ø¹Ù…Ù„ Ø§Ù„Ø±Ø¦ÙŠØ³ÙŠ',
    macAddress: params.macAddress || existing?.macAddress || '',
    ipAddress: params.ipAddress || existing?.ipAddress || '',
    osVersion: params.osVersion || existing?.osVersion || 'Windows 10/11 x64',
    agentVersion: params.agentVersion || existing?.agentVersion || h.policy.targetAgentVersion,
    appRole: normRole,
    connectionMode: existing?.connectionMode || h.policy.mode,
    activeServerUrl: existing?.activeServerUrl || h.policy.cloudServerUrl,
    status: 'online',
    registeredAt: existing?.registeredAt || nowIso,
    lastHeartbeatAt: nowIso,
    currentStudentCode: existing?.currentStudentCode || null,
    currentStudentName: existing?.currentStudentName || null,
    currentStudentPhoto: existing?.currentStudentPhoto || null,
    currentGroupId: existing?.currentGroupId || null,
    sessionActive: existing?.sessionActive || false,
    sessionLocked: existing?.sessionLocked || false,
    focusLocked: existing?.focusLocked || false,
    updateStatus: existing?.updateStatus || 'up_to_date',
    updatePhase: existing?.updatePhase || 'idle',
    downloadProgressPct: existing?.downloadProgressPct || 0,
    alerts: existing?.alerts || [],
    deviceTokenHash: existing?.deviceTokenHash && providedMatchesExisting ? existing.deviceTokenHash : hashDeviceToken(rawDeviceToken),
    commandSigningSecret: existing?.commandSigningSecret || deriveDeviceCommandKey(deviceId)
  };

  h.devices[deviceId] = record;
  appendLabAudit({
    action: existing ? 'device_auto_reconnected' : 'device_auto_enrolled',
    deviceId,
    branchId: record.branchId,
    actorId: deviceId,
    actorName: record.machineName,
    actorRole: 'windows_agent',
    status: 'ok',
    details: `${existing ? 'Reconnected' : 'Auto-enrolled'} ${record.machineName} (${normRole}, IP=${record.ipAddress || 'n/a'})`
  });
  await persistLabAgentsHubToCloud(true);

  const { deviceTokenHash: _hidden, commandSigningSecret: _secret, ...publicDevice } = record;
  return {
    device: publicDevice,
    deviceToken: rawDeviceToken,
    commandSigningSecret: record.commandSigningSecret!,
    policy: getLabConnectionPolicy(),
    alreadyExisted: Boolean(existing)
  };
}

export function renameLabAgentDevice(
  deviceId: string,
  patch: { machineName?: string; labSeatLabel?: string; labName?: string; branchId?: string; branchName?: string },
  actor: { id: string; name: string; role: string }
): Omit<LabAgentRecord, 'deviceTokenHash'> | null {
  const h = loadHub();
  const dev = h.devices[deviceId];
  if (!dev) return null;
  if (patch.machineName && patch.machineName.trim()) dev.machineName = patch.machineName.trim();
  if (patch.labSeatLabel !== undefined) dev.labSeatLabel = patch.labSeatLabel.trim() || dev.machineName;
  if (patch.labName && patch.labName.trim()) dev.labName = patch.labName.trim();
  if (patch.branchId && patch.branchId.trim()) dev.branchId = patch.branchId.trim();
  if (patch.branchName !== undefined) dev.branchName = patch.branchName.trim();
  appendLabAudit({
    action: 'device_renamed',
    deviceId,
    branchId: dev.branchId,
    actorId: actor.id,
    actorName: actor.name,
    actorRole: actor.role,
    status: 'ok',
    details: `Updated device ${deviceId} -> ${dev.labSeatLabel || dev.machineName} (${dev.labName})`
  });
  persistHub(true);
  const { deviceTokenHash: _hidden, ...pub } = dev;
  return pub;
}

export function touchLabAgentSession(
  deviceId: string,
  session: {
    studentCode?: string | null;
    studentName?: string | null;
    studentPhoto?: string | null;
    sessionActive?: boolean;
  }
) {
  if (!deviceId) return;
  const h = loadHub();
  const dev = h.devices[deviceId];
  if (!dev || dev.status === 'revoked') return;
  dev.status = 'online';
  dev.lastHeartbeatAt = new Date().toISOString();
  if (session.studentCode !== undefined) dev.currentStudentCode = session.studentCode;
  if (session.studentName !== undefined) dev.currentStudentName = session.studentName;
  if (session.studentPhoto !== undefined) dev.currentStudentPhoto = session.studentPhoto;
  if (typeof session.sessionActive === 'boolean') dev.sessionActive = session.sessionActive;
  persistHub(true);
  persistLabAgentsHubToCloud(true).catch(() => {});
}

export function clearLabAgentStudents(opts?: {
  branchId?: string;
  keepCodes?: Set<string>;
  resetTs?: number;
  actor?: { id: string; name: string; role: string };
}): { clearedDeviceIds: string[]; clearedStudentCodes: string[] } {
  const h = loadHub();
  const resetTs = Number(opts?.resetTs || Date.now());
  const branchFilter = opts?.branchId && opts.branchId !== 'all' && opts.branchId !== 'global' ? opts.branchId.trim() : '';
  const keepCodes = opts?.keepCodes;
  const clearedDeviceIds: string[] = [];
  const clearedStudentCodes = new Set<string>();
  const now = Date.now();
  const devicesToSignOut: string[] = [];

  for (const dev of Object.values(h.devices)) {
    if (!dev || dev.status === 'revoked') continue;
    const roleNorm = normalizeDesktopAppRole(dev.appRole);
    if (roleNorm === 'nagah_tr') continue;
    if (branchFilter && dev.branchId && dev.branchId !== branchFilter) continue;

    const codeUpper = String(dev.currentStudentCode || '').trim().toUpperCase();
    if (keepCodes && keepCodes.size > 0 && codeUpper && keepCodes.has(codeUpper)) {
      continue;
    }

    if (codeUpper) clearedStudentCodes.add(codeUpper);
    if (codeUpper || dev.sessionActive) {
      clearedDeviceIds.push(dev.deviceId);
    }
    dev.lastClearedAt = resetTs;
    dev.lastClearedStudentCode = codeUpper || null;
    dev.lastLoginOverrideAt = undefined;
    dev.currentStudentCode = null;
    dev.currentStudentName = null;
    dev.currentStudentPhoto = null;
    dev.currentGroupId = null;
    dev.sessionActive = false;
    dev.sessionLocked = false;
    dev.focusLocked = false;
    dev.remoteControlActive = false;
    const lastMs = Date.parse(String(dev.lastHeartbeatAt || '0')) || 0;
    if (now - lastMs <= HEARTBEAT_ONLINE_WINDOW_MS) {
      devicesToSignOut.push(dev.deviceId);
    }
  }

  for (const dId of devicesToSignOut) {
    enqueueSignedLabCommand({
      deviceId: dId,
      type: 'remote_control_stop',
      payload: { reason: 'تم تفريغ المعمل وإيقاف مشاركة الشاشة بواسطة المدرب', resetTs },
      idempotencyKey: `reset_lab_stop_screen:${dId}:${resetTs}`,
      actor: opts?.actor || { id: 'admin', name: 'إدارة المعمل', role: 'admin' }
    });
    enqueueSignedLabCommand({
      deviceId: dId,
      type: 'sign_out_student',
      payload: { reason: 'تم تفريغ المعمل بواسطة المدرب', windowsLogoff: false, resetTs },
      idempotencyKey: `reset_lab:${dId}:${resetTs}`,
      actor: opts?.actor || { id: 'admin', name: 'إدارة المعمل', role: 'admin' }
    });
  }

  persistHub(true);
  persistLabAgentsHubToCloud(true).catch(() => {});
  return { clearedDeviceIds, clearedStudentCodes: Array.from(clearedStudentCodes) };
}

export function stopAllLabAgentScreens(opts?: {
  branchId?: string;
  actor?: { id: string; name: string; role: string };
}): string[] {
  const h = loadHub();
  const branchFilter = opts?.branchId && opts.branchId !== 'all' && opts.branchId !== 'global' ? opts.branchId.trim() : '';
  const now = Date.now();
  const stoppedDeviceIds: string[] = [];

  for (const dev of Object.values(h.devices)) {
    if (!dev || dev.status === 'revoked') continue;
    if (normalizeDesktopAppRole(dev.appRole) === 'nagah_tr') continue;
    if (branchFilter && dev.branchId && dev.branchId !== branchFilter) continue;

    dev.remoteControlActive = false;
    const lastMs = Date.parse(String(dev.lastHeartbeatAt || '0')) || 0;
    if (now - lastMs <= HEARTBEAT_ONLINE_WINDOW_MS) {
      stoppedDeviceIds.push(dev.deviceId);
      enqueueSignedLabCommand({
        deviceId: dev.deviceId,
        type: 'remote_control_stop',
        payload: { reason: 'تم إيقاف مشاركة الشاشة من لوحة المدرب', resetTs: now },
        idempotencyKey: `stop_screen:${dev.deviceId}:${now}`,
        actor: opts?.actor || { id: 'trainer', name: 'المدرب', role: 'trainer' }
      });
    }
  }

  if (stoppedDeviceIds.length > 0) {
    persistHub(true);
    persistLabAgentsHubToCloud(true).catch(() => {});
  }
  return stoppedDeviceIds;
}

export function clearLabAgentSeatForLogin(params: {
  deviceId?: string;
  machineName?: string;
  ipAddress?: string;
  newCode: string;
  newName?: string;
  newPhoto?: string;
  groupId?: string;
}): { matchedDeviceId: string | null; displacedCodes: string[] } {
  const h = loadHub();
  const newCodeUpper = String(params.newCode || '').trim().toUpperCase();
  const reqDevUpper = String(params.deviceId || '').trim().toUpperCase();
  const reqNameLower = String(params.machineName || '').trim().toLowerCase();
  const reqIp = String(params.ipAddress || '').trim();
  const displacedCodes = new Set<string>();
  const now = Date.now();
  const nowIso = new Date(now).toISOString();
  let matchedDev: LabAgentRecord | null = null;

  for (const dev of Object.values(h.devices)) {
    if (!dev || dev.status === 'revoked') continue;
    if (normalizeDesktopAppRole(dev.appRole) === 'nagah_tr') continue;
    const devIdUp = String(dev.deviceId || '').trim().toUpperCase();
    const devMacLower = String(dev.machineName || '').trim().toLowerCase();
    const devSeatLower = String(dev.labSeatLabel || '').trim().toLowerCase();
    const isSamePc = Boolean(
      (reqDevUpper && devIdUp === reqDevUpper) ||
        (reqNameLower && (devMacLower === reqNameLower || devSeatLower === reqNameLower)) ||
        (reqIp && dev.ipAddress && dev.ipAddress === reqIp && !reqDevUpper)
    );
    const curCodeUp = String(dev.currentStudentCode || '').trim().toUpperCase();
    if (isSamePc) {
      if (!matchedDev) matchedDev = dev;
      if (curCodeUp && curCodeUp !== newCodeUpper) {
        displacedCodes.add(curCodeUp);
      }
      dev.lastClearedAt = undefined;
      dev.lastClearedStudentCode = undefined;
      dev.lastLoginOverrideAt = now;
      dev.currentStudentCode = newCodeUpper;
      dev.currentStudentName = params.newName || newCodeUpper;
      dev.currentStudentPhoto = params.newPhoto || null;
      if (params.groupId !== undefined) dev.currentGroupId = params.groupId || null;
      dev.sessionActive = true;
      dev.status = 'online';
      dev.lastHeartbeatAt = nowIso;
    } else if (newCodeUpper && curCodeUp === newCodeUpper) {
      // Remove duplicate seat occupied elsewhere by this same student
      dev.currentStudentCode = null;
      dev.currentStudentName = null;
      dev.currentStudentPhoto = null;
      dev.currentGroupId = null;
      dev.sessionActive = false;
      dev.lastClearedAt = now;
      dev.lastClearedStudentCode = newCodeUpper;
    }
  }

  if (matchedDev || displacedCodes.size > 0) {
    persistHub(true);
    persistLabAgentsHubToCloud(true).catch(() => {});
  }
  return {
    matchedDeviceId: matchedDev?.deviceId || null,
    displacedCodes: Array.from(displacedCodes)
  };
}

export function authenticateLabAgentToken(deviceId: string, bearerToken: string): LabAgentRecord | null {
  const h = loadHub();
  const dev = h.devices[deviceId];
  if (!dev || dev.status === 'revoked') return null;
  const providedHash = hashDeviceToken(bearerToken);
  try {
    const a = Buffer.from(providedHash, 'utf8');
    const b = Buffer.from(dev.deviceTokenHash, 'utf8');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    return dev;
  } catch {
    return null;
  }
}

export function revokeLabAgentDevice(deviceId: string, actor: { id: string; name: string; role: string }): boolean {
  const h = loadHub();
  const dev = h.devices[deviceId];
  if (!dev) return false;
  dev.status = 'revoked';
  dev.revokedAt = new Date().toISOString();
  dev.deviceTokenHash = crypto.randomBytes(32).toString('hex'); // immediately invalidate old token
  appendLabAudit({
    action: 'device_revoked',
    deviceId,
    branchId: dev.branchId,
    actorId: actor.id,
    actorName: actor.name,
    actorRole: actor.role,
    status: 'ok',
    details: `Revoked & unregistered device ${dev.machineName}`
  });
  persistHub(true);
  return true;
}

export function deleteLabAgentDevice(deviceId: string, actor: { id: string; name: string; role: string }): boolean {
  const h = loadHub();
  const dev = h.devices[deviceId];
  if (!dev) return false;
  delete h.devices[deviceId];
  h.commands = h.commands.filter((c) => c.deviceId !== deviceId);
  h.deletedDeviceIds = Array.from(new Set([...(h.deletedDeviceIds || []), deviceId]));
  appendLabAudit({
    action: 'device_deleted',
    deviceId,
    branchId: dev.branchId,
    actorId: actor.id,
    actorName: actor.name,
    actorRole: actor.role,
    status: 'ok',
    details: `Permanently deleted device ${dev.machineName}`
  });
  persistHub(true);
  return true;
}

export function processLabAgentHeartbeat(
  deviceId: string,
  payload: {
    branchId?: string;
    ipAddress?: string;
    osVersion?: string;
    agentVersion?: string;
    appRole?: DesktopAppRole;
    connectionMode?: LabConnectionMode;
    activeServerUrl?: string;
    latencyMs?: number;
    cpuPercent?: number;
    memoryPercent?: number;
    diskFreeGb?: number;
    currentStudentCode?: string | null;
    currentStudentName?: string | null;
    currentStudentPhoto?: string | null;
    currentGroupId?: string | null;
    sessionActive?: boolean;
    sessionLocked?: boolean;
    focusLocked?: boolean;
    remoteControlActive?: boolean;
    updateStatus?: LabAgentRecord['updateStatus'];
    updatePhase?: UpdateRingPhase;
    downloadProgressPct?: number;
    stagedVersion?: string;
    rollbackReason?: string;
    updateMessage?: string;
    alerts?: string[];
  }
): {
  policy: LabConnectionPolicy;
  pendingCommands: SignedLabCommand[];
  releaseManifest: LabReleaseManifest;
  needsImmediateCloudSync: boolean;
} | null {
  const h = loadHub();
  const dev = h.devices[deviceId];
  if (!dev || dev.status === 'revoked') return null;
  if (payload.branchId && dev.branchId && payload.branchId !== dev.branchId) {
    return null;
  }

  const now = Date.now();
  const prevLastMs = Date.parse(String(dev.lastHeartbeatAt || '0')) || 0;
  const prevWasOffline = dev.status !== 'online' || now - prevLastMs > HEARTBEAT_ONLINE_WINDOW_MS;
  const prevStudent = dev.currentStudentCode || '';
  const nowIso = new Date(now).toISOString();
  dev.status = 'online';
  dev.lastHeartbeatAt = nowIso;
  if (payload.ipAddress) dev.ipAddress = payload.ipAddress;
  if (payload.osVersion) dev.osVersion = payload.osVersion;
  if (payload.agentVersion) dev.agentVersion = payload.agentVersion;
  if (payload.appRole) dev.appRole = payload.appRole;
  if (payload.connectionMode) dev.connectionMode = payload.connectionMode;
  if (payload.activeServerUrl) dev.activeServerUrl = payload.activeServerUrl;
  if (typeof payload.latencyMs === 'number') dev.latencyMs = payload.latencyMs;
  if (typeof payload.cpuPercent === 'number') dev.cpuPercent = payload.cpuPercent;
  if (typeof payload.memoryPercent === 'number') dev.memoryPercent = payload.memoryPercent;
  if (typeof payload.diskFreeGb === 'number') dev.diskFreeGb = payload.diskFreeGb;
  const incomingStudentUpper =
    payload.currentStudentCode !== undefined && payload.currentStudentCode !== null
      ? String(payload.currentStudentCode).trim().toUpperCase()
      : undefined;
  const recentlyClearedOld = Boolean(
    dev.lastClearedAt &&
      now - dev.lastClearedAt < 180_000 &&
      incomingStudentUpper &&
      dev.lastClearedStudentCode &&
      incomingStudentUpper === String(dev.lastClearedStudentCode).trim().toUpperCase()
  );
  const recentlySwappedStudent = Boolean(
    dev.lastLoginOverrideAt &&
      now - dev.lastLoginOverrideAt < 35_000 &&
      incomingStudentUpper &&
      dev.currentStudentCode &&
      incomingStudentUpper !== String(dev.currentStudentCode).trim().toUpperCase()
  );
  if (!recentlyClearedOld && !recentlySwappedStudent) {
    if (payload.currentStudentCode !== undefined) {
      dev.currentStudentCode = payload.currentStudentCode ? String(payload.currentStudentCode).trim().toUpperCase() : null;
      if (dev.currentStudentCode && dev.currentStudentCode !== dev.lastClearedStudentCode) {
        dev.lastClearedAt = undefined;
        dev.lastClearedStudentCode = undefined;
      }
    }
    if (payload.currentStudentName !== undefined) dev.currentStudentName = payload.currentStudentName;
    if (payload.currentStudentPhoto !== undefined) dev.currentStudentPhoto = payload.currentStudentPhoto;
    if (payload.currentGroupId !== undefined) dev.currentGroupId = payload.currentGroupId;
    if (typeof payload.sessionActive === 'boolean') dev.sessionActive = payload.sessionActive;
  } else {
    dev.sessionActive = Boolean(dev.currentStudentCode);
  }
  if (typeof payload.sessionLocked === 'boolean') dev.sessionLocked = payload.sessionLocked;
  if (typeof payload.focusLocked === 'boolean') dev.focusLocked = payload.focusLocked;
  if (typeof payload.remoteControlActive === 'boolean') {
    if (dev.lastClearedAt && now - dev.lastClearedAt < 25_000 && !dev.currentStudentCode) {
      dev.remoteControlActive = false;
    } else {
      dev.remoteControlActive = payload.remoteControlActive;
    }
  }
  if (payload.updateStatus) dev.updateStatus = payload.updateStatus;
  if (payload.updatePhase) dev.updatePhase = payload.updatePhase;
  if (typeof payload.downloadProgressPct === 'number') dev.downloadProgressPct = Math.max(0, Math.min(100, payload.downloadProgressPct));
  if (payload.stagedVersion !== undefined) dev.stagedVersion = payload.stagedVersion;
  if (payload.rollbackReason !== undefined) dev.rollbackReason = payload.rollbackReason;
  if (payload.updateMessage !== undefined) dev.updateMessage = payload.updateMessage;
  if (Array.isArray(payload.alerts)) dev.alerts = payload.alerts.slice(0, 10);

  // Expire stale queued commands & collect fresh queued commands for this device
  const pendingCommands: SignedLabCommand[] = [];
  let commandTransitioned = false;
  for (const cmd of h.commands) {
    if (cmd.deviceId !== deviceId) continue;
    if (cmd.status === 'queued' || cmd.status === 'dispatched') {
      if (new Date(cmd.expiresAt).getTime() < now) {
        cmd.status = 'expired';
        commandTransitioned = true;
        continue;
      }
      if (cmd.status === 'queued') {
        cmd.status = 'dispatched';
        cmd.dispatchedAt = nowIso;
        commandTransitioned = true;
      }
      pendingCommands.push(cmd);
    }
  }

  const studentChanged = prevStudent !== (dev.currentStudentCode || '');
  persistHub(prevWasOffline || studentChanged || commandTransitioned);
  return {
    policy: getLabConnectionPolicy(),
    pendingCommands,
    releaseManifest: getLabAgentReleaseManifest(dev.appRole || 'student'),
    needsImmediateCloudSync: Boolean(prevWasOffline || studentChanged || commandTransitioned)
  };
}

export function findLabAgentByStudentOrId(identifier: string): LabAgentRecord | null {
  const key = String(identifier || '').trim();
  if (!key) return null;
  const keyUpper = key.toUpperCase();
  const h = loadHub();
  if (h.devices[key] && h.devices[key].status !== 'revoked') {
    return h.devices[key];
  }
  return (
    Object.values(h.devices).find(
      (d) =>
        d.status !== 'revoked' &&
        (String(d.deviceId || '').toUpperCase() === keyUpper ||
          String(d.machineName || '').toUpperCase() === keyUpper ||
          (d.currentStudentCode && String(d.currentStudentCode).trim().toUpperCase() === keyUpper))
    ) || null
  );
}

export function enqueueSignedLabCommand(params: {
  deviceId: string;
  type: LabAgentCommandType;
  payload?: Record<string, any>;
  idempotencyKey?: string;
  actor: { id: string; name: string; role: string };
}): SignedLabCommand | { error: string } {
  const h = loadHub();
  const dev = h.devices[params.deviceId];
  if (!dev || dev.status === 'revoked') {
    return { error: 'Ø§Ù„Ø¬Ù‡Ø§Ø² ØºÙŠØ± Ù…Ø³Ø¬Ù„ Ø£Ùˆ ØªÙ… Ø¥Ù„ØºØ§Ø¡ ØªØ³Ø¬ÙŠÙ„Ù‡' };
  }

  const idempotencyKey =
    params.idempotencyKey ||
    `cmd:${params.deviceId}:${params.type}:${Math.floor(Date.now() / 3000)}`;
  const existing = h.commands.find(
    (c) => c.idempotencyKey === idempotencyKey && c.status !== 'expired'
  );
  if (existing) return existing;

  const now = Date.now();
  const nonce = crypto.randomBytes(12).toString('hex');
  const commandId = `labcmd-${now}-${crypto.randomBytes(3).toString('hex')}`;
  const issuedAt = new Date(now).toISOString();
  const expiresAt = new Date(now + COMMAND_TTL_MS).toISOString();
  const cmdPayload = params.payload || {};

  const signingSecret = dev.commandSigningSecret || deriveDeviceCommandKey(params.deviceId);
  const signature = signLabPayload(
    {
      commandId,
      deviceId: params.deviceId,
      type: params.type,
      payload: cmdPayload,
      nonce,
      issuedAt,
      expiresAt,
      issuedById: params.actor.id
    },
    signingSecret
  );

  const cmd: SignedLabCommand = {
    commandId,
    idempotencyKey,
    deviceId: params.deviceId,
    branchId: dev.branchId,
    labName: dev.labName,
    type: params.type,
    payload: cmdPayload,
    nonce,
    issuedAt,
    expiresAt,
    issuedById: params.actor.id,
    issuedByName: params.actor.name,
    issuedByRole: params.actor.role,
    signature,
    status: 'queued'
  };

  h.commands.unshift(cmd);
  if (h.commands.length > 400) h.commands = h.commands.slice(0, 400);
  dev.lastCommandId = commandId;
  dev.lastCommandType = params.type;
  dev.lastCommandStatus = 'queued';
  dev.lastCommandAt = issuedAt;

  appendLabAudit({
    action: `command_queued:${params.type}`,
    deviceId: params.deviceId,
    branchId: dev.branchId,
    actorId: params.actor.id,
    actorName: params.actor.name,
    actorRole: params.actor.role,
    status: 'ok',
    details: `Queued signed command ${params.type} (${commandId})`
  });

  return cmd;
}

export function acknowledgeLabCommandExecution(
  deviceId: string,
  commandId: string,
  ack: {
    nonce?: string;
    status: 'executed' | 'failed' | 'rejected';
    exitCode?: number;
    resultMessage?: string;
    diagnostics?: Record<string, any>;
  }
): SignedLabCommand | { error: string } {
  const h = loadHub();
  const cmd = h.commands.find((c) => c.commandId === commandId && c.deviceId === deviceId);
  if (!cmd) return { error: 'Ø§Ù„Ø£Ù…Ø± ØºÙŠØ± Ù…ÙˆØ¬ÙˆØ¯ Ù„Ù‡Ø°Ø§ Ø§Ù„Ø¬Ù‡Ø§Ø²' };
  if (cmd.status === 'executed' || cmd.status === 'failed' || cmd.status === 'rejected') {
    return cmd; // Idempotent ACK â€” prevent replay
  }
  if (ack.nonce && ack.nonce !== cmd.nonce) {
    return { error: 'Nonce ØºÙŠØ± Ù…Ø·Ø§Ø¨Ù‚ â€” ØªÙ… Ø±ÙØ¶ Ø§Ù„ØªØ£ÙƒÙŠØ¯ Ù„Ù…Ù†Ø¹ Replay Attack' };
  }

  const nowIso = new Date().toISOString();
  cmd.status = ack.status;
  cmd.executedAt = nowIso;
  cmd.exitCode = typeof ack.exitCode === 'number' ? ack.exitCode : ack.status === 'executed' ? 0 : 1;
  cmd.resultMessage = String(ack.resultMessage || '').slice(0, 500);
  if (ack.diagnostics) cmd.diagnostics = ack.diagnostics;

  const dev = h.devices[deviceId];
  if (dev) {
    dev.lastCommandId = commandId;
    dev.lastCommandType = cmd.type;
    dev.lastCommandStatus = ack.status;
    dev.lastCommandAt = nowIso;
    if (ack.status === 'executed') {
      if (cmd.type === 'lock_session') dev.sessionLocked = true;
      if (cmd.type === 'unlock_session') dev.sessionLocked = false;
      if (cmd.type === 'focus_lock') dev.focusLocked = true;
      if (cmd.type === 'focus_unlock') dev.focusLocked = false;
      if (cmd.type === 'remote_control_start') dev.remoteControlActive = true;
      if (cmd.type === 'remote_control_stop') dev.remoteControlActive = false;
      if (cmd.type === 'end_session' || cmd.type === 'sign_out_student') {
        dev.sessionActive = false;
        dev.focusLocked = false;
        dev.remoteControlActive = false;
        dev.currentStudentCode = null;
        dev.currentStudentName = null;
      }
      if (cmd.type === 'trigger_update') {
        dev.updateStatus = 'downloading';
        dev.updatePhase = 'downloading';
      }
    }
  }

  appendLabAudit({
    action: `command_ack:${cmd.type}`,
    deviceId,
    branchId: dev?.branchId,
    actorId: deviceId,
    actorName: dev?.machineName || deviceId,
    actorRole: 'windows_agent',
    status: ack.status === 'executed' ? 'ok' : 'failed',
    details: `Command ${commandId} -> ${ack.status} (exit=${cmd.exitCode}): ${cmd.resultMessage || 'OK'}`
  });

  return cmd;
}

export function listLabAgentsSummary(branchFilter?: string) {
  const h = loadHub();
  const now = Date.now();
  const devices = Object.values(h.devices)
    .filter((d) => !branchFilter || branchFilter === 'all' || d.branchId === branchFilter)
    .map((d) => {
      const lastMs = new Date(d.lastHeartbeatAt).getTime();
      const computedStatus =
        d.status === 'revoked'
          ? 'revoked'
          : Number.isFinite(lastMs) && now - lastMs <= HEARTBEAT_ONLINE_WINDOW_MS
          ? 'online'
          : 'offline';
      const { deviceTokenHash: _hidden, ...pub } = d;
      return { ...pub, status: computedStatus };
    });

  return {
    policy: getLabConnectionPolicy(),
    manifest: getLabAgentReleaseManifest('nagah_lab'),
    manifests: getAllDesktopReleaseManifests(),
    devices,
    recentCommands: h.commands
      .filter((c) => !branchFilter || branchFilter === 'all' || c.branchId === branchFilter)
      .slice(0, 80),
    auditLogs: h.auditLogs
      .filter((a) => !branchFilter || branchFilter === 'all' || a.branchId === branchFilter)
      .slice(0, 100)
  };
}

function readPackageVersionSafe(relPath: string, fallback: string): string {
  try {
    const abs = path.join(process.cwd(), relPath);
    if (fs.existsSync(abs)) {
      const pkg = JSON.parse(fs.readFileSync(abs, 'utf-8'));
      if (pkg?.version) return String(pkg.version);
    }
  } catch {}
  return fallback;
}

const CANONICAL_APP_DEFS: Record<
  CanonicalDesktopApp,
  {
    product: string;
    productAr: string;
    subtitleAr: string;
    shortcutName: string;
    triggerLocation: string;
    filePrefix: string;
    legacyPrefixes: string[];
    packageJsonRel: string;
    defaultVersion: string;
    notesAr: string[];
    notesEn: string[];
    components: string[];
  }
> = {
  nagah: {
    product: 'Nagah',
    productAr: 'Ù†Ø¬Ø§Ø­',
    subtitleAr: 'ØªØ·Ø¨ÙŠÙ‚ Ø§Ù„Ø¥Ø¯Ø§Ø±Ø© Ø§Ù„ÙƒØ§Ù…Ù„ Ù„Ù„ÙˆÙŠÙ†Ø¯ÙˆØ² â€” Ø¥Ø¯Ø§Ø±Ø© Ø§Ù„ÙØ±ÙˆØ¹ ÙˆØ§Ù„Ù…Ø§Ù„ÙŠØ© ÙˆØ³ÙŠØ±ÙØ± Ø§Ù„Ù…Ø¹Ù…Ù„ Ø§Ù„Ù…Ø­Ù„ÙŠ LAN ÙˆØ§Ù„Ø³Ø­Ø§Ø¨Ø©',
    shortcutName: 'Ø§Ù„Ù†Ø¬Ø§Ø­ Ù„Ù„ØªØ¯Ø±ÙŠØ¨ ÙˆØ§Ù„Ø§Ø³ØªØ´Ø§Ø±Ø§Øª',
    triggerLocation: 'Ø´Ø¹Ø§Ø± ØµÙØ­Ø© ØªØ³Ø¬ÙŠÙ„ Ø¯Ø®ÙˆÙ„ Ø§Ù„Ø¥Ø¯Ø§Ø±Ø© (5 Ø¶ØºØ·Ø§Øª Ù…ØªØªØ§Ù„ÙŠØ© Ø¨Ø¹Ø¯ Ø¥Ø¯Ø®Ø§Ù„ Ø±Ù…Ø² Ø§Ù„Ø¥Ø¯Ø§Ø±Ø©)',
    filePrefix: 'Nagah-Setup',
    legacyPrefixes: ['Nagah-Admin-Desktop-Setup'],
    packageJsonRel: 'desktop/package.json',
    defaultVersion: '1.2.0',
    notesAr: [
      'Ù„ÙˆØ­Ø© Ø§Ù„Ø¥Ø¯Ø§Ø±Ø© Ø§Ù„ÙƒØ§Ù…Ù„Ø© Ù…Ø¹ Ø£ÙˆØ¶Ø§Ø¹ Ø§Ù„ØªØ´ØºÙŠÙ„ Ø§Ù„Ù…Ø­Ù„ÙŠ LAN ÙˆØ§Ù„Ø³Ø­Ø§Ø¨ÙŠ ÙˆØ§Ù„Ù…Ø²Ø¯ÙˆØ¬ Hybrid',
      'Ø­ÙØ¸ Ù‚ÙˆØ§Ø¹Ø¯ Ø§Ù„Ø¨ÙŠØ§Ù†Ø§Øª ÙˆØ§Ù„Ø¨ÙŠØ§Ù†Ø§Øª Ø§Ù„Ù…Ø­Ù„ÙŠØ© ÙÙŠ Ù…Ø¬Ù„Ø¯ Ø§Ù„Ù…Ø³ØªØ®Ø¯Ù… Ø§Ù„Ø¯Ø§Ø¦Ù… Ù…Ø¹ Ù†Ø³Ø®Ø© Ø§Ø­ØªÙŠØ§Ø·ÙŠØ© Ù‚Ø¨Ù„ Ø§Ù„ØªØ­Ø¯ÙŠØ«',
      'ØªØ´ØºÙŠÙ„ ÙˆØ¥Ø¯Ø§Ø±Ø© Ø¨ÙˆØ§Ø¨Ø§Øª Ø§Ù„ÙØ±ÙˆØ¹ ÙˆØ³ÙŠØ±ÙØ± Ø§Ù„Ù…Ø¹Ù…Ù„ Ø§Ù„Ù…Ø­Ù„ÙŠ ÙˆÙ…ØªØ§Ø¨Ø¹Ø© Ø£Ø³Ø·ÙˆÙ„ Ø§Ù„Ø£Ø¬Ù‡Ø²Ø© ÙˆØ§Ù„ØªØ­Ø¯ÙŠØ«Ø§Øª'
    ],
    notesEn: [
      'Full Nagah Admin desktop app with Local LAN, Cloud, and Hybrid DUAL modes',
      'Preserves userData/nagah-data across updates with pre-update config snapshot backup',
      'Central governance, finance oversight, fleet updates, and branch relay controls'
    ],
    components: [
      'Nagah Admin Console (Local / Cloud / Dual)',
      'Embedded Express LAN Server & Backup Engine',
      'Fleet Update & Remote Branch Relay Control',
      'Electron AutoUpdater (GitHub Releases + Rollback Snapshot)'
    ]
  },
  nagah_lab: {
    product: 'Nagah Lab',
    productAr: 'Ù†Ø¬Ø§Ø­ Ù„Ø§Ø¨',
    subtitleAr: 'ØªØ·Ø¨ÙŠÙ‚ Ø§Ù„Ù…Ø¹Ù…Ù„ ÙˆØ£Ø¬Ù‡Ø²Ø© Ø§Ù„Ø·Ù„Ø§Ø¨ â€” Ø§Ù„Ø±Ø¨Ø· Ø¨Ø§Ù„ÙØ±Ø¹ ÙˆØ§Ù„Ù…Ø¹Ù…Ù„ ÙˆØ§Ù„ÙˆØ¶Ø¹ Ø§Ù„Ù…Ø­Ù„ÙŠ ÙˆÙ…Ø³Ø§Ø­Ø© Ø§Ù„Ø¹Ù…Ù„ ÙˆØ§Ù„ØªØ­Ø¯ÙŠØ« Ø§Ù„Ø¢Ù…Ù†',
    shortcutName: 'Ù†Ø¬Ø§Ø­ Ù„Ø§Ø¨',
    triggerLocation: 'Ø´Ø¹Ø§Ø± Ø¨ÙˆØ§Ø¨Ø© Ø§Ù„Ù…Ø¹Ù…Ù„ ÙˆØ§Ù„Ø·Ù„Ø§Ø¨ (/lab)',
    filePrefix: 'Nagah-Lab-Setup',
    legacyPrefixes: ['Nagah-Student-Companion-Setup', 'Nagah-Lab-Agent-Setup'],
    packageJsonRel: 'windows-lab-agent/package.json',
    defaultVersion: '1.4.0',
    notesAr: [
      'Ø´Ø§Ø´Ø© Ø·Ø§Ù„Ø¨ Ù…Ø®ØµØµØ© Ù„Ù„Ù…Ø¹Ù…Ù„ Ù…Ø¹ Ø¯Ø¹Ù… Ø§Ù„ÙƒÙˆØ¯ Ø§Ù„Ø¹Ø§Ø¯ÙŠ ÙˆÙƒÙˆØ¯ Ø§Ù„Ù…Ø­Ø§Ø¶Ø±Ø© Ø§Ù„ÙˆØ§Ø­Ø¯Ø© ÙˆØ­Ø³Ø§Ø¨ Ø§Ù„Ø·Ø§Ù„Ø¨ Ø§Ù„Ù…Ø¤Ù‚Øª',
      'Ù…Ø²Ø§Ù…Ù†Ø© Ø°ÙƒÙŠØ© Ù„Ù„Ù…Ù†Ø§Ù‡Ø¬ ÙˆØ§Ù„ØªØ¯Ø±ÙŠØ¨Ø§Øª ÙˆØ§Ù„ØªØ³Ù„ÙŠÙ…Ø§Øª Ù…Ø¹ Ø¹Ù…Ù„ Ø¨Ø¯ÙˆÙ† Ø¥Ù†ØªØ±Ù†Øª Ø¯Ø§Ø®Ù„ Ø§Ù„Ø´Ø¨ÙƒØ© Ø§Ù„Ù…Ø­Ù„ÙŠØ©',
      'Ø¨Ø« Ø´Ø§Ø´Ø© Ø§Ù„Ù…Ø¯Ø±Ø¨ØŒ Ø¥Ø±Ø³Ø§Ù„ ÙˆØ§Ø³ØªÙ„Ø§Ù… Ø§Ù„Ù…Ù„ÙØ§ØªØŒ Ù‚ÙÙ„ Ø§Ù„ØªØ±ÙƒÙŠØ²ØŒ ÙˆØªØ­Ø¯ÙŠØ« ØªÙ„Ù‚Ø§Ø¦ÙŠ ØµØ§Ù…Øª Ù‚Ø§Ø¨Ù„ Ù„Ù„Ø§Ø³ØªÙƒÙ…Ø§Ù„ ÙˆØ§Ù„ØªØ±Ø§Ø¬Ø¹'
    ],
    notesEn: [
      'Dedicated Student & Lab Desktop shell with branch/seat binding and session login',
      'Offline-ready local workspace (Nagah/), lesson packs, and safe LAN/Cloud sync',
      'Screen broadcast, file distribution/collection, focus lock, and SHA-256 auto-update'
    ],
    components: [
      'NagahLabService (Background IPC â€” Never closes student files on stop)',
      'Nagah Lab Student Shell + Focus Lock & Broadcast Viewer',
      'Nagah Local Workspace (Nagah/) & Offline Sync Queue',
      'NagahUpdateManager (Resumable SHA-256 + Rollback)'
    ]
  },
  nagah_tr: {
    product: 'Nagah TR',
    productAr: 'Ù†Ø¬Ø§Ø­ TR',
    subtitleAr: 'ØªØ·Ø¨ÙŠÙ‚ Ø§Ù„Ù…Ø¯Ø±Ø¨ ÙˆØ§Ù„Ù…Ø­Ø§Ø³Ø¨ Ø§Ù„Ù…ÙˆØ­Ø¯ â€” Ø¹Ø²Ù„ ØµÙ„Ø§Ø­ÙŠØ§Øª ØµØ§Ø±Ù… Ù…Ù† Ø§Ù„Ø®Ø§Ø¯Ù… (Ù…Ø¯Ø±Ø¨ Â· Ù…Ø­Ø§Ø³Ø¨ Â· ØµÙ„Ø§Ø­ÙŠØ© Ù…Ø²Ø¯ÙˆØ¬Ø©)',
    shortcutName: 'Ù†Ø¬Ø§Ø­ TR',
    triggerLocation: 'Ø´Ø¹Ø§Ø± Ø¨ÙˆØ§Ø¨Ø© Ø§Ù„Ù…Ø¯Ø±Ø¨ÙŠÙ† ÙˆØ§Ù„Ù…Ø­Ø§Ø³Ø¨ÙŠÙ†',
    filePrefix: 'Nagah-TR-Setup',
    legacyPrefixes: ['Nagah-Teacher-Companion-Setup', 'Nagah-Accountant-Desktop-Setup'],
    packageJsonRel: 'windows-lab-agent/package.json',
    defaultVersion: '1.4.0',
    notesAr: [
      'ØªØ·Ø¨ÙŠÙ‚ ÙˆÙŠÙ†Ø¯ÙˆØ² ÙˆØ§Ø­Ø¯ ÙŠØ¬Ù…Ø¹ Ø£Ø¯ÙˆØ§Øª Ø§Ù„Ù…Ø¯Ø±Ø¨ ÙˆØ§Ù„Ù…Ø­Ø§Ø³Ø¨ Ù…Ø¹ ØªØ­Ù‚Ù‘Ù‚ ØµÙ„Ø§Ø­ÙŠØ§Øª ØµØ§Ø±Ù… Ù…Ù† Ø§Ù„Ø³ÙŠØ±ÙØ±',
      'Ø´Ø±ÙŠØ· Ø£Ø¯ÙˆØ§Øª Ø§Ù„Ù…Ø¹Ù„Ù… Ø§Ù„Ø¹Ø§Ø¦Ù… + Ø¥Ø¯Ø§Ø±Ø© Ø§Ù„Ù…Ø¹Ù…Ù„ ÙˆØ§Ù„Ø¯Ø±Ø¬Ø§Øª ÙˆØ§Ù„ÙˆØ§Ø¬Ø¨Ø§Øª ÙˆØ§Ù„Ø­ØµØµ Ø§Ù„ØªÙØ§Ø¹Ù„ÙŠØ©',
      'ØªØ¨ÙˆÙŠØ¨ Ø§Ù„Ù…Ø­Ø§Ø³Ø¨ Ø§Ù„Ù…Ø¹Ø²ÙˆÙ„ Ù„Ù„ØªØ­ØµÙŠÙ„ ÙˆØ§Ù„Ø¥ÙŠØµØ§Ù„Ø§Øª ÙˆØ§Ù„Ù…ØªØ£Ø®Ø±Ø§Øª ÙˆØ§Ù„Ù…ØµØ±ÙˆÙØ§Øª ÙˆØªÙ‚Ø§Ø±ÙŠØ± Ø§Ù„ÙØ±Ø¹'
    ],
    notesEn: [
      'Unified Trainer & Accountant Windows app with server-enforced RBAC boundary',
      'Floating Teaching Tools, Lab control, interactive sessions, grades & homework review',
      'Strict Finance & Receipt Ledger module for accountant / dual-permission users'
    ],
    components: [
      'Unified Role Router (Trainer / Accountant / Dual via Server Token)',
      'FloatingTeachingToolsOverlay + Live Lab Control Grid',
      'Finance, Collection & Receipt Audit Workspace (Ù…Ø­Ø§Ø³Ø¨)',
      'NagahUpdateManager (Resumable SHA-256 + Rollback)'
    ]
  }
};

function buildBaseCanonicalManifest(canonicalApp: CanonicalDesktopApp, versionOverride?: string): LabReleaseManifest {
  const def = CANONICAL_APP_DEFS[canonicalApp];
  const version = versionOverride || readPackageVersionSafe(def.packageJsonRel, def.defaultVersion);
  const fileName = `${def.filePrefix}-${version}.exe`;
  const hub = loadHub();
  return {
    canonicalApp,
    appRole: canonicalApp,
    product: def.product,
    productAr: def.productAr,
    subtitleAr: def.subtitleAr,
    shortcutName: def.shortcutName,
    triggerLocation: def.triggerLocation,
    channel: hub.policy.releaseChannel || 'stable',
    version,
    minCompatibleVersion: '1.0.0',
    packageType: 'nsis-exe',
    fileName,
    downloadUrl: `https://github.com/m-bkeet/Nagah/releases/latest/download/${fileName}`,
    releasePageUrl: 'https://github.com/m-bkeet/Nagah/releases',
    sha256: 'PENDING_GITHUB_RELEASE_BUILD',
    sizeBytes: 0,
    signatureAlgorithm: 'SHA-256 + GitHub Release Attestation',
    signatureStatus: 'unsigned-local-manifest',
    releasedAt: new Date().toISOString(),
    hasPublishedAsset: false,
    releaseSource: 'configured_fallback',
    notesAr: def.notesAr,
    notesEn: def.notesEn,
    components: def.components
  };
}

export function getAllDesktopReleaseManifests(): Record<CanonicalDesktopApp, LabReleaseManifest> {
  const multiManifestPath = path.join(process.cwd(), 'public', 'downloads', 'nagah-apps-manifest.json');
  const result: Record<CanonicalDesktopApp, LabReleaseManifest> = {
    nagah: buildBaseCanonicalManifest('nagah'),
    nagah_lab: buildBaseCanonicalManifest('nagah_lab'),
    nagah_tr: buildBaseCanonicalManifest('nagah_tr')
  };

  try {
    if (fs.existsSync(multiManifestPath)) {
      const parsed = JSON.parse(fs.readFileSync(multiManifestPath, 'utf-8'));
      const rawApps = parsed?.apps || {};
      (['nagah', 'nagah_lab', 'nagah_tr'] as CanonicalDesktopApp[]).forEach((key) => {
        const candidate =
          rawApps[key] ||
          (key === 'nagah' ? rawApps.admin : key === 'nagah_lab' ? rawApps.student : rawApps.teacher);
        if (candidate && typeof candidate === 'object') {
          result[key] = {
            ...result[key],
            ...candidate,
            canonicalApp: key,
            appRole: key,
            releaseSource: 'local_manifest'
          };
        }
      });
    }
  } catch {}

  return result;
}

export function getLabAgentReleaseManifest(appRole: DesktopAppRole = 'nagah_lab'): LabReleaseManifest {
  const canonical = normalizeDesktopAppRole(appRole);
  const all = getAllDesktopReleaseManifests();
  return all[canonical] || all.nagah_lab;
}

interface GitHubReleaseCache {
  fetchedAtMs: number;
  apps: Record<CanonicalDesktopApp, LabReleaseManifest>;
  githubSynced: boolean;
  error?: string;
  latestReleaseTag?: string;
}

let githubReleaseCache: GitHubReleaseCache | null = null;
const GITHUB_RELEASES_CACHE_TTL_MS = 2 * 60 * 1000;

function extractVersionFromAssetName(name: string, prefixes: string[]): string | null {
  for (const prefix of prefixes) {
    const escaped = prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`^${escaped}-([0-9]+\\.[0-9]+\\.[0-9]+(?:[-.][A-Za-z0-9.]+)?)\\.exe$`, 'i');
    const match = name.match(re);
    if (match?.[1]) return match[1];
  }
  return null;
}

export async function getLiveDesktopReleaseManifests(forceRefresh = false): Promise<{
  apps: Record<CanonicalDesktopApp, LabReleaseManifest>;
  aliases: Record<string, LabReleaseManifest>;
  githubSynced: boolean;
  checkedAt: string;
  latestReleaseTag?: string;
  error?: string;
}> {
  const now = Date.now();
  if (!forceRefresh && githubReleaseCache && now - githubReleaseCache.fetchedAtMs < GITHUB_RELEASES_CACHE_TTL_MS) {
    const a = githubReleaseCache.apps;
    return {
      apps: a,
      aliases: {
        admin: a.nagah,
        student: a.nagah_lab,
        lab: a.nagah_lab,
        teacher: a.nagah_tr,
        trainer: a.nagah_tr,
        accountant: a.nagah_tr,
        tr: a.nagah_tr
      },
      githubSynced: githubReleaseCache.githubSynced,
      checkedAt: new Date(githubReleaseCache.fetchedAtMs).toISOString(),
      latestReleaseTag: githubReleaseCache.latestReleaseTag,
      error: githubReleaseCache.error
    };
  }

  const base = getAllDesktopReleaseManifests();
  const repoOwner = process.env.NAGAH_GITHUB_OWNER || 'm-bkeet';
  const repoName = process.env.NAGAH_GITHUB_REPO || 'Nagah';
  let githubSynced = false;
  let errorMsg: string | undefined;
  let latestReleaseTag: string | undefined;

  try {
    const headers: Record<string, string> = {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'Nagah-Platform-ReleaseResolver'
    };
    const ghToken = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
    if (ghToken) {
      headers.Authorization = `Bearer ${ghToken}`;
    }

    const resp = await fetch(`https://api.github.com/repos/${repoOwner}/${repoName}/releases?per_page=15`, {
      headers,
      signal: AbortSignal.timeout(4500)
    });

    if (!resp.ok) {
      throw new Error(`GitHub API HTTP ${resp.status}`);
    }

    const releases = (await resp.json()) as any[];
    if (Array.isArray(releases)) {
      githubSynced = true;
      const nonDraft = releases.filter((r) => r && !r.draft);
      latestReleaseTag = nonDraft[0]?.tag_name;

      // Collect optional SHA-256 sums from any attached SHA256SUMS.txt or nagah-apps-manifest.json
      const shaMap: Record<string, string> = {};
      const manifestAsset = nonDraft
        .flatMap((r) => (Array.isArray(r.assets) ? r.assets : []))
        .find((a) => String(a?.name || '').toLowerCase() === 'nagah-apps-manifest.json');
      if (manifestAsset?.browser_download_url) {
        try {
          const mRes = await fetch(manifestAsset.browser_download_url, {
            headers: { 'User-Agent': 'Nagah-Platform-ReleaseResolver' },
            signal: AbortSignal.timeout(3000)
          });
          if (mRes.ok) {
            const mJson = await mRes.json();
            const mApps = mJson?.apps || {};
            Object.values(mApps).forEach((entry: any) => {
              if (entry?.fileName && entry?.sha256) {
                shaMap[String(entry.fileName).toLowerCase()] = String(entry.sha256).toLowerCase();
              }
            });
          }
        } catch {}
      }

      const shaAsset = nonDraft
        .flatMap((r) => (Array.isArray(r.assets) ? r.assets : []))
        .find((a) => String(a?.name || '').toLowerCase() === 'sha256sums.txt');
      if (shaAsset?.browser_download_url) {
        try {
          const sRes = await fetch(shaAsset.browser_download_url, {
            headers: { 'User-Agent': 'Nagah-Platform-ReleaseResolver' },
            signal: AbortSignal.timeout(3000)
          });
          if (sRes.ok) {
            const txt = await sRes.text();
            txt.split(/\r?\n/).forEach((line) => {
              const m = line.trim().match(/^([a-fA-F0-9]{64})\s+\*?(.+)$/);
              if (m) shaMap[m[2].trim().toLowerCase()] = m[1].toLowerCase();
            });
          }
        } catch {}
      }

      (['nagah', 'nagah_lab', 'nagah_tr'] as CanonicalDesktopApp[]).forEach((appKey) => {
        const def = CANONICAL_APP_DEFS[appKey];
        const prefixes = [def.filePrefix, ...def.legacyPrefixes];

        for (const rel of nonDraft) {
          const assets = Array.isArray(rel.assets) ? rel.assets : [];
          // Strictly avoid matching Nagah-Lab-Setup or Nagah-TR-Setup as Nagah-Setup
          const matchedAsset = assets.find((asset: any) => {
            const n = String(asset?.name || '');
            if (appKey === 'nagah' && /^Nagah-(Lab|TR|Student|Teacher|Accountant)-/i.test(n)) {
              return false;
            }
            return Boolean(extractVersionFromAssetName(n, prefixes));
          });

          if (matchedAsset) {
            const fileName = String(matchedAsset.name);
            const resolvedVer = extractVersionFromAssetName(fileName, prefixes) || String(rel.tag_name || '').replace(/^[^0-9]*/, '') || base[appKey].version;
            const sha =
              shaMap[fileName.toLowerCase()] ||
              (typeof matchedAsset.digest === 'string' && matchedAsset.digest.startsWith('sha256:')
                ? matchedAsset.digest.slice(7)
                : base[appKey].sha256);

            base[appKey] = {
              ...base[appKey],
              canonicalApp: appKey,
              appRole: appKey,
              channel: rel.prerelease ? 'testing' : 'stable',
              version: resolvedVer,
              fileName,
              downloadUrl: String(matchedAsset.browser_download_url),
              releasePageUrl: String(rel.html_url || base[appKey].releasePageUrl),
              sha256: sha,
              sizeBytes: Number(matchedAsset.size) || 0,
              releasedAt: String(rel.published_at || matchedAsset.updated_at || base[appKey].releasedAt),
              hasPublishedAsset: true,
              releaseSource: 'github_releases_api',
              releaseNotes: typeof rel.body === 'string' ? rel.body.slice(0, 1200) : undefined,
              signatureStatus: sha && !sha.includes('PENDING') && !sha.includes('GENERATED')
                ? 'github-release-sha256-verified'
                : base[appKey].signatureStatus
            };
            break;
          }
        }
      });
    }
  } catch (err: any) {
    errorMsg = err?.message || 'GitHub Releases API unreachable';
  }

  githubReleaseCache = {
    fetchedAtMs: now,
    apps: base,
    githubSynced,
    error: errorMsg,
    latestReleaseTag
  };

  return {
    apps: base,
    aliases: {
      admin: base.nagah,
      student: base.nagah_lab,
      lab: base.nagah_lab,
      teacher: base.nagah_tr,
      trainer: base.nagah_tr,
      accountant: base.nagah_tr,
      tr: base.nagah_tr
    },
    githubSynced,
    checkedAt: new Date(now).toISOString(),
    latestReleaseTag,
    error: errorMsg
  };
}

