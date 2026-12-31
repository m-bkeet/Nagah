import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

export type SyncEntityType = 'payment' | 'expense' | 'grade' | 'exam' | 'submission' | 'homework' | 'attendance' | 'trainee' | 'operation';
export type SyncOrigin = 'LOCAL' | 'CLOUD' | 'HOME' | 'LAB';
export type CanonicalSyncStatus = 'local_only' | 'pending' | 'uploading' | 'synced' | 'failed' | 'conflict';

export interface BranchSecurityProfile {
  branchId: string;
  branchName: string;
  labIds: string[];
  branchKeyHash: string;
  branchKeyHint: string;
  strictBranchKeyRequired: boolean;
  connectionMode: 'local' | 'cloud' | 'dual';
  localServerUrl: string;
  cloudServerUrl: string;
  allowedLanCidrs: string[];
  localFolderRoot: string;
  syncPolicy: {
    localFirst: boolean;
    autoCloudBackup: boolean;
    lanTransfersExcludeFromQuota: boolean;
    conflictStrategy: 'per_entity_safe';
  };
  createdAt: string;
  updatedAt: string;
  rotatedAt?: string;
}

export interface RemoteBranchGatewaySession {
  sessionId: string;
  branchId: string;
  branchName?: string;
  labId?: string;
  targetDeviceId?: string;
  adminId: string;
  adminName: string;
  adminRole: string;
  accessType: 'relay_tunnel';
  status: 'active' | 'closed' | 'expired';
  startedAt: string;
  lastActivityAt: string;
  endedAt?: string;
  expiresAt: string;
  actionsCount: number;
  notes?: string;
}

export type TemporaryAccessRole = 'student' | 'parent' | 'trainer' | 'accountant' | 'temp_lab_user';
export type TemporaryPassMode = 'standard_trial' | 'one_lecture' | 'temp_pc';

export interface ExpiringTestAccessAccount {
  id: string;
  code: string;
  label: string;
  roleType: TemporaryAccessRole;
  passMode: TemporaryPassMode;
  branchId: string;
  branchName?: string;
  labName?: string;
  groupId?: string;
  groupName?: string;
  courseId?: string;
  lectureId?: string;
  lectureTitle?: string;
  allowedApps?: string[];
  allowedFeatures?: string[];
  requireAdminApproval?: boolean;
  approvalStatus: 'approved' | 'pending' | 'rejected';
  approvedByName?: string;
  approvedAt?: string;
  singleUse?: boolean;
  singleSession?: boolean;
  maxUses?: number;
  activeSessionId?: string | null;
  codeOnlyEntry?: boolean;
  visitorName?: string;
  visitorPhone?: string;
  linkedStudentId?: string;
  trainerSharePercentage?: number; // Custom guest trainer share % (defaults to 40% for trainer role)
  promotedStudentCode?: string;
  promotedAt?: string;
  isSandbox: boolean;
  createdById: string;
  createdByName: string;
  createdAt: string;
  expiresAt: string;
  revokedAt?: string;
  disabledAt?: string;
  status: 'active' | 'disabled' | 'revoked' | 'expired' | 'pending_approval' | 'promoted';
  usageCount: number;
  lastUsedAt?: string;
  checkInAt?: string;
  checkOutAt?: string;
  deviceHistory?: Array<{
    deviceId: string;
    deviceName?: string;
    ipAddress?: string;
    enteredAt: string;
    checkedOutAt?: string;
    visitorName?: string;
    visitorPhone?: string;
  }>;
  lectureAttendanceLoggedAt?: string;
  notes?: string;
}

export interface SandboxActivityLog {
  id: string;
  testAccessCode: string;
  roleType?: TemporaryAccessRole;
  passMode?: TemporaryPassMode;
  branchId: string;
  action: string;
  details: Record<string, any>;
  timestamp: string;
}

export interface CanonicalSyncRecord {
  operationId: string;
  idempotencyKey: string;
  userId: string;
  deviceId: string;
  branchId: string;
  entityType: SyncEntityType;
  origin: SyncOrigin;
  createdAt: string;
  updatedAt: string;
  syncStatus: CanonicalSyncStatus;
  retryCount: number;
  errorDetails?: string;
  entityId?: string;
  payload: Record<string, any>;
  conflictDetails?: {
    reason: string;
    policyApplied: string;
    existingSnapshot: Record<string, any>;
    incomingSnapshot: Record<string, any>;
    resolvedBy?: string;
    resolvedAt?: string;
    resolutionChoice?: 'keep_existing' | 'accept_incoming' | 'keep_both';
  };
}

export interface LabSubmissionRecord {
  submissionId: string;
  idempotencyKey: string;
  studentId: string;
  studentCode: string;
  studentName: string;
  courseId?: string;
  courseName: string;
  groupId?: string;
  groupName: string;
  branchId: string;
  deviceId: string;
  origin: SyncOrigin;
  fileName: string;
  mimeType?: string;
  relativePath: string;
  localPath: string;
  sha256: string;
  sizeBytes: number;
  version: number;
  syncStatus: CanonicalSyncStatus;
  driveFileId?: string;
  driveWebViewLink?: string;
  submittedAt: string;
  updatedAt: string;
  notes?: string;
}

export interface QuickUnlockConfig {
  code: string;
  enabled: boolean;
  label: string;
  maintenanceCode: string;
  maintenanceEnabled: boolean;
  testCode: string;
  testEnabled: boolean;
  allowTrainerCodeOnlyUnlock: boolean;
  updatedAt: string;
  updatedByName?: string;
  lastUsedAt?: string;
  usageCount: number;
}

export type LabLockPauseMode = '1h' | 'today' | 'manual';

export interface LabLockPauseState {
  active: boolean;
  mode: LabLockPauseMode;
  until: string | null;
  branchId: string;
  reason?: string;
  updatedAt: string;
  updatedByName?: string;
}

interface BranchGatewayStoreState {
  branches: Record<string, BranchSecurityProfile>;
  gatewaySessions: RemoteBranchGatewaySession[];
  testAccessAccounts: ExpiringTestAccessAccount[];
  sandboxLogs: SandboxActivityLog[];
  syncRecords: Record<string, CanonicalSyncRecord>;
  submissions: LabSubmissionRecord[];
  quickUnlock?: QuickUnlockConfig;
  lockPause?: LabLockPauseState;
  lockPauseByBranch?: Record<string, LabLockPauseState>;
}

function getDataDir(): string {
  return (process.env.NAGAH_LOCAL_DATA_DIR || '').trim() || path.join(process.cwd(), 'data');
}

function getStorePath(): string {
  return path.join(getDataDir(), 'branch-gateway-test-store.json');
}

function hashBranchKey(rawKey: string): string {
  return crypto.createHash('sha256').update(`nagah_branch_key_v1:${String(rawKey || '').trim()}`).digest('hex');
}

function generateRawBranchKey(branchId: string): string {
  const clean = String(branchId || 'BR').replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 8) || 'BR';
  return `ngbr_${clean}_${crypto.randomBytes(18).toString('base64url')}`;
}

let cachedState: BranchGatewayStoreState | null = null;

function loadStore(): BranchGatewayStoreState {
  if (cachedState) return cachedState;
  try {
    const file = getStorePath();
    if (fs.existsSync(file)) {
      const parsed = JSON.parse(fs.readFileSync(file, 'utf-8'));
      cachedState = {
        branches: parsed.branches && typeof parsed.branches === 'object' ? parsed.branches : {},
        gatewaySessions: Array.isArray(parsed.gatewaySessions) ? parsed.gatewaySessions.slice(0, 300) : [],
        testAccessAccounts: Array.isArray(parsed.testAccessAccounts) ? parsed.testAccessAccounts.slice(0, 200) : [],
        sandboxLogs: Array.isArray(parsed.sandboxLogs) ? parsed.sandboxLogs.slice(0, 400) : [],
        syncRecords: parsed.syncRecords && typeof parsed.syncRecords === 'object' ? parsed.syncRecords : {},
        submissions: Array.isArray(parsed.submissions) ? parsed.submissions.slice(0, 1000) : [],
        quickUnlock:
          parsed.quickUnlock && typeof parsed.quickUnlock === 'object' && parsed.quickUnlock.code
            ? {
                code: String(parsed.quickUnlock.code).trim().toUpperCase(),
                enabled: parsed.quickUnlock.enabled !== false,
                label: String(parsed.quickUnlock.label || 'ÙƒÙˆØ¯ Ø§Ù„ÙØªØ­ Ø§Ù„Ø³Ø±ÙŠØ¹ Ø§Ù„Ø¯Ø§Ø¦Ù… Ù„Ø£Ø¬Ù‡Ø²Ø© Ø§Ù„Ù…Ø¹Ù…Ù„'),
                updatedAt: String(parsed.quickUnlock.updatedAt || new Date().toISOString()),
                updatedByName: parsed.quickUnlock.updatedByName ? String(parsed.quickUnlock.updatedByName) : undefined,
                lastUsedAt: parsed.quickUnlock.lastUsedAt ? String(parsed.quickUnlock.lastUsedAt) : undefined,
                usageCount: Number(parsed.quickUnlock.usageCount || 0)
              }
            : {
                code: 'X900',
                enabled: true,
                label: 'ÙƒÙˆØ¯ Ø§Ù„ÙØªØ­ Ø§Ù„Ø³Ø±ÙŠØ¹ Ø§Ù„Ø¯Ø§Ø¦Ù… Ù„Ø£Ø¬Ù‡Ø²Ø© Ø§Ù„Ù…Ø¹Ù…Ù„',
                maintenanceCode: 'X700',
                maintenanceEnabled: true,
                testCode: 'X800',
                testEnabled: true,
                allowTrainerCodeOnlyUnlock: true,
                updatedAt: new Date().toISOString(),
                usageCount: 0
              }
      };
      return cachedState;
    }
  } catch {}
  cachedState = {
    branches: {},
    gatewaySessions: [],
    testAccessAccounts: [],
    sandboxLogs: [],
    syncRecords: {},
    submissions: [],
    quickUnlock: {
      code: 'X900',
      enabled: true,
      label: 'ÙƒÙˆØ¯ Ø§Ù„ÙØªØ­ Ø§Ù„Ø³Ø±ÙŠØ¹ Ø§Ù„Ø¯Ø§Ø¦Ù… Ù„Ø£Ø¬Ù‡Ø²Ø© Ø§Ù„Ù…Ø¹Ù…Ù„',
      maintenanceCode: 'X700',
      maintenanceEnabled: true,
      testCode: 'X800',
      testEnabled: true,
      allowTrainerCodeOnlyUnlock: true,
      updatedAt: new Date().toISOString(),
      usageCount: 0
    }
  };
  return cachedState;
}

function persistStore() {
  try {
    const state = loadStore();
    const file = getStorePath();
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const tmp = `${file}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(state, null, 2), 'utf-8');
    fs.renameSync(tmp, file);
  } catch (err) {
    console.warn('[BranchGatewayStore] Persist failed:', err);
  }
}

export function sanitizeBranchProfile(profile: BranchSecurityProfile): Omit<BranchSecurityProfile, 'branchKeyHash'> & { hasBranchKey: boolean } {
  const { branchKeyHash, ...pub } = profile;
  return {
    ...pub,
    hasBranchKey: Boolean(branchKeyHash)
  };
}

export function listBranchSecurityProfiles() {
  const s = loadStore();
  return Object.values(s.branches).map(sanitizeBranchProfile);
}

export function getBranchSecurityProfile(branchId: string) {
  const s = loadStore();
  const profile = s.branches[branchId];
  return profile ? sanitizeBranchProfile(profile) : null;
}

export function provisionBranchEcosystem(params: {
  branchId?: string;
  branchName: string;
  labIds?: string[];
  connectionMode?: 'local' | 'cloud' | 'dual';
  localServerUrl?: string;
  cloudServerUrl?: string;
  allowedLanCidrs?: string[];
  localFolderRoot?: string;
  strictBranchKeyRequired?: boolean;
}) {
  const s = loadStore();
  const nowIso = new Date().toISOString();
  const cleanId =
    String(params.branchId || '').trim() ||
    `branch-${Date.now().toString(36)}-${crypto.randomBytes(2).toString('hex')}`;
  const existing = s.branches[cleanId];
  const rawBranchKey = existing ? null : generateRawBranchKey(cleanId);
  const labIds = Array.isArray(params.labIds) && params.labIds.length > 0
    ? params.labIds.map((l) => String(l).trim()).filter(Boolean)
    : existing?.labIds || ['LAB-1'];

  const profile: BranchSecurityProfile = {
    branchId: cleanId,
    branchName: String(params.branchName || existing?.branchName || cleanId).trim(),
    labIds,
    branchKeyHash: existing?.branchKeyHash || hashBranchKey(rawBranchKey!),
    branchKeyHint: existing?.branchKeyHint || `${rawBranchKey!.slice(0, 10)}â€¢â€¢â€¢â€¢${rawBranchKey!.slice(-4)}`,
    strictBranchKeyRequired: params.strictBranchKeyRequired ?? existing?.strictBranchKeyRequired ?? false,
    connectionMode: params.connectionMode || existing?.connectionMode || 'dual',
    localServerUrl: String(params.localServerUrl || existing?.localServerUrl || process.env.NAGAH_LOCAL_LAN_URL || 'http://localhost:3000').replace(/\/+$/, ''),
    cloudServerUrl: String(params.cloudServerUrl || existing?.cloudServerUrl || process.env.PUBLIC_APP_URL || process.env.APP_URL || 'https://t.nagah.workers.dev').replace(/\/+$/, ''),
    allowedLanCidrs: Array.isArray(params.allowedLanCidrs) && params.allowedLanCidrs.length > 0
      ? params.allowedLanCidrs
      : existing?.allowedLanCidrs || ['192.168.0.0/16', '10.0.0.0/8'],
    localFolderRoot: String(params.localFolderRoot || existing?.localFolderRoot || 'Nagah'),
    syncPolicy: existing?.syncPolicy || {
      localFirst: true,
      autoCloudBackup: true,
      lanTransfersExcludeFromQuota: true,
      conflictStrategy: 'per_entity_safe'
    },
    createdAt: existing?.createdAt || nowIso,
    updatedAt: nowIso,
    rotatedAt: existing?.rotatedAt
  };

  s.branches[cleanId] = profile;
  persistStore();

  return {
    branch: sanitizeBranchProfile(profile),
    // Returned ONLY at initial provisioning (or on explicit rotateBranchKey)
    branchApiKey: rawBranchKey,
    folderSkeleton: [
      `${profile.localFolderRoot}/Courses/<Course>/Groups/<Group>/Students/<StudentCode>/Lessons`,
      `${profile.localFolderRoot}/Courses/<Course>/Groups/<Group>/Students/<StudentCode>/Assignments`,
      `${profile.localFolderRoot}/Courses/<Course>/Groups/<Group>/Students/<StudentCode>/Submissions`,
      `${profile.localFolderRoot}/Courses/<Course>/Groups/<Group>/Students/<StudentCode>/Projects`,
      `${profile.localFolderRoot}/Courses/<Course>/Groups/<Group>/Students/<StudentCode>/Practice`,
      `${profile.localFolderRoot}/Courses/<Course>/Groups/<Group>/Students/<StudentCode>/Exams`,
      `${profile.localFolderRoot}/Courses/<Course>/Groups/<Group>/Students/<StudentCode>/Resources`,
      `${profile.localFolderRoot}/Trainers/<TrainerID>/{Courses,Groups,Teaching Materials,Submissions}`,
      `${profile.localFolderRoot}/Labs/${cleanId}/${labIds[0] || 'LAB-1'}/{Devices,Diagnostics,Logs}`,
      `${profile.localFolderRoot}/Admin/{Reports,Exports,Backups}`,
      `${profile.localFolderRoot}/Shared/{Approved Materials,Announcements}`
    ]
  };
}

export function rotateBranchApiKey(branchId: string) {
  const s = loadStore();
  let profile = s.branches[branchId];
  if (!profile) {
    const prov = provisionBranchEcosystem({ branchId, branchName: branchId });
    profile = s.branches[prov.branch.branchId];
  }
  const rawBranchKey = generateRawBranchKey(branchId);
  const nowIso = new Date().toISOString();
  profile.branchKeyHash = hashBranchKey(rawBranchKey);
  profile.branchKeyHint = `${rawBranchKey.slice(0, 10)}â€¢â€¢â€¢â€¢${rawBranchKey.slice(-4)}`;
  profile.rotatedAt = nowIso;
  profile.updatedAt = nowIso;
  s.branches[branchId] = profile;
  persistStore();
  return {
    branch: sanitizeBranchProfile(profile),
    branchApiKey: rawBranchKey
  };
}

export function verifyBranchPairingKey(branchId: string, providedKey?: string): { valid: boolean; reason?: string } {
  const s = loadStore();
  const profile = s.branches[branchId];
  if (!profile) {
    // Allow bootstrapping if branch not manually pre-provisioned yet, unless key was provided for mismatch check
    return { valid: true };
  }
  if (!providedKey) {
    if (profile.strictBranchKeyRequired) {
      return { valid: false, reason: 'Ù‡Ø°Ø§ Ø§Ù„ÙØ±Ø¹ ÙŠØªØ·Ù„Ø¨ Ù…ÙØªØ§Ø­ Ø±Ø¨Ø· Ø§Ù„ÙØ±Ø¹ Ø§Ù„ÙØ±ÙŠØ¯ (Per-Branch API Key).' };
    }
    return { valid: true };
  }
  const computed = hashBranchKey(providedKey);
  const a = Buffer.from(computed, 'utf8');
  const b = Buffer.from(profile.branchKeyHash, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { valid: false, reason: 'Ù…ÙØªØ§Ø­ Ø§Ù„ÙØ±Ø¹ ØºÙŠØ± ØµØ§Ù„Ø­ Ø£Ùˆ ØªØ§Ø¨Ø¹ Ù„ÙØ±Ø¹ Ø¢Ø®Ø± (Cross-Branch Key Rejected).' };
  }
  return { valid: true };
}

// =========================================================================
// AUTHENTICATED ADMIN-ONLY REMOTE BRANCH GATEWAY / TUNNEL SESSIONS
// =========================================================================
export function startRemoteBranchGatewaySession(params: {
  branchId: string;
  branchName?: string;
  labId?: string;
  targetDeviceId?: string;
  notes?: string;
  actor: { id: string; name: string; role: string };
}): RemoteBranchGatewaySession | { error: string; statusCode: number } {
  if (!['super_admin', 'admin'].includes(params.actor.role)) {
    return {
      statusCode: 403,
      error: '403 Forbidden: Ø§Ù„Ø¯Ø®ÙˆÙ„ Ø¹Ù† Ø¨ÙØ¹Ø¯ Ù„Ù…Ø¹Ø§Ù…Ù„ Ø§Ù„ÙØ±ÙˆØ¹ Ø§Ù„Ø£Ø®Ø±Ù‰ Ù…Ù‚ØªØµØ± Ø­ØµØ±ÙŠØ§Ù‹ Ø¹Ù„Ù‰ Ù…Ø¯ÙŠØ± Ø§Ù„Ù†Ø¸Ø§Ù… / Ø§Ù„Ø¥Ø¯Ø§Ø±Ø© Ø§Ù„Ù…ØµØ±Ø­ Ù„Ù‡Ø§.'
    };
  }
  const s = loadStore();
  const now = Date.now();
  const expiresAt = new Date(now + 2 * 60 * 60 * 1000).toISOString();
  const session: RemoteBranchGatewaySession = {
    sessionId: `rgw-${now}-${crypto.randomBytes(3).toString('hex')}`,
    branchId: String(params.branchId),
    branchName: params.branchName || s.branches[params.branchId]?.branchName || params.branchId,
    labId: params.labId || 'ALL',
    targetDeviceId: params.targetDeviceId,
    adminId: params.actor.id,
    adminName: params.actor.name,
    adminRole: params.actor.role,
    accessType: 'relay_tunnel',
    status: 'active',
    startedAt: new Date(now).toISOString(),
    lastActivityAt: new Date(now).toISOString(),
    expiresAt,
    actionsCount: 0,
    notes: params.notes
  };
  s.gatewaySessions.unshift(session);
  if (s.gatewaySessions.length > 300) s.gatewaySessions = s.gatewaySessions.slice(0, 300);
  persistStore();
  return session;
}

export function closeRemoteBranchGatewaySession(sessionId: string) {
  const s = loadStore();
  const found = s.gatewaySessions.find((g) => g.sessionId === sessionId);
  if (!found) return null;
  found.status = 'closed';
  found.endedAt = new Date().toISOString();
  found.lastActivityAt = found.endedAt;
  persistStore();
  return found;
}

export function listRemoteBranchGatewaySessions() {
  const s = loadStore();
  const now = Date.now();
  let dirty = false;
  for (const g of s.gatewaySessions) {
    if (g.status === 'active' && new Date(g.expiresAt).getTime() < now) {
      g.status = 'expired';
      dirty = true;
    }
  }
  if (dirty) persistStore();
  return s.gatewaySessions.slice(0, 100);
}

// =========================================================================
// ADMIN-ISSUED EXPIRING MULTI-ROLE TEMP ACCESS & ONE-LECTURE PASSES
// =========================================================================
const TEMP_ROLE_PREFIX: Record<TemporaryAccessRole, string> = {
  student: 'V',
  parent: 'P',
  trainer: 'T',
  accountant: 'M',
  temp_lab_user: 'K'
};

const TEMP_ROLE_AR_LABEL: Record<TemporaryAccessRole, string> = {
  student: 'Ø·Ø§Ù„Ø¨ Ù…Ø¤Ù‚Øª',
  parent: 'ÙˆÙ„ÙŠ Ø£Ù…Ø± Ù…Ø¤Ù‚Øª',
  trainer: 'Ù…Ø¯Ø±Ø¨ Ù…Ø¤Ù‚Øª',
  accountant: 'Ù…Ø­Ø§Ø³Ø¨ Ù…Ø¤Ù‚Øª',
  temp_lab_user: 'Ø¬Ù‡Ø§Ø² Ù…Ø¹Ù…Ù„ Ù…Ø¤Ù‚Øª'
};

function generateUniqueSingleLetterCode(
  letters: string,
  taken: Set<string>
): string {
  for (let i = 0; i < 600; i += 1) {
    const ch = letters[crypto.randomInt(0, letters.length)];
    const num = 100 + crypto.randomInt(0, 900);
    const cand = `${ch}${num}`;
    if (!taken.has(cand)) return cand;
  }
  return `${letters[0] || 'Z'}${String(Date.now()).slice(-3)}`;
}

export function getQuickUnlockConfig(): QuickUnlockConfig {
  const s = loadStore();
  let dirty = false;
  if (!s.quickUnlock || !s.quickUnlock.code) {
    s.quickUnlock = {
      code: 'X900',
      enabled: true,
      label: 'ÙƒÙˆØ¯ Ø§Ù„ÙØªØ­ Ø§Ù„Ø³Ø±ÙŠØ¹ Ø§Ù„Ø¯Ø§Ø¦Ù… Ù„Ø£Ø¬Ù‡Ø²Ø© Ø§Ù„Ù…Ø¹Ù…Ù„',
      maintenanceCode: 'X700',
      maintenanceEnabled: true,
      testCode: 'X800',
      testEnabled: true,
      allowTrainerCodeOnlyUnlock: true,
      updatedAt: new Date().toISOString(),
      usageCount: 0
    };
    dirty = true;
  } else {
    // Migrate previous default triple (Z900 / X808 / S909) seamlessly to requested X900 / X800 / X700
    if (
      s.quickUnlock.code === 'Z900' &&
      (!s.quickUnlock.testCode || s.quickUnlock.testCode === 'X808') &&
      (!s.quickUnlock.maintenanceCode || s.quickUnlock.maintenanceCode === 'S909')
    ) {
      s.quickUnlock.code = 'X900';
      s.quickUnlock.testCode = 'X800';
      s.quickUnlock.maintenanceCode = 'X700';
      dirty = true;
    }
    if (!s.quickUnlock.maintenanceCode) {
      s.quickUnlock.maintenanceCode = s.quickUnlock.code === 'X700' ? 'X701' : 'X700';
      s.quickUnlock.maintenanceEnabled = true;
      dirty = true;
    }
    if (typeof s.quickUnlock.maintenanceEnabled !== 'boolean') {
      s.quickUnlock.maintenanceEnabled = true;
      dirty = true;
    }
    if (!s.quickUnlock.testCode) {
      s.quickUnlock.testCode = s.quickUnlock.code === 'X800' ? 'X801' : 'X800';
      s.quickUnlock.testEnabled = true;
      dirty = true;
    }
    if (typeof s.quickUnlock.testEnabled !== 'boolean') {
      s.quickUnlock.testEnabled = true;
      dirty = true;
    }
    if (typeof s.quickUnlock.allowTrainerCodeOnlyUnlock !== 'boolean') {
      s.quickUnlock.allowTrainerCodeOnlyUnlock = true;
      dirty = true;
    }
  }
  if (dirty) persistStore();
  return { ...s.quickUnlock };
}

export function updateQuickUnlockConfig(params: {
  code?: string;
  enabled?: boolean;
  label?: string;
  rotate?: boolean;
  maintenanceCode?: string;
  maintenanceEnabled?: boolean;
  testCode?: string;
  testEnabled?: boolean;
  allowTrainerCodeOnlyUnlock?: boolean;
  rotateTarget?: 'quick' | 'maintenance' | 'test';
  actorName?: string;
  forbiddenCodes?: Set<string>;
}): QuickUnlockConfig | { error: string } {
  const s = loadStore();
  const current = getQuickUnlockConfig();
  let nextCode = current.code;
  let nextMaintCode = current.maintenanceCode;
  let nextTestCode = current.testCode;

  const taken = new Set<string>(s.testAccessAccounts.map((a) => String(a.code || '').toUpperCase()));
  taken.add(current.code.toUpperCase());
  taken.add(current.maintenanceCode.toUpperCase());
  taken.add(current.testCode.toUpperCase());
  if (params.forbiddenCodes) {
    params.forbiddenCodes.forEach((c) => taken.add(String(c || '').toUpperCase()));
  }

  const rotateTarget = params.rotateTarget || (params.rotate ? 'quick' : undefined);
  if (rotateTarget === 'quick') {
    nextCode = generateUniqueSingleLetterCode('ZYWQV', taken);
    taken.add(nextCode);
  } else if (rotateTarget === 'maintenance') {
    nextMaintCode = generateUniqueSingleLetterCode('SRNM', taken);
    taken.add(nextMaintCode);
  } else if (rotateTarget === 'test') {
    nextTestCode = generateUniqueSingleLetterCode('XKJQ', taken);
    taken.add(nextTestCode);
  }

  if (params.code !== undefined) {
    const cleaned = normalizeTempDigits(params.code).toUpperCase().replace(/\s+/g, '');
    if (!/^[A-Z]\d{3}$/.test(cleaned)) {
      return { error: 'ÙƒÙˆØ¯ Ø§Ù„ÙØªØ­ Ø§Ù„Ø³Ø±ÙŠØ¹ Ø§Ù„Ø¯Ø§Ø¦Ù… ÙŠØ¬Ø¨ Ø£Ù† ÙŠÙƒÙˆÙ† Ø­Ø±ÙØ§Ù‹ ÙˆØ§Ø­Ø¯Ø§Ù‹ Ù…ØªØ¨ÙˆØ¹Ø§Ù‹ Ø¨Ù€ 3 Ø£Ø±Ù‚Ø§Ù… (Ù…Ø«Ø§Ù„: X900).' };
    }
    nextCode = cleaned;
  }
  if (params.maintenanceCode !== undefined) {
    const cleaned = normalizeTempDigits(params.maintenanceCode).toUpperCase().replace(/\s+/g, '');
    if (!/^[A-Z]\d{3}$/.test(cleaned)) {
      return { error: 'ÙƒÙˆØ¯ Ø§Ù„ØµÙŠØ§Ù†Ø© ÙŠØ¬Ø¨ Ø£Ù† ÙŠÙƒÙˆÙ† Ø­Ø±ÙØ§Ù‹ ÙˆØ§Ø­Ø¯Ø§Ù‹ Ù…ØªØ¨ÙˆØ¹Ø§Ù‹ Ø¨Ù€ 3 Ø£Ø±Ù‚Ø§Ù… (Ù…Ø«Ø§Ù„: X700).' };
    }
    nextMaintCode = cleaned;
  }
  if (params.testCode !== undefined) {
    const cleaned = normalizeTempDigits(params.testCode).toUpperCase().replace(/\s+/g, '');
    if (!/^[A-Z]\d{3}$/.test(cleaned)) {
      return { error: 'ÙƒÙˆØ¯ Ø§Ø®ØªØ¨Ø§Ø± Ø§Ù„Ù…Ø¹Ù…Ù„ ÙŠØ¬Ø¨ Ø£Ù† ÙŠÙƒÙˆÙ† Ø­Ø±ÙØ§Ù‹ ÙˆØ§Ø­Ø¯Ø§Ù‹ Ù…ØªØ¨ÙˆØ¹Ø§Ù‹ Ø¨Ù€ 3 Ø£Ø±Ù‚Ø§Ù… (Ù…Ø«Ø§Ù„: X800).' };
    }
    nextTestCode = cleaned;
  }

  if (nextCode === nextMaintCode || nextCode === nextTestCode || nextMaintCode === nextTestCode) {
    return { error: 'ÙŠØ¬Ø¨ Ø£Ù† ØªÙƒÙˆÙ† Ø£ÙƒÙˆØ§Ø¯ Ø§Ù„ÙØªØ­ Ø§Ù„Ø³Ø±ÙŠØ¹ ÙˆØ§Ù„Ø§Ø®ØªØ¨Ø§Ø± ÙˆØ§Ù„ØµÙŠØ§Ù†Ø© Ù…Ø®ØªÙ„ÙØ© Ø¹Ù† Ø¨Ø¹Ø¶Ù‡Ø§.' };
  }

  s.quickUnlock = {
    code: nextCode,
    enabled: typeof params.enabled === 'boolean' ? params.enabled : current.enabled,
    label: params.label !== undefined ? String(params.label).trim().slice(0, 120) || current.label : current.label,
    maintenanceCode: nextMaintCode,
    maintenanceEnabled: typeof params.maintenanceEnabled === 'boolean' ? params.maintenanceEnabled : current.maintenanceEnabled,
    testCode: nextTestCode,
    testEnabled: typeof params.testEnabled === 'boolean' ? params.testEnabled : current.testEnabled,
    allowTrainerCodeOnlyUnlock:
      typeof params.allowTrainerCodeOnlyUnlock === 'boolean'
        ? params.allowTrainerCodeOnlyUnlock
        : current.allowTrainerCodeOnlyUnlock,
    updatedAt: new Date().toISOString(),
    updatedByName: params.actorName || current.updatedByName,
    lastUsedAt: current.lastUsedAt,
    usageCount: current.usageCount
  };
  persistStore();
  return { ...s.quickUnlock };
}

export function verifyQuickUnlockCode(
  rawCode: string
): { matched: boolean; kind: 'quick' | 'test' | 'maintenance' | null; config: QuickUnlockConfig } {
  const s = loadStore();
  const cfg = getQuickUnlockConfig();
  const needle = normalizeTempDigits(rawCode).toUpperCase().replace(/\s+/g, '');
  let matchedKind: 'quick' | 'test' | 'maintenance' | null = null;
  if (needle) {
    if (cfg.maintenanceEnabled && needle === cfg.maintenanceCode.toUpperCase()) {
      matchedKind = 'maintenance';
    } else if (cfg.testEnabled && needle === cfg.testCode.toUpperCase()) {
      matchedKind = 'test';
    } else if (cfg.enabled && needle === cfg.code.toUpperCase()) {
      matchedKind = 'quick';
    }
  }
  if (matchedKind) {
    s.quickUnlock = {
      ...cfg,
      lastUsedAt: new Date().toISOString(),
      usageCount: Number(cfg.usageCount || 0) + 1
    };
    persistStore();
    return { matched: true, kind: matchedKind, config: { ...s.quickUnlock } };
  }
  return { matched: false, kind: null, config: cfg };
}

function computeEndOfDayCairoIso(): string {
  const now = new Date();
  // Format current local Cairo date YYYY-MM-DD, then set to 23:59:59.999 (+02:00 / Cairo offset aware via Intl)
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Cairo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(now);
  const y = Number(parts.find((p) => p.type === 'year')?.value || now.getFullYear());
  const m = Number(parts.find((p) => p.type === 'month')?.value || now.getMonth() + 1);
  const d = Number(parts.find((p) => p.type === 'day')?.value || now.getDate());
  // Determine Cairo offset relative to UTC at noon of that day
  const refUtc = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  const cairoHour = Number(
    new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Cairo', hour: '2-digit', hour12: false }).format(refUtc)
  );
  const offsetHours = cairoHour - 12;
  const endUtcMs = Date.UTC(y, m - 1, d, 23 - offsetHours, 59, 59, 999);
  return new Date(endUtcMs).toISOString();
}

function isPauseActiveNow(state?: LabLockPauseState | null): boolean {
  if (!state || !state.active) return false;
  if (!state.until) return true;
  const ts = Date.parse(state.until);
  if (!Number.isFinite(ts)) return false;
  return Date.now() < ts;
}

export function getLabLockPauseState(branchId?: string): LabLockPauseState {
  const s = loadStore();
  let dirty = false;
  const cleanBranch = String(branchId || 'all').trim() || 'all';

  if (s.lockPause && s.lockPause.active && !isPauseActiveNow(s.lockPause)) {
    s.lockPause = { ...s.lockPause, active: false, until: null, updatedAt: new Date().toISOString() };
    dirty = true;
  }
  if (s.lockPauseByBranch) {
    for (const [bId, bState] of Object.entries(s.lockPauseByBranch)) {
      if (bState && bState.active && !isPauseActiveNow(bState)) {
        s.lockPauseByBranch[bId] = { ...bState, active: false, until: null, updatedAt: new Date().toISOString() };
        dirty = true;
      }
    }
  }
  if (dirty) persistStore();

  const branchState = cleanBranch !== 'all' ? s.lockPauseByBranch?.[cleanBranch] : undefined;
  if (branchState && isPauseActiveNow(branchState)) {
    return { ...branchState };
  }
  if (s.lockPause && isPauseActiveNow(s.lockPause)) {
    return { ...s.lockPause };
  }
  return {
    active: false,
    mode: 'manual',
    until: null,
    branchId: cleanBranch,
    updatedAt: s.lockPause?.updatedAt || new Date().toISOString(),
    updatedByName: s.lockPause?.updatedByName
  };
}

export function setLabLockPauseState(params: {
  active: boolean;
  mode?: LabLockPauseMode;
  branchId?: string;
  reason?: string;
  actorName?: string;
}): LabLockPauseState {
  const s = loadStore();
  const cleanBranch = String(params.branchId || 'all').trim() || 'all';
  const mode: LabLockPauseMode =
    params.mode === '1h' || params.mode === 'today' || params.mode === 'manual' ? params.mode : 'today';
  const nowIso = new Date().toISOString();

  let until: string | null = null;
  if (params.active) {
    if (mode === '1h') {
      until = new Date(Date.now() + 60 * 60 * 1000).toISOString();
    } else if (mode === 'today') {
      until = computeEndOfDayCairoIso();
    } else {
      until = null;
    }
  }

  const next: LabLockPauseState = {
    active: Boolean(params.active),
    mode,
    until,
    branchId: cleanBranch,
    reason: params.reason ? String(params.reason).trim().slice(0, 200) : undefined,
    updatedAt: nowIso,
    updatedByName: params.actorName ? String(params.actorName).trim().slice(0, 120) : undefined
  };

  if (cleanBranch === 'all') {
    s.lockPause = next;
    // Also clear branch overrides when globally re-enabling so "Ø¥Ø¹Ø§Ø¯Ø© ØªÙØ¹ÙŠÙ„ Ø§Ù„Ù‚ÙÙ„" truly locks everything
    if (!next.active && s.lockPauseByBranch) {
      for (const bId of Object.keys(s.lockPauseByBranch)) {
        s.lockPauseByBranch[bId] = { ...next, branchId: bId };
      }
    }
  } else {
    if (!s.lockPauseByBranch) s.lockPauseByBranch = {};
    s.lockPauseByBranch[cleanBranch] = next;
    // If re-enabling a specific branch while global pause is active, we leave global pause intact for other branches
  }

  persistStore();
  return { ...next };
}

function generateShortTempCode(
  roleType: TemporaryAccessRole,
  passMode: TemporaryPassMode,
  existingAccounts: ExpiringTestAccessAccount[],
  forbiddenCodes?: Set<string>
): string {
  const prefix = passMode === 'one_lecture' ? 'L' : TEMP_ROLE_PREFIX[roleType] || 'V';
  const taken = new Set<string>(existingAccounts.map((a) => String(a.code || '').toUpperCase()));
  const qCfg = getQuickUnlockConfig();
  if (qCfg?.code) taken.add(qCfg.code.toUpperCase());
  if (forbiddenCodes) {
    forbiddenCodes.forEach((c) => taken.add(String(c || '').toUpperCase()));
  }
  // Always try primary 1 letter + 3 digits (e.g. V482, L219, K705, T310, M640, P812)
  for (let attempt = 0; attempt < 900; attempt += 1) {
    const num = 100 + crypto.randomInt(0, 900); // 100..999 -> always 1 letter + 3 digits
    const candidate = `${prefix}${num}`;
    if (!taken.has(candidate)) return candidate;
  }
  // Fallback across other single uppercase letters (avoiding common permanent student prefixes A-G first)
  const fallbackLetters = 'ZYXWVUTSRQPONMLKJHGFEDCBA';
  for (let attempt = 0; attempt < 2500; attempt += 1) {
    const ch = fallbackLetters[crypto.randomInt(0, fallbackLetters.length)];
    const num = 100 + crypto.randomInt(0, 900);
    const candidate = `${ch}${num}`;
    if (!taken.has(candidate)) return candidate;
  }
  return `${prefix}${String(Date.now()).slice(-3)}`;
}

function getDefaultAllowedFeaturesForTempRole(role: TemporaryAccessRole, passMode: TemporaryPassMode): string[] {
  if (role === 'student') {
    return passMode === 'one_lecture'
      ? ['lecture_attendance', 'lesson_viewer', 'practice_sandbox', 'temp_workspace']
      : ['student_portal_sandbox', 'practice_sandbox', 'nagahhoot_sandbox'];
  }
  if (role === 'parent') return ['parent_overview_sandbox', 'attendance_summary_readonly'];
  if (role === 'trainer') return ['trainer_portal_sandbox', 'lab_monitor_readonly', 'teaching_tools_demo'];
  if (role === 'accountant') return ['accountant_ledger_sandbox', 'receipts_preview_only'];
  return ['lab_pc_workspace', 'offline_practice', 'approved_apps_only'];
}

export function createExpiringTestAccessAccount(params: {
  label?: string;
  roleType?: TemporaryAccessRole;
  passMode?: TemporaryPassMode;
  branchId: string;
  branchName?: string;
  labName?: string;
  groupId?: string;
  groupName?: string;
  courseId?: string;
  lectureId?: string;
  lectureTitle?: string;
  allowedApps?: string[];
  allowedFeatures?: string[];
  requireAdminApproval?: boolean;
  singleUse?: boolean;
  singleSession?: boolean;
  maxUses?: number;
  codeOnlyEntry?: boolean;
  visitorName?: string;
  visitorPhone?: string;
  linkedStudentId?: string;
  trainerSharePercentage?: number;
  forbiddenCodes?: Set<string>;
  expiresInMinutes?: number;
  notes?: string;
  actor: { id: string; name: string; role: string };
}): ExpiringTestAccessAccount | { error: string } {
  if (!['super_admin', 'admin', 'branch_manager'].includes(params.actor.role)) {
    return { error: 'Ø¥Ù†Ø´Ø§Ø¡ ØªØµØ§Ø±ÙŠØ­ Ø§Ù„Ø¯Ø®ÙˆÙ„ Ø§Ù„Ù…Ø¤Ù‚ØªØ© Ù…Ù‚ØªØµØ± Ø¹Ù„Ù‰ Ø§Ù„Ø¥Ø¯Ø§Ø±Ø© Ø§Ù„Ù…Ø¹ØªÙ…Ø¯Ø© ÙÙ‚Ø·.' };
  }
  const s = loadStore();
  const now = Date.now();
  const roleType: TemporaryAccessRole = ['student', 'parent', 'trainer', 'accountant', 'temp_lab_user'].includes(
    String(params.roleType || 'student')
  )
    ? (params.roleType as TemporaryAccessRole)
    : 'student';
  const passMode: TemporaryPassMode =
    params.passMode === 'one_lecture' || params.passMode === 'temp_pc' ? params.passMode : roleType === 'temp_lab_user' ? 'temp_pc' : 'standard_trial';
  const ttlMin = Math.max(5, Math.min(10080, Number(params.expiresInMinutes) || (passMode === 'one_lecture' ? 180 : 180)));
  const code = generateShortTempCode(roleType, passMode, s.testAccessAccounts, params.forbiddenCodes);
  const requireAdminApproval = Boolean(params.requireAdminApproval);
  const roleLabel = TEMP_ROLE_AR_LABEL[roleType] || 'Ø¯Ø®ÙˆÙ„ Ù…Ø¤Ù‚Øª';
  const autoContextLabel = params.groupName || params.lectureTitle || params.branchName || params.branchId;

  const account: ExpiringTestAccessAccount = {
    id: `tst-${now}-${crypto.randomBytes(2).toString('hex')}`,
    code,
    label: String(
      params.label || (autoContextLabel ? `${roleLabel} â€” ${autoContextLabel}` : roleLabel)
    ).trim(),
    roleType,
    passMode,
    branchId: String(params.branchId || 'branch-1'),
    branchName: params.branchName,
    labName: params.labName || 'LAB-1',
    groupId: params.groupId,
    groupName: params.groupName,
    courseId: params.courseId,
    lectureId: params.lectureId,
    lectureTitle: params.lectureTitle,
    allowedApps: Array.isArray(params.allowedApps) ? params.allowedApps : [],
    allowedFeatures:
      Array.isArray(params.allowedFeatures) && params.allowedFeatures.length > 0
        ? params.allowedFeatures
        : getDefaultAllowedFeaturesForTempRole(roleType, passMode),
    requireAdminApproval,
    approvalStatus: requireAdminApproval ? 'pending' : 'approved',
    approvedByName: requireAdminApproval ? undefined : params.actor.name,
    approvedAt: requireAdminApproval ? undefined : new Date(now).toISOString(),
    singleUse: Boolean(params.singleUse),
    singleSession: params.singleSession ?? passMode === 'one_lecture',
    maxUses: params.singleUse ? 1 : params.maxUses ? Math.max(1, Number(params.maxUses)) : undefined,
    activeSessionId: null,
    codeOnlyEntry: params.codeOnlyEntry !== false,
    visitorName: params.visitorName ? String(params.visitorName).trim() : undefined,
    visitorPhone: params.visitorPhone ? String(params.visitorPhone).trim() : undefined,
    linkedStudentId: params.linkedStudentId,
    trainerSharePercentage:
      roleType === 'trainer'
        ? (params.trainerSharePercentage !== undefined && Number.isFinite(Number(params.trainerSharePercentage))
            ? Math.min(100, Math.max(0, Number(params.trainerSharePercentage)))
            : 40)
        : undefined,
    isSandbox: passMode !== 'one_lecture' || !params.linkedStudentId,
    createdById: params.actor.id,
    createdByName: params.actor.name,
    createdAt: new Date(now).toISOString(),
    expiresAt: new Date(now + ttlMin * 60 * 1000).toISOString(),
    status: requireAdminApproval ? 'pending_approval' : 'active',
    usageCount: 0,
    deviceHistory: [],
    notes: params.notes ? String(params.notes).slice(0, 300) : undefined
  };
  s.testAccessAccounts.unshift(account);
  if (s.testAccessAccounts.length > 200) s.testAccessAccounts = s.testAccessAccounts.slice(0, 200);
  persistStore();
  return account;
}

export function listTestAccessAccounts(filters?: { roleType?: string; branchId?: string; status?: string }) {
  const s = loadStore();
  const now = Date.now();
  let dirty = false;
  for (const acc of s.testAccessAccounts) {
    // Normalize older persisted records cleanly
    if (!acc.roleType) acc.roleType = 'student';
    if (!acc.passMode) acc.passMode = 'standard_trial';
    if (!acc.approvalStatus) acc.approvalStatus = 'approved';
    if (acc.isSandbox === undefined) acc.isSandbox = true;
    if ((acc.status === 'active' || acc.status === 'pending_approval') && new Date(acc.expiresAt).getTime() < now) {
      acc.status = 'expired';
      dirty = true;
    }
  }
  if (dirty) persistStore();

  const accounts = s.testAccessAccounts.filter((acc) => {
    if (filters?.roleType && filters.roleType !== 'all' && acc.roleType !== filters.roleType) return false;
    if (filters?.branchId && filters.branchId !== 'all' && acc.branchId !== filters.branchId) return false;
    if (filters?.status && filters.status !== 'all' && acc.status !== filters.status) return false;
    return true;
  });

  return {
    accounts,
    sandboxLogs: s.sandboxLogs.slice(0, 100)
  };
}

export function updateTemporaryAccessAccount(
  idOrCode: string,
  patch: Partial<{
    label: string;
    branchId: string;
    branchName: string;
    labName: string;
    groupId: string;
    groupName: string;
    lectureId: string;
    lectureTitle: string;
    allowedApps: string[];
    allowedFeatures: string[];
    singleUse: boolean;
    singleSession: boolean;
    maxUses: number;
    extendMinutes: number;
    notes: string;
  }>
): ExpiringTestAccessAccount | null {
  const s = loadStore();
  const needle = String(idOrCode || '').trim().toUpperCase();
  const found = s.testAccessAccounts.find(
    (a) => a.id.toUpperCase() === needle || a.code.toUpperCase() === needle
  );
  if (!found) return null;

  if (patch.label !== undefined) found.label = String(patch.label).trim() || found.label;
  if (patch.branchId !== undefined) found.branchId = String(patch.branchId).trim() || found.branchId;
  if (patch.branchName !== undefined) found.branchName = patch.branchName;
  if (patch.labName !== undefined) found.labName = patch.labName;
  if (patch.groupId !== undefined) found.groupId = patch.groupId;
  if (patch.groupName !== undefined) found.groupName = patch.groupName;
  if (patch.lectureId !== undefined) found.lectureId = patch.lectureId;
  if (patch.lectureTitle !== undefined) found.lectureTitle = patch.lectureTitle;
  if (Array.isArray(patch.allowedApps)) found.allowedApps = patch.allowedApps;
  if (Array.isArray(patch.allowedFeatures)) found.allowedFeatures = patch.allowedFeatures;
  if (typeof patch.singleUse === 'boolean') {
    found.singleUse = patch.singleUse;
    if (patch.singleUse) found.maxUses = 1;
  }
  if (typeof patch.singleSession === 'boolean') found.singleSession = patch.singleSession;
  if (typeof patch.maxUses === 'number' && patch.maxUses > 0) found.maxUses = patch.maxUses;
  if (patch.notes !== undefined) found.notes = String(patch.notes).slice(0, 300);
  if (typeof patch.extendMinutes === 'number' && patch.extendMinutes > 0) {
    const baseMs = Math.max(Date.now(), new Date(found.expiresAt).getTime());
    found.expiresAt = new Date(baseMs + patch.extendMinutes * 60 * 1000).toISOString();
    if (found.status === 'expired') found.status = 'active';
  }
  persistStore();
  return found;
}

export function toggleTemporaryAccessStatus(
  idOrCode: string,
  targetStatus: 'active' | 'disabled' | 'revoked'
): ExpiringTestAccessAccount | null {
  const s = loadStore();
  const needle = String(idOrCode || '').trim().toUpperCase();
  const found = s.testAccessAccounts.find(
    (a) => a.id.toUpperCase() === needle || a.code.toUpperCase() === needle
  );
  if (!found) return null;

  if (targetStatus === 'revoked') {
    found.status = 'revoked';
    found.revokedAt = new Date().toISOString();
    found.activeSessionId = null;
  } else if (targetStatus === 'disabled') {
    found.status = 'disabled';
    found.disabledAt = new Date().toISOString();
    found.activeSessionId = null;
  } else {
    if (new Date(found.expiresAt).getTime() <= Date.now()) {
      found.expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();
    }
    found.status = 'active';
    found.disabledAt = undefined;
    found.revokedAt = undefined;
    found.approvalStatus = 'approved';
  }
  persistStore();
  return found;
}

export function approveTemporaryAccessEntry(
  idOrCode: string,
  decision: 'approved' | 'rejected',
  actor: { id: string; name: string }
): ExpiringTestAccessAccount | null {
  const s = loadStore();
  const needle = String(idOrCode || '').trim().toUpperCase();
  const found = s.testAccessAccounts.find(
    (a) => a.id.toUpperCase() === needle || a.code.toUpperCase() === needle
  );
  if (!found) return null;

  found.approvalStatus = decision;
  found.approvedByName = actor.name;
  found.approvedAt = new Date().toISOString();
  if (decision === 'approved') {
    found.status = new Date(found.expiresAt).getTime() < Date.now() ? 'expired' : 'active';
  } else {
    found.status = 'revoked';
    found.revokedAt = found.approvedAt;
  }
  persistStore();
  return found;
}

export function revokeTestAccessAccount(idOrCode: string) {
  return toggleTemporaryAccessStatus(idOrCode, 'revoked');
}

export function normalizeTempDigits(raw?: string): string {
  return String(raw || '')
    .replace(/[Ù -Ù©]/g, (d) => String('Ù Ù¡Ù¢Ù£Ù¤Ù¥Ù¦Ù§Ù¨Ù©'.indexOf(d)))
    .replace(/[Û°-Û¹]/g, (d) => String('Û°Û±Û²Û³Û´ÛµÛ¶Û·Û¸Û¹'.indexOf(d)))
    .trim();
}

export function normalizeTempPhone(raw?: string): string {
  const digits = normalizeTempDigits(raw).replace(/[^0-9]/g, '');
  if (!digits) return '';
  return digits.length > 10 ? digits.slice(-10) : digits;
}

export function isTempCodeSyntax(code: string): boolean {
  const upper = normalizeTempDigits(code).toUpperCase();
  return (
    /^[A-Z]\d{3}$/.test(upper) ||
    /^[A-Z]{4}\d{3}$/.test(upper) ||
    /^(TEST|TMPST|TMPPR|TMPTR|TMPAC|TMPLB|LECT)-/.test(upper)
  );
}

export function isTemporaryCodePattern(code: string): boolean {
  const upper = normalizeTempDigits(code).toUpperCase();
  if (/^(TEST|TMPST|TMPPR|TMPTR|TMPAC|TMPLB|LECT)-/.test(upper)) return true;
  if (/^[A-Z]\d{3}$/.test(upper) || /^[A-Z]{4}\d{3}$/.test(upper)) {
    const s = loadStore();
    return s.testAccessAccounts.some((a) => String(a.code || '').toUpperCase() === upper);
  }
  return false;
}

export function getTempAccessAccountByCode(code: string): ExpiringTestAccessAccount | null {
  const s = loadStore();
  const needle = normalizeTempDigits(code).toUpperCase();
  if (!needle) return null;
  return s.testAccessAccounts.find((a) => String(a.code || '').toUpperCase() === needle) || null;
}

export function findActiveTempAccessByPhone(rawPhone: string): ExpiringTestAccessAccount | null {
  const norm = normalizeTempPhone(rawPhone);
  if (norm.length < 8) return null;
  const s = loadStore();
  const now = Date.now();
  return (
    s.testAccessAccounts.find((acc) => {
      if (!acc.visitorPhone) return false;
      if (acc.status === 'revoked' || acc.status === 'disabled' || acc.status === 'promoted' || acc.linkedStudentId) {
        return false;
      }
      if (acc.approvalStatus === 'rejected' || acc.approvalStatus === 'pending' || acc.status === 'pending_approval') {
        return false;
      }
      if (new Date(acc.expiresAt).getTime() < now) return false;
      if (acc.maxUses && acc.usageCount >= acc.maxUses) return false;
      return normalizeTempPhone(acc.visitorPhone) === norm;
    }) || null
  );
}

export function markTempAccessPromoted(
  idOrCode: string,
  permanentStudentId: string,
  permanentStudentCode: string
): ExpiringTestAccessAccount | null {
  const s = loadStore();
  const needle = normalizeTempDigits(idOrCode).toUpperCase();
  const found = s.testAccessAccounts.find(
    (a) => a.id.toUpperCase() === needle || a.code.toUpperCase() === needle
  );
  if (!found) return null;
  found.status = 'promoted';
  found.linkedStudentId = permanentStudentId;
  found.promotedStudentCode = permanentStudentCode;
  found.promotedAt = new Date().toISOString();
  found.activeSessionId = null;
  persistStore();
  return found;
}

export function verifyTemporaryAccessCode(
  code: string,
  opts: {
    expectedRole?: TemporaryAccessRole;
    expectedBranchId?: string;
    expectedGroupId?: string;
    expectedLectureId?: string;
    deviceId?: string;
    deviceName?: string;
    ipAddress?: string;
    sessionId?: string;
    visitorName?: string;
    visitorPhone?: string;
  } = {}
): { valid: boolean; account?: ExpiringTestAccessAccount; reason?: string } {
  const s = loadStore();
  const needle = normalizeTempDigits(code).toUpperCase();
  if (!isTempCodeSyntax(needle)) return { valid: false };

  const found = s.testAccessAccounts.find((a) => a.code.toUpperCase() === needle);
  if (!found) return { valid: false, reason: 'ÙƒÙˆØ¯ Ø§Ù„Ø¯Ø®ÙˆÙ„ Ø§Ù„Ù…Ø¤Ù‚Øª ØºÙŠØ± Ù…ÙˆØ¬ÙˆØ¯.' };

  if (!found.roleType) found.roleType = 'student';
  if (!found.passMode) found.passMode = 'standard_trial';
  if (!found.approvalStatus) found.approvalStatus = 'approved';

  if (found.status === 'promoted' || found.linkedStudentId) {
    return {
      valid: false,
      account: found,
      reason: `ØªÙ…Øª ØªØ±Ù‚ÙŠØ© Ù‡Ø°Ø§ Ø§Ù„ØªØµØ±ÙŠØ­ Ø¥Ù„Ù‰ ÙƒÙˆØ¯ Ø·Ø§Ù„Ø¨ Ø¯Ø§Ø¦Ù… (${found.promotedStudentCode || 'Ø«Ø§Ø¨Øª'}) â€” ÙŠØ±Ø¬Ù‰ Ø§Ù„Ø¯Ø®ÙˆÙ„ Ø¨Ø§Ù„ÙƒÙˆØ¯ Ø§Ù„Ø«Ø§Ø¨Øª Ø§Ù„Ø¬Ø¯ÙŠØ¯.`
    };
  }

  if (opts.expectedRole && found.roleType !== opts.expectedRole) {
    // Allow temp_lab_user on student lab kiosk too, while blocking student code from trainer/accountant/parent logins
    const labCompat = opts.expectedRole === 'student' && found.roleType === 'temp_lab_user';
    if (!labCompat) {
      return {
        valid: false,
        reason: `Ù‡Ø°Ø§ Ø§Ù„ÙƒÙˆØ¯ Ù…Ø®ØµØµ Ù„Ø¯ÙˆØ± (${TEMP_ROLE_AR_LABEL[found.roleType] || found.roleType}) ÙˆÙ„Ø§ ÙŠÙØ³Ù…Ø­ Ø¨Ø§Ø³ØªØ®Ø¯Ø§Ù…Ù‡ Ù‡Ù†Ø§.`
      };
    }
  }

  if (found.status === 'revoked') return { valid: false, reason: 'ØªÙ… Ø¥Ù„ØºØ§Ø¡ ÙƒÙˆØ¯ Ø§Ù„Ø¯Ø®ÙˆÙ„ Ø§Ù„Ù…Ø¤Ù‚Øª Ù…Ù† Ø§Ù„Ø¥Ø¯Ø§Ø±Ø©.' };
  if (found.status === 'disabled') return { valid: false, reason: 'ØªÙ… Ø¥ÙŠÙ‚Ø§Ù ÙƒÙˆØ¯ Ø§Ù„Ø¯Ø®ÙˆÙ„ Ø§Ù„Ù…Ø¤Ù‚Øª Ù…Ø¤Ù‚ØªØ§Ù‹ Ù…Ù† Ø§Ù„Ø¥Ø¯Ø§Ø±Ø©.' };
  if (found.approvalStatus === 'pending' || found.status === 'pending_approval') {
    return { valid: false, reason: 'Ù‡Ø°Ø§ Ø§Ù„ØªØµØ±ÙŠØ­ Ø¨Ø§Ù†ØªØ¸Ø§Ø± Ù…ÙˆØ§ÙÙ‚Ø© Ø§Ù„Ø¥Ø¯Ø§Ø±Ø© Ø§Ù„Ù…Ø³Ø¨Ù‚Ø© Ù‚Ø¨Ù„ Ø§Ù„ØªÙØ¹ÙŠÙ„.' };
  }
  if (found.approvalStatus === 'rejected') {
    return { valid: false, reason: 'ØªÙ… Ø±ÙØ¶ Ø·Ù„Ø¨ Ø§Ù„Ø¯Ø®ÙˆÙ„ Ø§Ù„Ù…Ø³Ø¨Ù‚ Ù„Ù‡Ø°Ø§ Ø§Ù„ØªØµØ±ÙŠØ­.' };
  }

  if (new Date(found.expiresAt).getTime() < Date.now()) {
    found.status = 'expired';
    persistStore();
    return { valid: false, reason: 'Ø§Ù†ØªÙ‡Øª ØµÙ„Ø§Ø­ÙŠØ© ÙƒÙˆØ¯ Ø§Ù„Ø¯Ø®ÙˆÙ„ Ø§Ù„Ù…Ø¤Ù‚Øª.' };
  }

  if (opts.expectedBranchId && found.branchId && opts.expectedBranchId !== 'all' && found.branchId !== opts.expectedBranchId) {
    return { valid: false, reason: `Ù‡Ø°Ø§ Ø§Ù„ØªØµØ±ÙŠØ­ Ù…Ù‚ÙŠØ¯ Ø¨Ø§Ù„ÙØ±Ø¹ (${found.branchName || found.branchId}) ÙÙ‚Ø·.` };
  }
  if (opts.expectedGroupId && found.groupId && found.groupId !== opts.expectedGroupId) {
    return { valid: false, reason: `Ù‡Ø°Ø§ Ø§Ù„ØªØµØ±ÙŠØ­ Ù…Ù‚ÙŠØ¯ Ø¨Ø§Ù„Ù…Ø¬Ù…ÙˆØ¹Ø© (${found.groupName || found.groupId}) ÙÙ‚Ø·.` };
  }
  if (opts.expectedLectureId && found.lectureId && found.lectureId !== opts.expectedLectureId) {
    return { valid: false, reason: `Ù‡Ø°Ø§ Ø§Ù„ØªØµØ±ÙŠØ­ Ù…Ù‚ÙŠØ¯ Ø¨Ø§Ù„Ù…Ø­Ø§Ø¶Ø±Ø© (${found.lectureTitle || found.lectureId}) ÙÙ‚Ø·.` };
  }

  if (found.maxUses && found.usageCount >= found.maxUses) {
    return { valid: false, reason: 'ØªÙ… Ø§Ø³ØªÙ†ÙØ§Ø¯ Ø§Ù„Ø­Ø¯ Ø§Ù„Ø£Ù‚ØµÙ‰ Ù„Ø§Ø³ØªØ®Ø¯Ø§Ù… Ù‡Ø°Ø§ Ø§Ù„ÙƒÙˆØ¯ Ø§Ù„Ù…Ø¤Ù‚Øª.' };
  }

  if (found.singleSession && found.activeSessionId && opts.sessionId && found.activeSessionId !== opts.sessionId) {
    return { valid: false, reason: 'Ù‡Ø°Ø§ Ø§Ù„ØªØµØ±ÙŠØ­ Ù…ÙØªÙˆØ­ Ø­Ø§Ù„ÙŠØ§Ù‹ Ø¹Ù„Ù‰ Ø¬Ù‡Ø§Ø² Ø¢Ø®Ø±.' };
  }

  const nowIso = new Date().toISOString();
  found.usageCount += 1;
  found.lastUsedAt = nowIso;
  if (!found.checkInAt) found.checkInAt = nowIso;
  if (opts.sessionId) found.activeSessionId = opts.sessionId;
  if (opts.visitorName && opts.visitorName.trim()) found.visitorName = String(opts.visitorName).trim();
  if (opts.visitorPhone && opts.visitorPhone.trim()) found.visitorPhone = normalizeTempDigits(opts.visitorPhone);
  if (found.passMode === 'one_lecture' && !found.lectureAttendanceLoggedAt) {
    found.lectureAttendanceLoggedAt = nowIso;
  }

  if (!Array.isArray(found.deviceHistory)) found.deviceHistory = [];
  found.deviceHistory.unshift({
    deviceId: String(opts.deviceId || 'WEB-BROWSER'),
    deviceName: opts.deviceName ? String(opts.deviceName) : undefined,
    ipAddress: opts.ipAddress ? String(opts.ipAddress) : undefined,
    enteredAt: nowIso,
    visitorName: found.visitorName,
    visitorPhone: found.visitorPhone
  });
  found.deviceHistory = found.deviceHistory.slice(0, 30);

  persistStore();
  return { valid: true, account: found };
}

export function verifyTestAccessCode(code: string, expectedBranchId?: string): { valid: boolean; account?: ExpiringTestAccessAccount; reason?: string } {
  return verifyTemporaryAccessCode(code, { expectedBranchId });
}

export function checkoutTemporaryAccessSession(idOrCode: string, deviceId?: string): ExpiringTestAccessAccount | null {
  const s = loadStore();
  const needle = String(idOrCode || '').trim().toUpperCase();
  const found = s.testAccessAccounts.find(
    (a) => a.id.toUpperCase() === needle || a.code.toUpperCase() === needle
  );
  if (!found) return null;
  const nowIso = new Date().toISOString();
  found.checkOutAt = nowIso;
  found.activeSessionId = null;
  if (Array.isArray(found.deviceHistory) && found.deviceHistory.length > 0) {
    const match = deviceId
      ? found.deviceHistory.find((d) => d.deviceId === deviceId && !d.checkedOutAt)
      : found.deviceHistory[0];
    if (match) match.checkedOutAt = nowIso;
  }
  persistStore();
  return found;
}

export function recordSandboxActivity(
  testAccessCode: string,
  branchId: string,
  action: string,
  details: Record<string, any> = {},
  meta?: { roleType?: TemporaryAccessRole; passMode?: TemporaryPassMode }
) {
  const s = loadStore();
  s.sandboxLogs.unshift({
    id: `sbx-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
    testAccessCode,
    roleType: meta?.roleType,
    passMode: meta?.passMode,
    branchId,
    action,
    details,
    timestamp: new Date().toISOString()
  });
  if (s.sandboxLogs.length > 400) s.sandboxLogs = s.sandboxLogs.slice(0, 400);
  persistStore();
}

// =========================================================================
// PER-ENTITY CONFLICT-SAFE SYNC ENGINE
// =========================================================================
export function reconcileEntitySync(input: {
  operationId?: string;
  idempotencyKey: string;
  userId: string;
  deviceId: string;
  branchId: string;
  entityType: SyncEntityType;
  origin: SyncOrigin;
  entityId?: string;
  payload: Record<string, any>;
}): CanonicalSyncRecord {
  const s = loadStore();
  const nowIso = new Date().toISOString();
  const existingByIdem = s.syncRecords[input.idempotencyKey];
  if (existingByIdem && existingByIdem.syncStatus === 'synced') {
    return existingByIdem;
  }

  // Check if another synced record exists for the same entityId with conflicting payload
  const collision = input.entityId
    ? Object.values(s.syncRecords).find(
        (r) =>
          r.entityType === input.entityType &&
          r.entityId === input.entityId &&
          r.idempotencyKey !== input.idempotencyKey &&
          r.syncStatus === 'synced'
      )
    : undefined;

  if (collision) {
    let isConflict = false;
    let reason = '';
    let policyApplied = 'per_entity_safe';

    if (input.entityType === 'payment' || input.entityType === 'expense' || (input.entityType as string) === 'payment_receipt' || (input.entityType as string) === 'receipt') {
      policyApplied = 'financial_append_only_conflict_guard';
      const oldAmt = Number(collision.payload?.amount);
      const newAmt = Number(input.payload?.amount);
      if (oldAmt !== newAmt || collision.payload?.date !== input.payload?.date) {
        isConflict = true;
        reason = 'ØªØ¹Ø§Ø±Ø¶ Ù…Ø§Ù„ÙŠ: Ø³Ø¬Ù„ Ø¯ÙØ¹ Ø¨Ù†ÙØ³ Ø§Ù„Ù…Ø±Ø¬Ø¹ Ø¨Ù…Ø¨Ù„Øº Ø£Ùˆ ØªØ§Ø±ÙŠØ® Ù…Ø®ØªÙ„Ù â€” Ù…ÙÙ†Ø¹ Ø§Ù„ÙƒØªØ§Ø¨Ø© Ø§Ù„ÙÙˆÙ‚ÙŠØ© Ø§Ù„ØµØ§Ù…ØªØ© ÙˆØ­ÙÙˆÙ‘Ù„ Ù„Ù„Ù…Ø±Ø§Ø¬Ø¹Ø© Ø§Ù„ÙŠØ¯ÙˆÙŠØ©.';
      }
    } else if (input.entityType === 'grade' || input.entityType === 'exam') {
      policyApplied = 'grade_preserve_highest_or_review';
      const oldScore = Number(collision.payload?.score ?? collision.payload?.percentage ?? 0);
      const newScore = Number(input.payload?.score ?? input.payload?.percentage ?? 0);
      if (Math.abs(oldScore - newScore) > 0.001) {
        isConflict = true;
        reason = `ØªØ¹Ø§Ø±Ø¶ Ø¯Ø±Ø¬Ø§Øª/Ø§Ø®ØªØ¨Ø§Ø±: Ø§Ù„Ø¯Ø±Ø¬Ø© Ø§Ù„Ù…Ø³Ø¬Ù„Ø© (${oldScore}) ØªØ®ØªÙ„Ù Ø¹Ù† Ø§Ù„ÙˆØ§Ø±Ø¯Ø© (${newScore}) â€” Ø¨Ø§Ù†ØªØ¸Ø§Ø± Ø§Ø¹ØªÙ…Ø§Ø¯ Ø§Ù„Ù…Ø¯Ø±Ø¨.`;
      }
    } else if (input.entityType === 'submission' || input.entityType === 'homework') {
      policyApplied = 'submission_version_preserve';
      if (collision.payload?.sha256 && input.payload?.sha256 && collision.payload.sha256 !== input.payload.sha256) {
        isConflict = true;
        reason = 'ØªØ¹Ø§Ø±Ø¶ ØªØ³Ù„ÙŠÙ… Ù…Ù„Ù: ÙŠÙˆØ¬Ø¯ Ù…Ù„Ù Ø³Ø§Ø¨Ù‚ Ø¨Ø¨ØµÙ…Ø© Ù…Ø®ØªÙ„ÙØ© â€” ÙŠØ±Ø¬Ù‰ Ø§Ø®ØªÙŠØ§Ø± Ø§Ù„Ø§Ø­ØªÙØ§Ø¸ Ø¨Ø§Ù„Ù†Ø³Ø®ØªÙŠÙ† Ø£Ùˆ Ø§Ø³ØªØ¨Ø¯Ø§Ù„ Ø§Ù„Ù†Ø³Ø®Ø©.';
      }
    } else if (input.entityType === 'attendance') {
      policyApplied = 'attendance_idempotent_union';
      // Present overrides unknown cleanly; conflicting different statuses flagged
      if (collision.payload?.status && input.payload?.status && collision.payload.status !== input.payload.status && collision.payload.status === 'present') {
        isConflict = false;
      }
    }

    if (isConflict) {
      const conflictRecord: CanonicalSyncRecord = {
        operationId: input.operationId || `op-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
        idempotencyKey: input.idempotencyKey,
        userId: input.userId,
        deviceId: input.deviceId,
        branchId: input.branchId,
        entityType: input.entityType,
        origin: input.origin,
        entityId: input.entityId,
        createdAt: existingByIdem?.createdAt || nowIso,
        updatedAt: nowIso,
        syncStatus: 'conflict',
        retryCount: (existingByIdem?.retryCount || 0) + 1,
        errorDetails: reason,
        payload: input.payload,
        conflictDetails: {
          reason,
          policyApplied,
          existingSnapshot: collision.payload,
          incomingSnapshot: input.payload
        }
      };
      s.syncRecords[input.idempotencyKey] = conflictRecord;
      persistStore();
      return conflictRecord;
    }
  }

  const syncedRecord: CanonicalSyncRecord = {
    operationId: input.operationId || `op-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
    idempotencyKey: input.idempotencyKey,
    userId: input.userId,
    deviceId: input.deviceId,
    branchId: input.branchId,
    entityType: input.entityType,
    origin: input.origin,
    entityId: input.entityId,
    createdAt: existingByIdem?.createdAt || nowIso,
    updatedAt: nowIso,
    syncStatus: 'synced',
    retryCount: existingByIdem?.retryCount || 0,
    payload: input.payload
  };
  s.syncRecords[input.idempotencyKey] = syncedRecord;
  persistStore();
  return syncedRecord;
}

export function listSyncConflicts(branchFilter?: string) {
  const s = loadStore();
  return Object.values(s.syncRecords)
    .filter((r) => r.syncStatus === 'conflict' && (!branchFilter || branchFilter === 'all' || r.branchId === branchFilter))
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
}

export function resolveSyncConflictRecord(
  operationIdOrKey: string,
  choice: 'keep_existing' | 'accept_incoming' | 'keep_both',
  actor: { id: string; name: string }
) {
  const s = loadStore();
  const target = Object.values(s.syncRecords).find(
    (r) => r.operationId === operationIdOrKey || r.idempotencyKey === operationIdOrKey
  );
  if (!target) return null;
  target.syncStatus = 'synced';
  target.updatedAt = new Date().toISOString();
  target.errorDetails = undefined;
  if (target.conflictDetails) {
    target.conflictDetails.resolvedBy = actor.name;
    target.conflictDetails.resolvedAt = target.updatedAt;
    target.conflictDetails.resolutionChoice = choice;
  }
  persistStore();
  return target;
}

// =========================================================================
// LAB WORKSPACE SUBMISSIONS (Â«Ø­ÙØ¸ ÙˆØªØ³Ù„ÙŠÙ… Ø¥Ù„Ù‰ Ø§Ù„Ù†Ø¬Ø§Ø­Â»)
// =========================================================================
export function recordLabSubmission(input: Omit<LabSubmissionRecord, 'submissionId' | 'submittedAt' | 'updatedAt' | 'version'>) {
  const s = loadStore();
  const existing = s.submissions.find((sub) => sub.idempotencyKey === input.idempotencyKey);
  if (existing) {
    if (input.driveFileId && !existing.driveFileId) {
      existing.driveFileId = input.driveFileId;
      existing.driveWebViewLink = input.driveWebViewLink;
      existing.syncStatus = 'synced';
      existing.updatedAt = new Date().toISOString();
      persistStore();
    }
    return existing;
  }
  const previousVersions = s.submissions.filter(
    (sub) => sub.studentCode === input.studentCode && sub.fileName === input.fileName
  );
  const nowIso = new Date().toISOString();
  const record: LabSubmissionRecord = {
    ...input,
    submissionId: `sub-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
    version: previousVersions.length + 1,
    submittedAt: nowIso,
    updatedAt: nowIso
  };
  s.submissions.unshift(record);
  if (s.submissions.length > 1000) s.submissions = s.submissions.slice(0, 1000);
  persistStore();
  return record;
}

export function listLabSubmissions(filters: { branchId?: string; studentCode?: string; groupId?: string } = {}) {
  const s = loadStore();
  return s.submissions.filter((sub) => {
    if (filters.branchId && filters.branchId !== 'all' && sub.branchId !== filters.branchId) return false;
    if (filters.studentCode && sub.studentCode.toUpperCase() !== filters.studentCode.toUpperCase()) return false;
    if (filters.groupId && sub.groupId !== filters.groupId) return false;
    return true;
  });
}
