import fs from 'fs';
import path from 'path';
import os from 'os';
import crypto from 'crypto';

/**
 * Local-First Instant Auto-Save, Auto-Discovery, Persistent syncOutbox & Student Media Inbox Engine
 *
 * - Dynamically discovers ALL entity collections present in the live database (zero hardcoded lock-in).
 * - Normalizes canonical entity codes (student code, exam code, receipt number, certificate serial, etc.)
 *   plus `updatedAt` and monotonic `version` for conflict-safe delta sync.
 * - Persists `syncOutbox` (`pending` | `synced` | `conflict`) atomically on disk so abrupt PC shutdowns
 *   never lose pending cloud deltas.
 * - Stages external student submissions/photos/scans in a local Media Inbox keyed by
 *   `studentCode` + `targetCode`, ready for lightweight metadata sync to Firebase and heavy archiving to Google Drive.
 */

export type SyncOutboxStatus = 'pending' | 'synced' | 'conflict';

export interface SyncOutboxEntry {
  id: string;
  collection: string;
  entityId: string;
  canonicalCode: string;
  operation: 'upsert' | 'delete' | 'collection_delta';
  version: number;
  updatedAt: string;
  status: SyncOutboxStatus;
  attempts: number;
  triggerEvent: string;
  lastError?: string;
  conflictDetails?: string;
  createdAt: string;
  syncedAt?: string;
}

export interface MediaInboxEntry {
  id: string;
  studentCode: string;
  studentName?: string;
  targetCode: string;
  targetType: 'exam' | 'assignment' | 'homework' | 'photo' | 'scan' | 'other';
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  sha256: string;
  localRelativePath?: string;
  archiveStatus: 'staged_local' | 'archived_drive';
  driveFileId?: string;
  driveWebViewLink?: string;
  notes?: string;
  version: number;
  createdAt: string;
  updatedAt: string;
  archivedAt?: string;
}

const isServerlessRuntime = Boolean(
  process.env.Cloud ||
  process.env.AWS_LAMBDA_FUNCTION_NAME ||
  process.env.VERCEL_ENV ||
  process.cwd().startsWith('/var/task') ||
  process.cwd() === '/'
);

function isWritableDirSafe(dirPath: string): boolean {
  try {
    fs.mkdirSync(dirPath, { recursive: true });
    const probe = path.join(dirPath, `.probe_${process.pid}_${Date.now()}`);
    fs.writeFileSync(probe, 'ok', 'utf-8');
    fs.unlinkSync(probe);
    return true;
  } catch {
    return false;
  }
}

let cachedLabStorageRoot: string | null = null;
export function resolveLabStoragePaths(): { rootDir: string; dataDir: string; mediaInboxDir: string; isLabDriveE: boolean } {
  if (process.env.NAGAH_LAB_STORAGE_ROOT && process.env.NAGAH_LAB_STORAGE_ROOT.trim()) {
    const custom = path.resolve(process.env.NAGAH_LAB_STORAGE_ROOT.trim());
    if (isWritableDirSafe(custom)) {
      const d = path.join(custom, 'data');
      const m = path.join(custom, 'media-inbox');
      isWritableDirSafe(d);
      isWritableDirSafe(m);
      return { rootDir: custom, dataDir: d, mediaInboxDir: m, isLabDriveE: custom.toUpperCase().startsWith('E:') };
    }
  }

  // On Windows student/trainer lab machines, prefer E:\NagahLab (data + media-inbox) if E:\ exists & is writable;
  // otherwise safely fall back to configured NAGAH_LOCAL_DATA_DIR or AppData/userData.
  if (!isServerlessRuntime && process.platform === 'win32') {
    if (!cachedLabStorageRoot) {
      const eRoot = 'E:\\NagahLab';
      if (fs.existsSync('E:\\') && !fs.existsSync('H:\\Ù…Ù†ØµØ©\\NAGAH') && isWritableDirSafe(eRoot)) {
        cachedLabStorageRoot = eRoot;
      } else {
        cachedLabStorageRoot = '__FALLBACK__';
      }
    }
    if (cachedLabStorageRoot && cachedLabStorageRoot !== '__FALLBACK__') {
      const d = path.join(cachedLabStorageRoot, 'data');
      const m = path.join(cachedLabStorageRoot, 'media-inbox');
      isWritableDirSafe(d);
      isWritableDirSafe(m);
      return { rootDir: cachedLabStorageRoot, dataDir: d, mediaInboxDir: m, isLabDriveE: true };
    }
  }

  const baseDataDir = getRuntimeDataDir();
  const mediaDir = path.join(baseDataDir, 'media_inbox');
  return { rootDir: path.dirname(baseDataDir), dataDir: baseDataDir, mediaInboxDir: mediaDir, isLabDriveE: false };
}

function getRuntimeDataDir(): string {
  if (process.env.NAGAH_LOCAL_DATA_DIR && process.env.NAGAH_LOCAL_DATA_DIR.trim()) {
    const resolved = path.resolve(process.env.NAGAH_LOCAL_DATA_DIR.trim());
    if (isWritableDirSafe(resolved)) return resolved;
  }
  if (isServerlessRuntime) {
    return path.join(os.tmpdir(), 'nagah_data');
  }
  const cwdData = path.join(process.cwd(), 'data');
  if (isWritableDirSafe(cwdData)) return cwdData;
  const appData = process.env.LOCALAPPDATA || process.env.APPDATA || os.tmpdir();
  return path.join(appData, 'NagahLab', 'data');
}

function getOutboxFilePath(): string {
  return path.join(resolveLabStoragePaths().dataDir, 'sync_outbox.json');
}

function getMediaInboxDir(): string {
  return resolveLabStoragePaths().mediaInboxDir;
}

function getMediaInboxIndexPath(): string {
  return path.join(getMediaInboxDir(), 'index.json');
}

const EPHEMERAL_EXCLUDED_COLLECTIONS = new Set<string>([
  'deviceCommands',
  'devices',
  'auditLogs'
]);

export const MAJOR_SYNC_COLLECTIONS = new Set<string>([
  'groups',
  'exams',
  'questions',
  'examResults',
  'sessionGrades',
  'payments',
  'expenses',
  'trainerSettlements',
  'ownerWithdrawals',
  'certificates',
  'certificateTemplates',
  'trainerAttestations',
  'trainees',
  'trainers',
  'courses',
  'attendance',
  'assignments',
  'homeworkSubmissions',
  'notifications',
  'wallPosts',
  'portalMessages',
  'settings'
]);

/**
 * Dynamically discovers every entity collection present in the live database object
 * (arrays and structured record maps) without relying on a static hardcoded list.
 */
export function discoverDatabaseCollections(dbData: Record<string, any> | null | undefined): Array<{
  name: string;
  kind: 'array' | 'object';
  count: number;
}> {
  if (!dbData || typeof dbData !== 'object') return [];
  const discovered: Array<{ name: string; kind: 'array' | 'object'; count: number }> = [];
  for (const [key, val] of Object.entries(dbData)) {
    if (!key || key.startsWith('_') || EPHEMERAL_EXCLUDED_COLLECTIONS.has(key)) continue;
    if (Array.isArray(val)) {
      discovered.push({ name: key, kind: 'array', count: val.length });
    } else if (val && typeof val === 'object') {
      discovered.push({ name: key, kind: 'object', count: Object.keys(val).length });
    }
  }
  return discovered.sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * Resolves the canonical business code for any entity record across all collections.
 */
export function resolveCanonicalEntityCode(collection: string, record: any): string {
  if (!record || typeof record !== 'object') return `${collection}:root`;
  const col = String(collection || '').toLowerCase();
  const pick = (...vals: any[]): string => {
    for (const v of vals) {
      if (v !== undefined && v !== null && String(v).trim().length > 0) {
        return String(v).trim();
      }
    }
    return '';
  };

  if (col === 'payments') {
    return pick(record.receiptNumber, record.code, record.id) || `pay:${Date.now()}`;
  }
  if (col === 'certificates') {
    return pick(record.serialNumber, record.certificateNumber, record.code, record.id) || `cert:${Date.now()}`;
  }
  if (col === 'trainerattestations') {
    return pick(record.attestationNumber, record.serialNumber, record.id) || `att:${Date.now()}`;
  }
  if (col === 'homeworksubmissions' || col === 'examresults') {
    const stu = pick(record.traineeCode, record.studentCode, record.traineeId);
    const tgt = pick(record.examId, record.assignmentId, record.targetCode, record.id);
    if (stu && tgt) return `${stu}:${tgt}`;
  }
  if (col === 'attendance') {
    const stu = pick(record.traineeCode, record.traineeId);
    const dt = pick(record.date, record.sessionDate);
    if (stu && dt) return `${stu}:${dt}`;
  }
  return (
    pick(
      record.code,
      record.serialNumber,
      record.receiptNumber,
      record.attestationNumber,
      record.traineeCode,
      record.studentCode,
      record.id
    ) || `${collection}:delta`
  );
}

/**
 * Clock-skew safe timestamp clamp: rejects drifted client clocks > 5 minutes into the future
 * and ensures monotonic progression relative to previous record timestamp.
 */
const MAX_CLOCK_SKEW_MS = 5 * 60 * 1000;

export function normalizeClockSkewSafeIso(candidateIso?: string, previousIso?: string): {
  iso: string;
  clockSkewDetected: boolean;
} {
  const serverNow = Date.now();
  const prevMs = previousIso ? Date.parse(String(previousIso)) || 0 : 0;
  const candMs = candidateIso ? Date.parse(String(candidateIso)) || 0 : serverNow;

  let clockSkewDetected = false;
  let safeMs = candMs > 0 ? candMs : serverNow;
  if (safeMs - serverNow > MAX_CLOCK_SKEW_MS) {
    clockSkewDetected = true;
    safeMs = serverNow;
  }
  if (prevMs > 0 && safeMs <= prevMs && prevMs - serverNow <= MAX_CLOCK_SKEW_MS) {
    safeMs = prevMs + 1;
  }
  return { iso: new Date(safeMs).toISOString(), clockSkewDetected };
}

/**
 * Stamps monotonic `version` and clock-skew-safe ISO `updatedAt` onto an entity record before local persistence.
 */
export function stampConflictMetadata<T extends Record<string, any>>(record: T, previous?: any): T {
  if (!record || typeof record !== 'object') return record;
  const prevVer = Number(previous?.version ?? record.version ?? 0);
  const nextVer = Number.isFinite(prevVer) && prevVer >= 0 ? Math.floor(prevVer) + 1 : 1;
  const { iso } = normalizeClockSkewSafeIso(undefined, previous?.updatedAt || (record as any).updatedAt);
  (record as any).version = nextVer;
  (record as any).updatedAt = iso;
  return record;
}

/**
 * Maps an API mutation path (POST/PUT/PATCH/DELETE) to the corresponding database collection(s).
 */
export function inferMutatedCollectionsFromRoute(routePath: string): {
  collections: string[];
  isMajorEvent: boolean;
  triggerEvent: string;
} {
  const clean = String(routePath || '').toLowerCase().replace(/^\/api/, '').split('?')[0];
  const cols = new Set<string>();
  let triggerEvent = 'mutation';

  if (clean.includes('/trainees') || clean.includes('/public/register')) {
    cols.add('trainees');
    triggerEvent = 'trainee_updated';
  }
  if (clean.includes('/trainers')) {
    cols.add('trainers');
    triggerEvent = 'trainer_updated';
  }
  if (clean.includes('/groups')) {
    cols.add('groups');
    triggerEvent = 'group_updated';
  }
  if (clean.includes('/courses')) {
    cols.add('courses');
    triggerEvent = 'course_updated';
  }
  if (clean.includes('/programs')) {
    cols.add('programs');
    triggerEvent = 'program_updated';
  }
  if (clean.includes('/branches')) {
    cols.add('branches');
    triggerEvent = 'branch_updated';
  }
  if (clean.includes('/payments') || clean.includes('/quick-pay') || clean.includes('/finance')) {
    cols.add('payments');
    cols.add('trainees');
    triggerEvent = 'finance_payment';
  }
  if (clean.includes('/expenses')) {
    cols.add('expenses');
    triggerEvent = 'finance_expense';
  }
  if (clean.includes('/settlements')) {
    cols.add('trainerSettlements');
    cols.add('trainers');
    triggerEvent = 'trainer_settlement';
  }
  if (clean.includes('/exams') && (clean.includes('/results') || clean.includes('/submit') || clean.includes('/evaluations'))) {
    cols.add('examResults');
    cols.add('exams');
    triggerEvent = 'exam_graded';
  } else if (clean.includes('/exams')) {
    cols.add('exams');
    cols.add('questions');
    triggerEvent = 'exam_updated';
  }
  if (clean.includes('/question-bank')) {
    cols.add('questions');
    triggerEvent = 'question_bank_updated';
  }
  if (clean.includes('/sessions/grades')) {
    cols.add('sessionGrades');
    triggerEvent = 'session_graded';
  }
  if (clean.includes('/attendance')) {
    cols.add('attendance');
    triggerEvent = 'attendance_recorded';
  }
  if (clean.includes('/certificates')) {
    cols.add('certificates');
    triggerEvent = 'certificate_issued';
  }
  if (clean.includes('/certificate-templates')) {
    cols.add('certificateTemplates');
    triggerEvent = 'certificate_template_updated';
  }
  if (clean.includes('/attestations')) {
    cols.add('trainerAttestations');
    triggerEvent = 'attestation_issued';
  }
  if (clean.includes('/points')) {
    cols.add('pointTransactions');
    cols.add('trainees');
    triggerEvent = 'points_updated';
  }
  if (clean.includes('/assignments')) {
    cols.add('assignments');
    triggerEvent = 'assignment_updated';
  }
  if (clean.includes('/homeworks') || clean.includes('/homework') || clean.includes('/media-inbox')) {
    cols.add('homeworkSubmissions');
    triggerEvent = 'submission_updated';
  }
  if (clean.includes('/notifications')) {
    cols.add('notifications');
    triggerEvent = 'notification_state_updated';
  }
  if (clean.includes('/wall')) {
    cols.add('wallPosts');
    triggerEvent = 'announcement_updated';
  }
  if (clean.includes('/messages')) {
    cols.add('portalMessages');
    triggerEvent = 'message_updated';
  }
  if (clean.includes('/recaps') || clean.includes('/lecture-recaps')) {
    cols.add('lectureRecaps');
    triggerEvent = 'recap_updated';
  }
  if (clean.includes('/settings')) {
    cols.add('settings');
    triggerEvent = 'settings_updated';
  }
  if (clean.includes('/auth/users')) {
    cols.add('users');
    triggerEvent = 'user_updated';
  }
  if (clean.includes('/schedules')) {
    cols.add('schedules');
    cols.add('labSchedules');
    triggerEvent = 'schedule_updated';
  }

  const list = Array.from(cols);
  const isMajorEvent = list.some((c) => MAJOR_SYNC_COLLECTIONS.has(c));
  return { collections: list, isMajorEvent, triggerEvent };
}

function writeJsonAtomicSafe(filePath: string, data: unknown): void {
  try {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    const tmp = `${filePath}.${process.pid}.${Date.now()}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf-8');
    fs.renameSync(tmp, filePath);
  } catch (err) {
    try {
      fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
    } catch {
      console.warn('[LocalFirstSync] Could not persist file:', filePath, (err as any)?.message || err);
    }
  }
}

function readJsonArraySafe<T>(filePath: string): T[] {
  try {
    if (!fs.existsSync(filePath)) return [];
    const raw = fs.readFileSync(filePath, 'utf-8').replace(/^\uFEFF/, '').trim();
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function sanitizeSegment(raw: string, fallback: string): string {
  const clean = String(raw || '')
    .replace(/[<>:"/\\|?*\x00-\x1f]/g, '_')
    .replace(/\.\./g, '_')
    .replace(/\s+/g, '_')
    .trim()
    .slice(0, 64);
  return clean || fallback;
}

class LocalFirstSyncEngine {
  private outbox: SyncOutboxEntry[] = [];
  private mediaInbox: MediaInboxEntry[] = [];
  private loaded = false;
  private lastLocalSaveAt: string | null = null;
  private lastCloudFlushAt: string | null = null;
  private lastFlushReason: string | null = null;

  private ensureLoaded() {
    if (this.loaded) return;
    this.loaded = true;
    this.outbox = readJsonArraySafe<SyncOutboxEntry>(getOutboxFilePath());
    this.mediaInbox = readJsonArraySafe<MediaInboxEntry>(getMediaInboxIndexPath());
  }

  private persistOutbox() {
    // Retain all pending/conflict entries + last 50 synced entries for auditability
    const active = this.outbox.filter((e) => e.status !== 'synced');
    const recentSynced = this.outbox.filter((e) => e.status === 'synced').slice(0, 50);
    this.outbox = [...active, ...recentSynced];
    writeJsonAtomicSafe(getOutboxFilePath(), this.outbox);
  }

  private persistMediaInbox() {
    if (this.mediaInbox.length > 500) {
      this.mediaInbox = this.mediaInbox.slice(0, 500);
    }
    writeJsonAtomicSafe(getMediaInboxIndexPath(), this.mediaInbox);
  }

  public recordLocalSaveTimestamp() {
    this.lastLocalSaveAt = new Date().toISOString();
  }

  public enqueueMutation(params: {
    collection: string;
    entityId?: string;
    canonicalCode?: string;
    operation?: 'upsert' | 'delete' | 'collection_delta';
    version?: number;
    updatedAt?: string;
    triggerEvent?: string;
    incomingVersion?: number;
  }): SyncOutboxEntry {
    this.ensureLoaded();
    const entityId = String(params.entityId || `${params.collection}:delta`);
    const canonicalCode = String(params.canonicalCode || entityId);

    const existingIdx = this.outbox.findIndex(
      (e) =>
        e.status !== 'synced' &&
        e.collection === params.collection &&
        (e.entityId === entityId || (canonicalCode && e.canonicalCode === canonicalCode))
    );

    const prevIso = existingIdx >= 0 ? this.outbox[existingIdx].updatedAt : undefined;
    const { iso: nowIso, clockSkewDetected } = normalizeClockSkewSafeIso(params.updatedAt, prevIso);

    if (existingIdx >= 0) {
      const existing = this.outbox[existingIdx];
      const nextVersion = Math.max(
        Number(existing.version || 0) + 1,
        Number(params.version || 0)
      );
      let status: SyncOutboxStatus = existing.status === 'conflict' ? 'conflict' : 'pending';
      let conflictDetails = existing.conflictDetails;

      if (
        params.incomingVersion !== undefined &&
        Number.isFinite(params.incomingVersion) &&
        params.incomingVersion < existing.version
      ) {
        status = 'conflict';
        conflictDetails = `Stale incoming version (${params.incomingVersion}) < local version (${existing.version})`;
      } else if (clockSkewDetected) {
        conflictDetails = `Clock skew (>5m future drift) clamped to monotonic server time (${nowIso})`;
      }

      const updated: SyncOutboxEntry = {
        ...existing,
        canonicalCode,
        operation: params.operation || existing.operation,
        version: nextVersion,
        updatedAt: nowIso,
        status,
        conflictDetails,
        triggerEvent: params.triggerEvent || existing.triggerEvent
      };
      this.outbox[existingIdx] = updated;
      this.persistOutbox();
      return updated;
    }

    const entry: SyncOutboxEntry = {
      id: `outbox-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      collection: params.collection,
      entityId,
      canonicalCode,
      operation: params.operation || 'collection_delta',
      version: Math.max(1, Number(params.version) || 1),
      updatedAt: nowIso,
      status: 'pending',
      attempts: 0,
      triggerEvent: params.triggerEvent || 'mutation',
      createdAt: nowIso
    };
    this.outbox.unshift(entry);
    this.persistOutbox();
    return entry;
  }

  public markCollectionsSynced(flushedCollections: string[], failedCollections: string[], reason: string) {
    this.ensureLoaded();
    const flushedSet = new Set(flushedCollections || []);
    const failedSet = new Set(failedCollections || []);
    const nowIso = new Date().toISOString();
    let changed = false;

    for (const entry of this.outbox) {
      if (entry.status !== 'pending') continue;
      if (flushedSet.has(entry.collection) || (entry.collection === 'wallPosts' && flushedSet.has('wall_live_delta'))) {
        entry.status = 'synced';
        entry.syncedAt = nowIso;
        entry.lastError = undefined;
        changed = true;
      } else if (failedSet.has(entry.collection)) {
        entry.attempts = (entry.attempts || 0) + 1;
        entry.lastError = `Sync deferred (${reason})`;
        changed = true;
      }
    }

    if (flushedSet.size > 0) {
      this.lastCloudFlushAt = nowIso;
      this.lastFlushReason = reason;
    }
    if (changed) {
      this.persistOutbox();
    }
  }

  public resolveConflict(entryId: string, resolution: 'keep_local' | 'mark_synced'): SyncOutboxEntry | null {
    this.ensureLoaded();
    const item = this.outbox.find((e) => e.id === entryId);
    if (!item) return null;
    const nowIso = new Date().toISOString();
    if (resolution === 'keep_local') {
      item.status = 'pending';
      item.version = (item.version || 1) + 1;
      item.updatedAt = nowIso;
      item.conflictDetails = undefined;
    } else {
      item.status = 'synced';
      item.syncedAt = nowIso;
      item.conflictDetails = undefined;
    }
    this.persistOutbox();
    return item;
  }

  public getOutboxEntries(): SyncOutboxEntry[] {
    this.ensureLoaded();
    return [...this.outbox];
  }

  public getPendingCollections(): string[] {
    this.ensureLoaded();
    return Array.from(
      new Set(this.outbox.filter((e) => e.status === 'pending').map((e) => e.collection))
    );
  }

  public stageStudentMediaItem(params: {
    studentCode: string;
    studentName?: string;
    targetCode: string;
    targetType?: MediaInboxEntry['targetType'];
    fileName: string;
    mimeType?: string;
    fileBuffer?: Buffer | null;
    driveFileId?: string;
    driveWebViewLink?: string;
    notes?: string;
  }): MediaInboxEntry {
    this.ensureLoaded();
    const nowIso = new Date().toISOString();
    const cleanStudent = sanitizeSegment(params.studentCode.toUpperCase(), 'STD');
    const cleanTarget = sanitizeSegment(params.targetCode, 'GENERAL');
    const cleanFileName = sanitizeSegment(params.fileName, `upload_${Date.now()}.bin`);
    const targetType: MediaInboxEntry['targetType'] =
      params.targetType && ['exam', 'assignment', 'homework', 'photo', 'scan', 'other'].includes(params.targetType)
        ? params.targetType
        : 'assignment';

    let sha256 = '';
    let sizeBytes = 0;
    let localRelativePath: string | undefined = undefined;

    if (params.fileBuffer && params.fileBuffer.length > 0) {
      sizeBytes = params.fileBuffer.length;
      sha256 = crypto.createHash('sha256').update(params.fileBuffer).digest('hex');
      const rel = path.join(cleanStudent, cleanTarget, `${Date.now()}_${cleanFileName}`);
      const absPath = path.join(getMediaInboxDir(), rel);
      try {
        fs.mkdirSync(path.dirname(absPath), { recursive: true });
        fs.writeFileSync(absPath, params.fileBuffer);
        localRelativePath = rel.replace(/\\/g, '/');
      } catch (err) {
        console.warn('[MediaInbox] Local disk stage warning:', (err as any)?.message || err);
      }
    }

    const existing = this.mediaInbox.find(
      (m) =>
        m.studentCode === cleanStudent &&
        m.targetCode === cleanTarget &&
        m.fileName === cleanFileName
    );
    const nextVersion = existing ? (existing.version || 1) + 1 : 1;
    const isAlreadyDrive = Boolean(params.driveFileId);

    const entry: MediaInboxEntry = {
      id: existing?.id || `inbox-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      studentCode: cleanStudent,
      studentName: params.studentName ? String(params.studentName).trim().slice(0, 120) : existing?.studentName,
      targetCode: cleanTarget,
      targetType,
      fileName: cleanFileName,
      mimeType: String(params.mimeType || 'application/octet-stream').slice(0, 100),
      sizeBytes,
      sha256,
      localRelativePath: localRelativePath || existing?.localRelativePath,
      archiveStatus: isAlreadyDrive ? 'archived_drive' : 'staged_local',
      driveFileId: params.driveFileId || existing?.driveFileId,
      driveWebViewLink: params.driveWebViewLink || existing?.driveWebViewLink,
      notes: params.notes ? String(params.notes).trim().slice(0, 500) : existing?.notes,
      version: nextVersion,
      createdAt: existing?.createdAt || nowIso,
      updatedAt: nowIso,
      archivedAt: isAlreadyDrive ? nowIso : existing?.archivedAt
    };

    this.mediaInbox = [entry, ...this.mediaInbox.filter((m) => m.id !== entry.id)];
    this.persistMediaInbox();

    this.enqueueMutation({
      collection: 'homeworkSubmissions',
      entityId: entry.id,
      canonicalCode: `${cleanStudent}:${cleanTarget}`,
      operation: 'upsert',
      version: nextVersion,
      updatedAt: nowIso,
      triggerEvent: 'student_media_inbox'
    });

    return entry;
  }

  public listMediaInbox(filters?: { studentCode?: string; targetCode?: string; status?: string }): MediaInboxEntry[] {
    this.ensureLoaded();
    let list = [...this.mediaInbox];
    if (filters?.studentCode) {
      const sc = filters.studentCode.trim().toUpperCase();
      list = list.filter((m) => m.studentCode.toUpperCase() === sc);
    }
    if (filters?.targetCode) {
      const tc = filters.targetCode.trim().toLowerCase();
      list = list.filter((m) => m.targetCode.toLowerCase() === tc);
    }
    if (filters?.status) {
      list = list.filter((m) => m.archiveStatus === filters.status);
    }
    return list;
  }

  public getMediaInboxEntryById(id: string): { entry: MediaInboxEntry; absolutePath?: string } | null {
    this.ensureLoaded();
    const entry = this.mediaInbox.find((m) => m.id === id);
    if (!entry) return null;
    let absolutePath: string | undefined = undefined;
    if (entry.localRelativePath) {
      const root = path.resolve(getMediaInboxDir());
      const resolved = path.resolve(root, entry.localRelativePath);
      if (resolved.startsWith(root + path.sep) && fs.existsSync(resolved)) {
        absolutePath = resolved;
      }
    }
    return { entry, absolutePath };
  }

  public markMediaInboxArchived(id: string, driveFileId: string, driveWebViewLink?: string): MediaInboxEntry | null {
    this.ensureLoaded();
    const entry = this.mediaInbox.find((m) => m.id === id);
    if (!entry) return null;
    const nowIso = new Date().toISOString();
    entry.archiveStatus = 'archived_drive';
    entry.driveFileId = String(driveFileId || '').trim();
    if (driveWebViewLink) entry.driveWebViewLink = String(driveWebViewLink).trim();
    entry.archivedAt = nowIso;
    entry.updatedAt = nowIso;
    entry.version = (entry.version || 1) + 1;
    this.persistMediaInbox();
    return entry;
  }

  public getStatusSnapshot(dbData: Record<string, any> | null | undefined) {
    this.ensureLoaded();
    const collections = discoverDatabaseCollections(dbData);
    const pending = this.outbox.filter((e) => e.status === 'pending').length;
    const synced = this.outbox.filter((e) => e.status === 'synced').length;
    const conflicts = this.outbox.filter((e) => e.status === 'conflict').length;
    const stagedMedia = this.mediaInbox.filter((m) => m.archiveStatus === 'staged_local').length;
    const archivedMedia = this.mediaInbox.filter((m) => m.archiveStatus === 'archived_drive').length;
    return {
      discoveredCollectionsCount: collections.length,
      collections,
      outbox: {
        pending,
        synced,
        conflicts,
        pendingCollections: this.getPendingCollections(),
        recentItems: this.outbox.slice(0, 25)
      },
      mediaInbox: {
        total: this.mediaInbox.length,
        stagedLocal: stagedMedia,
        archivedDrive: archivedMedia
      },
      lastLocalSaveAt: this.lastLocalSaveAt,
      lastCloudFlushAt: this.lastCloudFlushAt,
      lastFlushReason: this.lastFlushReason,
      storagePaths: resolveLabStoragePaths(),
      storageGuardrails: this.runLabStorageGuardrails({ dryRun: true })
    };
  }

  /**
   * E:\NagahLab Storage & Cleanup Guardrails:
   * - Calculates media-inbox & data directory usage safely.
   * - When `dryRun` is false, prunes ONLY local temp/staged files that are ALREADY confirmed `archived_drive`
   *   and older than `retentionDays` (default 30 days). NEVER touches active DB files or unarchived student work!
   */
  public runLabStorageGuardrails(opts?: { dryRun?: boolean; retentionDays?: number; maxInboxMB?: number }): {
    rootDir: string;
    isLabDriveE: boolean;
    mediaInboxBytes: number;
    mediaInboxMB: number;
    maxInboxMB: number;
    overSoftCap: boolean;
    prunedCount: number;
    freedBytes: number;
  } {
    this.ensureLoaded();
    const paths = resolveLabStoragePaths();
    const retentionDays = Math.max(7, Number(opts?.retentionDays || 30));
    const maxInboxMB = Math.max(100, Number(opts?.maxInboxMB || 1024));
    const cutoffMs = Date.now() - retentionDays * 24 * 60 * 60 * 1000;
    let totalBytes = 0;
    let prunedCount = 0;
    let freedBytes = 0;

    for (const item of this.mediaInbox) {
      if (!item?.localRelativePath) continue;
      const fullPath = path.join(paths.mediaInboxDir, item.localRelativePath);
      try {
        if (!fs.existsSync(fullPath)) continue;
        const st = fs.statSync(fullPath);
        totalBytes += st.size;
        const archivedAtMs = Date.parse(String(item.archivedAt || item.updatedAt || '')) || 0;
        if (
          !opts?.dryRun &&
          item.archiveStatus === 'archived_drive' &&
          item.driveFileId &&
          archivedAtMs > 0 &&
          archivedAtMs < cutoffMs
        ) {
          fs.unlinkSync(fullPath);
          prunedCount++;
          freedBytes += st.size;
          totalBytes = Math.max(0, totalBytes - st.size);
        }
      } catch {}
    }

    const mediaInboxMB = Number((totalBytes / (1024 * 1024)).toFixed(2));
    return {
      rootDir: paths.rootDir,
      isLabDriveE: paths.isLabDriveE,
      mediaInboxBytes: totalBytes,
      mediaInboxMB,
      maxInboxMB,
      overSoftCap: mediaInboxMB >= maxInboxMB,
      prunedCount,
      freedBytes
    };
  }

  /**
   * Matches an entity in a collection array by canonical code or ID and compares freshness via `(version, updatedAt)`.
   */
  public findMatchingEntityByCode(list: any[] | undefined, collection: string, codeOrId: string): any | null {
    if (!Array.isArray(list) || !codeOrId) return null;
    const target = String(codeOrId).trim().toUpperCase();
    for (const item of list) {
      if (!item || typeof item !== 'object') continue;
      if (String(item.id || '').trim().toUpperCase() === target) return item;
      const canonical = resolveCanonicalEntityCode(collection, item).trim().toUpperCase();
      if (canonical === target) return item;
    }
    return null;
  }

  public pickFreshestRecord(candidates: Array<{ source: string; record: any }>): { source: string; record: any } | null {
    const valid = candidates.filter((c) => c && c.record && typeof c.record === 'object');
    if (valid.length === 0) return null;
    const maxSafeTs = Date.now() + MAX_CLOCK_SKEW_MS;
    valid.sort((a, b) => {
      // Monotonic version takes precedence when both carry explicit conflict versions;
      // timestamps are clamped against future clock-skew so drifted client clocks cannot overwrite newer versions!
      const verA = Number(a.record.version || 0);
      const verB = Number(b.record.version || 0);
      const rawA = Date.parse(String(a.record.updatedAt || a.record.submittedAt || a.record.createdAt || '')) || 0;
      const rawB = Date.parse(String(b.record.updatedAt || b.record.submittedAt || b.record.createdAt || '')) || 0;
      const timeA = rawA > maxSafeTs ? maxSafeTs : rawA;
      const timeB = rawB > maxSafeTs ? maxSafeTs : rawB;
      if (verA > 0 && verB > 0 && verA !== verB) return verB - verA;
      if (timeA !== timeB && timeA > 0 && timeB > 0) return timeB - timeA;
      return verB - verA;
    });
    return valid[0];
  }
}

export const localFirstSyncEngine = new LocalFirstSyncEngine();
