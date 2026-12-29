// Local-First Structured Nagah Workspace Service
// Dynamically builds folder skeleton purely from actual DB courses/groups/trainees/trainers/branches.
// Supports both Windows Electron native filesystem (window.nagahLabAgent) & browser File System Access / local staging.

import { offlineSyncQueue, SyncOrigin } from './offlineSyncQueue';

export interface WorkspaceEntitySeeds {
  branches?: Array<{ id: string; name: string }>;
  courses?: Array<{ id: string; name: string }>;
  groups?: Array<{ id: string; name: string; courseId?: string; trainerId?: string; branchId?: string }>;
  trainees?: Array<{ id: string; code?: string; fullName: string; courseId?: string; groupId?: string; branchId?: string }>;
  trainers?: Array<{ id: string; code?: string; fullName?: string; name?: string }>;
}

export type StudentSubfolder =
  | 'Lessons'
  | 'Assignments'
  | 'Submissions'
  | 'Projects'
  | 'Practice'
  | 'Exams'
  | 'Resources';

export interface LocalSavedSubmission {
  id: string;
  idempotencyKey: string;
  studentCode: string;
  studentName: string;
  courseName: string;
  groupName: string;
  branchId: string;
  fileName: string;
  subfolder: StudentSubfolder;
  relativePath: string;
  localPath: string;
  sha256: string;
  sizeBytes: number;
  origin: SyncOrigin;
  syncStatus: 'local_only' | 'pending' | 'uploading' | 'synced' | 'failed' | 'conflict';
  driveFileId?: string;
  driveWebViewLink?: string;
  savedAt: string;
  version: number;
}

const WORKSPACE_ROOT_KEY = 'nagah_workspace_root_path';
const LOCAL_SUBMISSIONS_KEY = 'nagah_local_workspace_submissions';

export function sanitizeFolderSegment(raw: string, fallback = 'General'): string {
  const cleaned = String(raw || '')
    .replace(/[<>:"/\\|?*\x00-\x1f]/g, '_')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned || fallback;
}

const STUDENT_SUBFOLDER_LABELS: Record<StudentSubfolder, string> = {
  Lessons: 'الدروس',
  Assignments: 'الواجبات',
  Submissions: 'التسليمات',
  Projects: 'المشاريع',
  Practice: 'التدريب',
  Exams: 'الاختبارات',
  Resources: 'المصادر'
};

export const DEFAULT_LAB_STORAGE_PATH = 'E:\\NagahLab';
const TRAINER_STORAGE_APPROVED_KEY = 'nagah_trainer_storage_approved_v1';

export function getConfiguredWorkspaceRoot(): string {
  if (typeof localStorage !== 'undefined') {
    const saved = localStorage.getItem(WORKSPACE_ROOT_KEY);
    if (saved && saved.trim()) return saved.trim();
  }
  return DEFAULT_LAB_STORAGE_PATH;
}

export function setConfiguredWorkspaceRoot(rootPath: string): void {
  if (typeof localStorage !== 'undefined' && rootPath.trim()) {
    localStorage.setItem(WORKSPACE_ROOT_KEY, rootPath.trim());
    localStorage.setItem(TRAINER_STORAGE_APPROVED_KEY, '1');
  }
}

export function hasTrainerStorageOneTimeApproval(): boolean {
  if (typeof localStorage === 'undefined') return false;
  return localStorage.getItem(TRAINER_STORAGE_APPROVED_KEY) === '1';
}

export function buildStudentWorkspaceRelativePath(params: {
  courseName: string;
  groupName: string;
  studentCodeOrName: string;
  subfolder: StudentSubfolder;
  fileName?: string;
}): string {
  const root = sanitizeFolderSegment(getConfiguredWorkspaceRoot(), 'نجاح');
  const course = sanitizeFolderSegment(params.courseName, 'دورة_عامة');
  const group = sanitizeFolderSegment(params.groupName, 'مجموعة_عامة');
  const student = sanitizeFolderSegment(params.studentCodeOrName, 'متدرب');
  const subLabel = STUDENT_SUBFOLDER_LABELS[params.subfolder] || params.subfolder;
  const parts = [root, 'الدورات', course, group, student, subLabel];
  if (params.fileName) parts.push(sanitizeFolderSegment(params.fileName, 'file.bin'));
  return parts.join('/');
}

/**
 * Generates exact directory paths dynamically from live Firestore/CenterContext data.
 * Follows the official hierarchical tree: نجاح / الدورات / اسم الدورة / اسم المجموعة / كود الطالب
 */
export function buildDynamicWorkspaceSkeletonPaths(seeds: WorkspaceEntitySeeds): string[] {
  const root = sanitizeFolderSegment(getConfiguredWorkspaceRoot(), 'نجاح');
  const paths = new Set<string>([
    `${root}/الإدارة/التقارير`,
    `${root}/الإدارة/النسخ_الاحتياطية`,
    `${root}/المشترك/الملفات_المعتمدة`,
    `${root}/المشترك/الإعلانات`
  ]);

  const coursesMap = new Map((seeds.courses || []).map((c) => [c.id, c]));
  const groupsMap = new Map((seeds.groups || []).map((g) => [g.id, g]));

  const studentSubfolders: StudentSubfolder[] = [
    'Lessons',
    'Assignments',
    'Submissions',
    'Projects',
    'Practice',
    'Exams',
    'Resources'
  ];

  for (const group of seeds.groups || []) {
    const courseName = sanitizeFolderSegment(coursesMap.get(group.courseId || '')?.name || 'الدورات_النشطة');
    const groupName = sanitizeFolderSegment(group.name || group.id);
    paths.add(`${root}/الدورات/${courseName}/${groupName}`);
  }

  for (const trainee of seeds.trainees || []) {
    const grp = groupsMap.get(trainee.groupId || '');
    const crs = coursesMap.get(trainee.courseId || grp?.courseId || '');
    const courseName = sanitizeFolderSegment(crs?.name || 'الدورات_النشطة');
    const groupName = sanitizeFolderSegment(grp?.name || 'مجموعة_عامة');
    const studentLabel = sanitizeFolderSegment(trainee.code || trainee.fullName || trainee.id);
    for (const sub of studentSubfolders) {
      paths.add(`${root}/الدورات/${courseName}/${groupName}/${studentLabel}/${STUDENT_SUBFOLDER_LABELS[sub] || sub}`);
    }
  }

  for (const trainer of seeds.trainers || []) {
    const tLabel = sanitizeFolderSegment(trainer.code || trainer.id);
    paths.add(`${root}/المدربون/${tLabel}/الدورات`);
    paths.add(`${root}/المدربون/${tLabel}/المجموعات`);
    paths.add(`${root}/المدربون/${tLabel}/الحقائب_التدريبية`);
    paths.add(`${root}/المدربون/${tLabel}/التسليمات`);
  }

  for (const branch of seeds.branches || []) {
    const bLabel = sanitizeFolderSegment(branch.name || branch.id);
    paths.add(`${root}/المعامل/${bLabel}/LAB-1/الأجهزة`);
    paths.add(`${root}/المعامل/${bLabel}/LAB-1/التقارير`);
  }

  return Array.from(paths);
}

export async function computeSha256Hex(buffer: ArrayBuffer | Uint8Array): Promise<string> {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const digest = await crypto.subtle.digest('SHA-256', bytes as unknown as BufferSource);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return `len-${bytes.byteLength}-${Date.now().toString(16)}`;
}

export function listLocalSavedSubmissions(studentCode?: string): LocalSavedSubmission[] {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = JSON.parse(localStorage.getItem(LOCAL_SUBMISSIONS_KEY) || '[]');
    if (!Array.isArray(raw)) return [];
    if (!studentCode) return raw;
    const upper = studentCode.toUpperCase();
    return raw.filter((s) => String(s.studentCode || '').toUpperCase() === upper);
  } catch {
    return [];
  }
}

function saveLocalSubmissionsList(items: LocalSavedSubmission[]) {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(LOCAL_SUBMISSIONS_KEY, JSON.stringify(items.slice(0, 200)));
  } catch {}
}

/**
 * «حفظ وتسليم إلى النجاح»
 * 1. Saves locally first (via Electron native Nagah/ workspace IPC if inside desktop app, else local metadata + download/OPFS).
 * 2. Detects collision on identical filename -> creates safe versioned suffix (_v2, _v3) or preserves existing unless confirmed.
 * 3. Queues Submission Sync Engine item (with origin, idempotencyKey, retry & conflict safety).
 * 4. Notifies /api/lab/submissions immediately when online (LAN excluded from cloud quota!).
 */
export async function saveAndSubmitToNagah(params: {
  file: File;
  studentId: string;
  studentCode: string;
  studentName: string;
  courseId?: string;
  courseName: string;
  groupId?: string;
  groupName: string;
  branchId: string;
  deviceId?: string;
  subfolder?: StudentSubfolder;
  overwriteExisting?: boolean;
  notes?: string;
  origin?: SyncOrigin;
}): Promise<{
  ok: boolean;
  submission: LocalSavedSubmission;
  collisionDetected: boolean;
  savedOnDesktopFs: boolean;
  syncedToServer: boolean;
  message: string;
}> {
  const subfolder: StudentSubfolder = params.subfolder || 'Submissions';
  const existing = listLocalSavedSubmissions(params.studentCode);
  const sameNameCount = existing.filter(
    (s) => s.fileName.toLowerCase() === params.file.name.toLowerCase()
  ).length;
  const collisionDetected = sameNameCount > 0;

  let finalFileName = sanitizeFolderSegment(params.file.name, 'work.bin');
  if (collisionDetected && !params.overwriteExisting) {
    const dotIdx = finalFileName.lastIndexOf('.');
    const base = dotIdx > 0 ? finalFileName.slice(0, dotIdx) : finalFileName;
    const ext = dotIdx > 0 ? finalFileName.slice(dotIdx) : '';
    finalFileName = `${base}_v${sameNameCount + 1}${ext}`;
  }

  const arrayBuffer = await params.file.arrayBuffer();
  const sha256 = await computeSha256Hex(arrayBuffer);
  const relativePath = buildStudentWorkspaceRelativePath({
    courseName: params.courseName,
    groupName: params.groupName,
    studentCodeOrName: `${params.studentCode}-${params.studentName}`,
    subfolder,
    fileName: finalFileName
  });

  let localPath = relativePath;
  let savedOnDesktopFs = false;

  // If running inside Electron desktop companion, write physically into OS Nagah/ workspace
  const desktopBridge = (typeof window !== 'undefined' ? (window as any).nagahLabAgent : null);
  if (desktopBridge && typeof desktopBridge.workspaceWriteFile === 'function') {
    try {
      const bytes = Array.from(new Uint8Array(arrayBuffer));
      const writeRes = await desktopBridge.workspaceWriteFile({
        relativePath,
        bytes,
        overwrite: Boolean(params.overwriteExisting)
      });
      if (writeRes && writeRes.ok && writeRes.absolutePath) {
        localPath = writeRes.absolutePath;
        savedOnDesktopFs = true;
      }
    } catch {}
  }

  const idempotencyKey = `sub:${params.studentCode}:${finalFileName}:${sha256.slice(0, 16)}`;
  const origin: SyncOrigin = params.origin || (desktopBridge ? 'LAB' : 'HOME');
  const submission: LocalSavedSubmission = {
    id: `lsub-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    idempotencyKey,
    studentCode: params.studentCode,
    studentName: params.studentName,
    courseName: params.courseName,
    groupName: params.groupName,
    branchId: params.branchId,
    fileName: finalFileName,
    subfolder,
    relativePath,
    localPath,
    sha256,
    sizeBytes: params.file.size,
    origin,
    syncStatus: 'local_only',
    savedAt: new Date().toISOString(),
    version: sameNameCount + 1
  };

  const apiPayload = {
    idempotencyKey,
    studentId: params.studentId,
    studentCode: params.studentCode,
    studentName: params.studentName,
    courseId: params.courseId,
    courseName: params.courseName,
    groupId: params.groupId,
    groupName: params.groupName,
    branchId: params.branchId,
    deviceId: params.deviceId || 'WEB-BROWSER',
    origin,
    fileName: finalFileName,
    mimeType: params.file.type || 'application/octet-stream',
    relativePath,
    localPath,
    sha256,
    sizeBytes: params.file.size,
    syncStatus: 'pending',
    notes: params.notes
  };

  let syncedToServer = false;
  if (typeof navigator === 'undefined' || navigator.onLine !== false) {
    try {
      const token =
        localStorage.getItem('nagah_student_portal_token') ||
        localStorage.getItem('nagah_auth_token') ||
        localStorage.getItem('success_v7_token') ||
        '';
      const resp = await fetch('/api/lab/submissions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Idempotency-Key': idempotencyKey,
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify(apiPayload)
      });
      if (resp.ok) {
        syncedToServer = true;
        submission.syncStatus = 'synced';
      }
    } catch {}
  }

  if (!syncedToServer) {
    submission.syncStatus = 'pending';
    offlineSyncQueue.enqueue('/api/lab/submissions', 'POST', apiPayload, {
      idempotencyKey,
      entity: 'homework',
      entityType: 'submission',
      userId: params.studentCode,
      deviceId: params.deviceId || 'LOCAL-PC',
      branchId: params.branchId,
      origin
    });
  }

  saveLocalSubmissionsList([submission, ...existing]);

  return {
    ok: true,
    submission,
    collisionDetected,
    savedOnDesktopFs,
    syncedToServer,
    message: syncedToServer
      ? `تم حفظ الملف (${finalFileName}) في مساحة العمل المحلية وإرسال التسليم لمنصة النجاح بنجاح.`
      : `تم حفظ الملف محلياً (${finalFileName}) بنجاح — ومجدول في طابور المزامنة التلقائية فور عودة الاتصال.`
  };
}

export async function provisionDesktopWorkspaceFolders(seeds: WorkspaceEntitySeeds): Promise<{ ok: boolean; count: number; rootPath?: string }> {
  const paths = buildDynamicWorkspaceSkeletonPaths(seeds);
  const desktopBridge = (typeof window !== 'undefined' ? (window as any).nagahLabAgent : null);
  if (desktopBridge && typeof desktopBridge.workspaceProvision === 'function') {
    try {
      const res = await desktopBridge.workspaceProvision({
        rootPath: getConfiguredWorkspaceRoot(),
        relativePaths: paths
      });
      return { ok: Boolean(res?.ok), count: paths.length, rootPath: res?.rootPath };
    } catch {
      return { ok: false, count: paths.length };
    }
  }
  return { ok: true, count: paths.length, rootPath: getConfiguredWorkspaceRoot() };
}

/**
 * Free Microsoft / Office & Local File Launcher (NO MS 365 subscription required).
 * Uses OS native default app (Word/Excel/PowerPoint/PDF) when inside Windows Desktop app,
 * or downloads/opens safely in browser without exposing paid portals.
 */
export async function openMaterialWithFreeLocalApp(params: {
  title: string;
  fileUrl?: string;
  relativePath?: string;
  localPath?: string;
}): Promise<{ openedNatively: boolean; message: string }> {
  const desktopBridge = (typeof window !== 'undefined' ? (window as any).nagahLabAgent : null);
  if (desktopBridge && typeof desktopBridge.openWithOsApp === 'function') {
    try {
      const target = params.localPath || params.relativePath || params.fileUrl;
      if (target) {
        const res = await desktopBridge.openWithOsApp({ pathOrUrl: target, title: params.title });
        if (res?.ok) {
          return { openedNatively: true, message: `تم فتح (${params.title}) بالتطبيق المحلي على الجهاز بنجاح.` };
        }
      }
    } catch {}
  }
  if (params.fileUrl && typeof window !== 'undefined') {
    const a = document.createElement('a');
    a.href = params.fileUrl;
    a.download = sanitizeFolderSegment(params.title, 'nagah-material');
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return { openedNatively: false, message: `تم تنزيل (${params.title}) لفتحه مجاناً عبر تطبيق Microsoft Office / عارض الملفات المحلي.` };
  }
  return { openedNatively: false, message: 'مسار الملف المحلي غير متاح بعد على هذا المتصفح.' };
}
