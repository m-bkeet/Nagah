/**
 * Laptop Local Storage Vault (IndexedDB + File System Access API)
 * Persists user-picked local directory handle in IndexedDB so local data, session attendance,
 * grades, and full backups stay safely stored on the user's laptop and can be renewed/archived on demand.
 */

import { WINDOWS_DISK_BRIDGE_URL } from '../utils/windowsDiskBridgeInstaller';

/**
 * The localhost Windows disk bridge (127.0.0.1:47890) only exists on the
 * trainer's own PC (Electron desktop app or local server). On production cloud
 * hosting (Cloud/Firebase/HTTPS) calling it causes mixed-content failures,
 * console errors and wasted 127.0.0.1 requests — so it is strictly gated.
 */
export function isWindowsDiskBridgeAvailable(): boolean {
  try {
    if (typeof window === 'undefined') return false;
    const host = String(window.location.hostname || '').toLowerCase();
    const proto = String(window.location.protocol || '').toLowerCase();
    if (host === 'localhost' || host === '127.0.0.1' || host === '::1' || host === '[::1]') return true;
    if (proto === 'file:' || proto === 'capacitor:' || proto === 'app:') return true;
    if ((window as any).nagahDesktop || (window as any).nagahLabAgent || (window as any).electronAPI) return true;
  } catch {}
  return false;
}

const IDB_NAME = 'NagahLaptopVaultDB';
const IDB_VERSION = 1;
const STORE_HANDLES = 'handles';
const STORE_SNAPSHOTS = 'snapshots';
const STORE_LOGS = 'logs';
const HANDLE_KEY = 'laptop_backup_dir_handle';
const META_KEY = 'laptop_storage_meta';
const LOCAL_SESSION_DOC_KEY = 'laptop_session_records';
const FULL_BACKUP_KEY = 'laptop_full_backup';

export interface LaptopStorageStatus {
  supportsFolderPicker: boolean;
  opfsSupported: boolean;
  isEmbeddedIframe: boolean;
  folderName: string | null;
  hasHandle: boolean;
  hasPermission: boolean;
  needsPermission: boolean;
  lastSavedAt: string | null;
  lastRestoredAt?: string | null;
  lastFolderSavedAt: string | null;
  lastFolderWriteError: string | null;
  lastRenewedAt: string | null;
  estimatedBytes: number;
  sessionRecordsCount: number;
  diskBridgeConnected: boolean;
  diskBridgeDir: string | null;
  diskBridgeUpdatedAt: string | null;
  diskBridgeLabFiles: number;
}

export interface LocalBackupHistoryEntry {
  id: string;
  action: 'save' | 'restore';
  source: string;
  timestamp: string;
  formattedTime: string;
  trainees: number;
  exams: number;
  results: number;
  note?: string;
}

const LOCAL_BACKUP_HISTORY_KEY = 'nagah_local_backup_history_v1';
const IDB_HISTORY_KEY = 'backup_save_restore_history';

const LAB_EXAM_BACKUP_KEY = 'lab_exam_submissions';

/**
 * Ask the browser to mark IndexedDB / OPFS as persistent so Chrome/Edge won't silently evict
 * stored folder handles, OPFS files, or local backup snapshots under storage pressure.
 */
export async function requestPersistentBrowserStorage(): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.storage && typeof navigator.storage.persist === 'function') {
      const already = typeof navigator.storage.persisted === 'function' ? await navigator.storage.persisted() : false;
      if (already) return true;
      return await navigator.storage.persist();
    }
  } catch {}
  return false;
}

async function writeOpfsJsonFile(filename: string, contentObj: any): Promise<boolean> {
  try {
    if (typeof navigator === 'undefined' || !navigator.storage || typeof navigator.storage.getDirectory !== 'function') {
      return false;
    }
    const root = await navigator.storage.getDirectory();
    const fileHandle = await root.getFileHandle(filename, { create: true });
    const writable = await fileHandle.createWritable();
    await writable.write(JSON.stringify(contentObj));
    await writable.close();
    return true;
  } catch {
    return false;
  }
}

async function readOpfsJsonFile<T = any>(filename: string): Promise<T | null> {
  try {
    if (typeof navigator === 'undefined' || !navigator.storage || typeof navigator.storage.getDirectory !== 'function') {
      return null;
    }
    const root = await navigator.storage.getDirectory();
    const fileHandle = await root.getFileHandle(filename, { create: false });
    const file = await fileHandle.getFile();
    const text = await file.text();
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}

export interface DiskBridgeHealth {
  connected: boolean;
  dir: string | null;
  fixedExists: boolean;
  fixedUpdatedAt: string | null;
  labFilesCount: number;
}

export async function checkWindowsDiskBridgeHealth(timeoutMs = 900): Promise<DiskBridgeHealth> {
  if (!isWindowsDiskBridgeAvailable()) {
    return { connected: false, dir: null, fixedExists: false, fixedUpdatedAt: null, labFilesCount: 0 };
  }
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const res = await fetch(`${WINDOWS_DISK_BRIDGE_URL}/health`, {
      method: 'GET',
      signal: controller.signal
    });
    clearTimeout(timer);
    if (!res.ok) {
      return { connected: false, dir: null, fixedExists: false, fixedUpdatedAt: null, labFilesCount: 0 };
    }
    const data = await res.json();
    return {
      connected: Boolean(data?.ok),
      dir: data?.dir || null,
      fixedExists: Boolean(data?.fixedExists),
      fixedUpdatedAt: data?.fixedUpdatedAt || null,
      labFilesCount: Number(data?.labFilesCount || 0)
    };
  } catch {
    return { connected: false, dir: null, fixedExists: false, fixedUpdatedAt: null, labFilesCount: 0 };
  }
}

async function postToWindowsDiskBridge(routeWithQuery: string, payload: any, timeoutMs = 2500): Promise<{ ok: boolean; dir?: string; savedAt?: string }> {
  if (!isWindowsDiskBridgeAvailable()) return { ok: false };
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const res = await fetch(`${WINDOWS_DISK_BRIDGE_URL}${routeWithQuery}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload, null, 2),
      signal: controller.signal
    });
    clearTimeout(timer);
    if (!res.ok) return { ok: false };
    const data = await res.json().catch(() => ({ ok: true }));
    return { ok: Boolean(data?.ok ?? true), dir: data?.dir, savedAt: data?.savedAt };
  } catch {
    return { ok: false };
  }
}

export async function readFullBackupFromWindowsDiskBridge(timeoutMs = 3000): Promise<any | null> {
  if (!isWindowsDiskBridgeAvailable()) return null;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const res = await fetch(`${WINDOWS_DISK_BRIDGE_URL}/read-full`, {
      method: 'GET',
      signal: controller.signal
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    const data = await res.json();
    return data && typeof data === 'object' ? data : null;
  } catch {
    return null;
  }
}

function openVaultDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      return reject(new Error('IndexedDB غير مدعوم في هذا المتصفح'));
    }
    const req = indexedDB.open(IDB_NAME, IDB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_HANDLES)) {
        db.createObjectStore(STORE_HANDLES);
      }
      if (!db.objectStoreNames.contains(STORE_SNAPSHOTS)) {
        db.createObjectStore(STORE_SNAPSHOTS);
      }
      if (!db.objectStoreNames.contains(STORE_LOGS)) {
        db.createObjectStore(STORE_LOGS);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('فشل فتح قاعدة البيانات المحلية'));
  });
}

async function idbGet<T = any>(storeName: string, key: string): Promise<T | null> {
  try {
    const db = await openVaultDB();
    return await new Promise((resolve) => {
      const tx = db.transaction(storeName, 'readonly');
      const store = tx.objectStore(storeName);
      const req = store.get(key);
      req.onsuccess = () => resolve(req.result ?? null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

async function idbSet(storeName: string, key: string, value: any): Promise<void> {
  const db = await openVaultDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    const req = store.put(value, key);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

async function idbClearStore(storeName: string): Promise<void> {
  try {
    const db = await openVaultDB();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      const req = store.clear();
      req.onsuccess = () => resolve();
      req.onerror = () => resolve();
    });
  } catch {}
}

export async function getStoredDirectoryHandle(): Promise<any | null> {
  return await idbGet(STORE_HANDLES, HANDLE_KEY);
}

export async function verifyDirectoryPermission(handle: any, promptIfNeeded = false): Promise<boolean> {
  if (!handle) return false;
  try {
    if (typeof handle.queryPermission === 'function') {
      const status = await handle.queryPermission({ mode: 'readwrite' });
      if (status === 'granted') return true;
    }
    if (promptIfNeeded && typeof handle.requestPermission === 'function') {
      const reqStatus = await handle.requestPermission({ mode: 'readwrite' });
      return reqStatus === 'granted';
    }
  } catch {
    return false;
  }
  return false;
}

export async function pickLaptopDirectory(): Promise<{
  success: boolean;
  folderName?: string;
  needsNewTab?: boolean;
  cancelled?: boolean;
  error?: string;
}> {
  let inIframe = false;
  try {
    inIframe = typeof window !== 'undefined' && window.self !== window.top;
  } catch {
    inIframe = true;
  }

  if (typeof window === 'undefined' || !('showDirectoryPicker' in window)) {
    return {
      success: false,
      needsNewTab: true,
      error: 'هذا المتصفح لا يدعم ربط المجلدات مباشرة. استخدم أداة الهارد التلقائية (C:\\Nagah_Local_Storage) لربط الجهاز بدون قيود المتصفح.'
    };
  }

  if (inIframe) {
    return {
      success: false,
      needsNewTab: true,
      error: 'نافذة المعاينة المصغرة تمنع ربط مجلدات الويندوز. افتح المنصة في تبويب مستقل أو شغّل أداة الهارد (.bat).'
    };
  }

  try {
    let handle: any;
    try {
      handle = await (window as any).showDirectoryPicker({
        id: 'nagah_local_vault',
        mode: 'readwrite',
        startIn: 'documents'
      });
    } catch (firstErr: any) {
      if (firstErr?.name === 'AbortError') throw firstErr;
      // Retry with minimal options if id/startIn is unsupported by this Chromium build
      handle = await (window as any).showDirectoryPicker({ mode: 'readwrite' });
    }

    const granted = await verifyDirectoryPermission(handle, true);
    if (!granted) {
      return {
        success: false,
        error: 'لم يتم منح المتصفح إذن الكتابة داخل المجلد المختار.'
      };
    }

    // Automatically create or reuse a clean "NAGAH" subfolder inside the chosen drive/folder
    let targetHandle = handle;
    try {
      const pickedName = String(handle.name || '').trim().toUpperCase();
      if (pickedName !== 'NAGAH' && typeof handle.getDirectoryHandle === 'function') {
        targetHandle = await handle.getDirectoryHandle('NAGAH', { create: true });
      }
    } catch {
      targetHandle = handle;
    }

    const finalFolderName = String(targetHandle?.name || handle.name || 'NAGAH');
    await idbSet(STORE_HANDLES, HANDLE_KEY, targetHandle);
    localStorage.setItem('local_backup_folder_name', finalFolderName);
    localStorage.setItem('auto_local_backup_enabled', 'true');
    localStorage.setItem('nagah_folder_setup_dismissed', 'true');
    const meta = (await idbGet<any>(STORE_SNAPSHOTS, META_KEY)) || {};
    await idbSet(STORE_SNAPSHOTS, META_KEY, {
      ...meta,
      folderName: finalFolderName,
      parentFolderName: handle.name,
      linkedAt: new Date().toISOString()
    });
    return { success: true, folderName: finalFolderName };
  } catch (err: any) {
    if (err?.name === 'AbortError') {
      return { success: false, cancelled: true };
    }
    const msg = String(err?.message || '');
    if (
      err?.name === 'SecurityError' ||
      msg.includes('system files') ||
      msg.includes('Not allowed') ||
      msg.includes('Cross origin')
    ) {
      return {
        success: false,
        error: 'ويندوز والمتصفح يمنعان ربط مجلد رئيسي مباشر (مثل C:\\ أو سطح المكتب أو التنزيلات). أنشئ مجلداً فرعياً باسم مثل Nagah_Backup بالداخل واختره — أو شغّل أداة الهارد (.bat) للحفظ أوتوماتيك في C:\\Nagah_Local_Storage.'
      };
    }
    return { success: false, error: msg || 'تعذر تحديد مجلد اللاب' };
  }
}

async function writeFileToFolder(
  handle: any,
  filename: string,
  contentObj: any,
  alreadyVerified = false
): Promise<boolean> {
  if (!handle) return false;
  if (!alreadyVerified) {
    const hasPerm = await verifyDirectoryPermission(handle, false);
    if (!hasPerm) return false;
  }
  const fileHandle = await handle.getFileHandle(filename, { create: true });
  const writable = await fileHandle.createWritable();
  await writable.write(JSON.stringify(contentObj, null, 2));
  await writable.close();
  return true;
}

export async function saveLocalSessionData(entry: {
  groupId: string;
  groupName?: string;
  date: string;
  attendance?: any[];
  grades?: any[];
}): Promise<{ savedToIndexedDb: boolean; savedToFolder: boolean; folderName?: string }> {
  const existingMap = (await idbGet<Record<string, any>>(STORE_SNAPSHOTS, LOCAL_SESSION_DOC_KEY)) || {};
  const sessionKey = `${entry.groupId}_${entry.date}`;
  existingMap[sessionKey] = {
    ...entry,
    updatedAt: new Date().toISOString()
  };

  // Cap stored session snapshots at latest 120 sessions so IndexedDB stays nimble
  const sortedEntries = Object.entries(existingMap)
    .sort((a, b) => String(b[1]?.updatedAt || '').localeCompare(String(a[1]?.updatedAt || '')))
    .slice(0, 120);
  const compactedMap = Object.fromEntries(sortedEntries);
  await idbSet(STORE_SNAPSHOTS, LOCAL_SESSION_DOC_KEY, compactedMap);

  const meta = (await idbGet<any>(STORE_SNAPSHOTS, META_KEY)) || {};
  const nowIso = new Date().toISOString();
  await idbSet(STORE_SNAPSHOTS, META_KEY, {
    ...meta,
    lastSavedAt: nowIso,
    sessionRecordsCount: sortedEntries.length
  });

  const sessionPayload = {
    updatedAt: nowIso,
    sessions: compactedMap
  };

  // Write silently to OPFS + Windows Hard-Drive Bridge + Linked Folder
  writeOpfsJsonFile('Nagah_Local_Data.json', sessionPayload).catch(() => {});
  const bridgeRes = await postToWindowsDiskBridge('/save-session', sessionPayload);

  let savedToFolder = bridgeRes.ok;
  let folderName: string | undefined = bridgeRes.dir || localStorage.getItem('local_backup_folder_name') || undefined;
  try {
    const handle = await getStoredDirectoryHandle();
    if (handle) {
      if (!bridgeRes.dir) folderName = handle.name;
      const wrotePicked = await writeFileToFolder(handle, 'Nagah_Local_Data.json', sessionPayload);
      if (wrotePicked) savedToFolder = true;
    }
  } catch {}

  return { savedToIndexedDb: true, savedToFolder, folderName };
}

export function scoreBackupRichness(data: any): number {
  if (!data || typeof data !== 'object') return 0;
  const trainees = Array.isArray(data.trainees) ? data.trainees.length : 0;
  const exams = Array.isArray(data.exams) ? data.exams.length : 0;
  const questions = Array.isArray(data.questions) ? data.questions.length : 0;
  const examResults = Array.isArray(data.examResults) ? data.examResults.length : 0;
  const payments = Array.isArray(data.payments) ? data.payments.length : 0;
  const attendance = Array.isArray(data.attendance) ? data.attendance.length : 0;
  const groups = Array.isArray(data.groups) ? data.groups.length : 0;
  const courses = Array.isArray(data.courses) ? data.courses.length : 0;
  const certificates = Array.isArray(data.certificates) ? data.certificates.length : 0;
  return (
    trainees * 20 +
    payments * 10 +
    examResults * 8 +
    exams * 6 +
    questions * 2 +
    attendance * 2 +
    groups * 4 +
    courses * 4 +
    certificates * 5
  );
}

export function isMinimalSeedBackup(data: any): boolean {
  if (!data || typeof data !== 'object') return true;
  const trainees = Array.isArray(data.trainees) ? data.trainees.length : 0;
  const payments = Array.isArray(data.payments) ? data.payments.length : 0;
  const examResults = Array.isArray(data.examResults) ? data.examResults.length : 0;
  const exams = Array.isArray(data.exams) ? data.exams.length : 0;
  return trainees <= 5 && payments <= 2 && examResults <= 2 && exams <= 5;
}

export function getBackupUpdatedAtMs(data: any, fallbackIso?: string | null): number {
  let maxMs = 0;
  const bump = (val: any) => {
    if (!val) return;
    if (typeof val === 'number' && Number.isFinite(val)) {
      if (val > maxMs) maxMs = val;
      return;
    }
    const ms = Date.parse(String(val));
    if (Number.isFinite(ms) && ms > maxMs) maxMs = ms;
  };
  bump(fallbackIso);
  if (!data || typeof data !== 'object') return maxMs;
  bump(data.updatedAt);
  bump(data.savedAt);
  bump(data.exportedAt);
  bump(data.settings?._lastDbUpdatedAt);
  bump(data.settings?._lastRestoredAt);
  bump(data.settings?.updatedAt);

  const sampleKeys = ['trainees', 'exams', 'examResults', 'payments', 'attendance', 'groups', 'questions'];
  for (const key of sampleKeys) {
    const arr = Array.isArray(data[key]) ? data[key] : null;
    if (!arr || arr.length === 0) continue;
    for (let i = 0; i < arr.length; i++) {
      const it = arr[i];
      if (!it || typeof it !== 'object') continue;
      bump(it.lastModifiedAt || it.updatedAt || it.submittedAt || it.createdAt);
    }
  }
  return maxMs;
}

export async function appendLocalBackupHistoryLog(entry: {
  action: 'save' | 'restore';
  source: string;
  timestamp?: string;
  trainees?: number;
  exams?: number;
  results?: number;
  note?: string;
}): Promise<LocalBackupHistoryEntry> {
  const ts = entry.timestamp || new Date().toISOString();
  let formattedTime = ts;
  try {
    formattedTime = new Date(ts).toLocaleString('ar-EG', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  } catch {}

  const record: LocalBackupHistoryEntry = {
    id: `${entry.action}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    action: entry.action,
    source: entry.source,
    timestamp: ts,
    formattedTime,
    trainees: Number(entry.trainees || 0),
    exams: Number(entry.exams || 0),
    results: Number(entry.results || 0),
    note: entry.note
  };

  try {
    const raw = localStorage.getItem(LOCAL_BACKUP_HISTORY_KEY);
    const existing = raw ? JSON.parse(raw) : [];
    const list: LocalBackupHistoryEntry[] = Array.isArray(existing) ? existing : [];
    list.unshift(record);
    localStorage.setItem(LOCAL_BACKUP_HISTORY_KEY, JSON.stringify(list.slice(0, 40)));
    if (entry.action === 'restore') {
      localStorage.setItem('last_local_restore_time', formattedTime);
      localStorage.setItem('last_local_restore_iso', ts);
    } else {
      localStorage.setItem('last_local_backup_time', formattedTime);
      localStorage.setItem('last_local_backup_iso', ts);
    }
  } catch {}

  try {
    const existingIdb = (await idbGet<LocalBackupHistoryEntry[]>(STORE_LOGS, IDB_HISTORY_KEY)) || [];
    const list = Array.isArray(existingIdb) ? existingIdb : [];
    list.unshift(record);
    await idbSet(STORE_LOGS, IDB_HISTORY_KEY, list.slice(0, 60));
    const meta = (await idbGet<any>(STORE_SNAPSHOTS, META_KEY)) || {};
    await idbSet(STORE_SNAPSHOTS, META_KEY, {
      ...meta,
      ...(entry.action === 'restore' ? { lastRestoredAt: ts } : { lastSavedAt: ts })
    });
  } catch {}

  return record;
}

export async function getLocalBackupHistoryLogs(): Promise<LocalBackupHistoryEntry[]> {
  try {
    const fromIdb = await idbGet<LocalBackupHistoryEntry[]>(STORE_LOGS, IDB_HISTORY_KEY);
    if (Array.isArray(fromIdb) && fromIdb.length > 0) return fromIdb;
  } catch {}
  try {
    const raw = localStorage.getItem(LOCAL_BACKUP_HISTORY_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function saveFullBackupToLaptop(
  backupData: any,
  promptPermissionIfNeeded = false
): Promise<{
  savedToIndexedDb: boolean;
  savedToOpfs: boolean;
  savedToDiskBridge: boolean;
  diskBridgeDir?: string | null;
  savedToFolder: boolean;
  hasHandle: boolean;
  needsPermission: boolean;
  folderName?: string;
  folderSavedAt?: string | null;
  skippedDowngrade?: boolean;
  error?: string;
}> {
  const nowIso = new Date().toISOString();

  // SAFETY GUARD: Never overwrite a real local backup (IndexedDB/OPFS/Folder/Disk) with a 3-trainee default seed!
  const incomingScore = scoreBackupRichness(backupData);
  if (isMinimalSeedBackup(backupData)) {
    try {
      const existingCached = await idbGet<{ savedAt: string; data: any }>(STORE_SNAPSHOTS, FULL_BACKUP_KEY);
      const existingOpfs = await readOpfsJsonFile<{ savedAt?: string; data?: any }>('Nagah_MS_Fixed_Backup.json');
      const existingScore = Math.max(
        scoreBackupRichness(existingCached?.data),
        scoreBackupRichness(existingOpfs?.data || existingOpfs)
      );
      if (existingScore > incomingScore || isMinimalSeedBackup(backupData)) {
        const meta = (await idbGet<any>(STORE_SNAPSHOTS, META_KEY)) || {};
        const handle = await getStoredDirectoryHandle().catch(() => null);
        const hasPerm = handle ? await verifyDirectoryPermission(handle, false).catch(() => false) : false;
        return {
          savedToIndexedDb: false,
          savedToOpfs: false,
          savedToDiskBridge: false,
          diskBridgeDir: null,
          savedToFolder: false,
          hasHandle: Boolean(handle),
          needsPermission: Boolean(handle) && !hasPerm,
          folderName: handle?.name || localStorage.getItem('local_backup_folder_name') || undefined,
          folderSavedAt: meta.lastFolderSavedAt || null,
          skippedDowngrade: true
        };
      }
    } catch {}
  }

  await idbSet(STORE_SNAPSHOTS, FULL_BACKUP_KEY, {
    savedAt: nowIso,
    data: backupData
  });

  // Always mirror into Origin Private File System (OPFS) — zero prompts, disk-backed
  const savedToOpfs = await writeOpfsJsonFile('Nagah_MS_Fixed_Backup.json', {
    savedAt: nowIso,
    data: backupData
  });

  // Write straight to real Windows hard drive (C:\Nagah_Local_Storage) if service is installed
  const bridgeRes = await postToWindowsDiskBridge('/save-full', backupData, 3500);
  const savedToDiskBridge = bridgeRes.ok;
  const diskBridgeDir = bridgeRes.dir || null;

  const meta = (await idbGet<any>(STORE_SNAPSHOTS, META_KEY)) || {};
  let savedToFolder = false;
  let hasHandle = false;
  let needsPermission = false;
  let folderName: string | undefined = localStorage.getItem('local_backup_folder_name') || undefined;
  let folderSavedAt: string | null = savedToDiskBridge ? nowIso : (meta.lastFolderSavedAt || null);
  let writeError: string | undefined;

  try {
    const handle = await getStoredDirectoryHandle();
    if (handle) {
      hasHandle = true;
      folderName = handle.name;
      const granted = await verifyDirectoryPermission(handle, promptPermissionIfNeeded);
      if (granted) {
        savedToFolder = await writeFileToFolder(handle, 'Nagah_MS_Fixed_Backup.json', backupData, true);
        if (savedToFolder) {
          folderSavedAt = nowIso;
        }
      } else {
        needsPermission = true;
      }
    }
  } catch (err: any) {
    savedToFolder = false;
    writeError = err?.message || 'تعذر الكتابة في مجلد الجهاز';
  }

  const anyHardDriveSuccess = savedToDiskBridge || savedToFolder;
  await idbSet(STORE_SNAPSHOTS, META_KEY, {
    ...meta,
    lastSavedAt: nowIso,
    lastFolderSavedAt: folderSavedAt,
    lastFolderWriteError: anyHardDriveSuccess
      ? null
      : (writeError || (needsPermission ? 'بانتظار موافقة المتصفح على تعديل المجلد' : (!hasHandle ? 'لم يتم تفعيل خدمة الهارد أو ربط مجلد بعد' : null)))
  });

  return {
    savedToIndexedDb: true,
    savedToOpfs,
    savedToDiskBridge,
    diskBridgeDir,
    savedToFolder,
    hasHandle,
    needsPermission,
    folderName,
    folderSavedAt,
    error: writeError
  };
}

/**
 * Persists submitted student exam results on the lab PC itself:
 * 1. Persistent IndexedDB vault + OPFS disk file (survives crashes & reloads, 0 prompts)
 * 2. Real Windows Hard-Drive Bridge (C:\Nagah_Local_Storage\Lab_Exams\) if active
 * 3. Directly into the device's linked local folder (Nagah_Lab_Exam_Backup.json) if linked & permitted
 */
export async function saveLabExamResultToDevice(entry: {
  examId: string | number;
  examTitle?: string;
  traineeCode?: string;
  traineeName?: string;
  savedAt?: string;
  result: any;
}): Promise<{ savedToIndexedDb: boolean; savedToOpfs: boolean; savedToDiskBridge: boolean; savedToFolder: boolean }> {
  try {
    const existing = (await idbGet<any[]>(STORE_SNAPSHOTS, LAB_EXAM_BACKUP_KEY)) || [];
    const list = Array.isArray(existing) ? existing : [];
    const normalized = { ...entry, savedAt: entry.savedAt || new Date().toISOString() };
    const filtered = list.filter(
      (item: any) =>
        !(
          String(item?.examId) === String(normalized.examId) &&
          String(item?.traineeCode || '').toUpperCase() === String(normalized.traineeCode || '').toUpperCase()
        )
    );
    filtered.unshift(normalized);
    const trimmed = filtered.slice(0, 200);
    await idbSet(STORE_SNAPSHOTS, LAB_EXAM_BACKUP_KEY, trimmed);

    const labBundlePayload = {
      updatedAt: new Date().toISOString(),
      count: trimmed.length,
      submissions: trimmed
    };

    const savedToOpfs = await writeOpfsJsonFile('Nagah_Lab_Exam_Backup.json', labBundlePayload);
    const qs = `?examId=${encodeURIComponent(String(normalized.examId || 'exam'))}&code=${encodeURIComponent(String(normalized.traineeCode || normalized.traineeName || 'student'))}`;
    const bridgeRes = await postToWindowsDiskBridge(`/save-lab${qs}`, labBundlePayload);

    let savedToFolder = false;
    try {
      const handle = await getStoredDirectoryHandle();
      if (handle) {
        const granted = await verifyDirectoryPermission(handle, false);
        if (granted) {
          savedToFolder = await writeFileToFolder(handle, 'Nagah_Lab_Exam_Backup.json', labBundlePayload, true);
        }
      }
    } catch {
      savedToFolder = false;
    }

    return { savedToIndexedDb: true, savedToOpfs, savedToDiskBridge: bridgeRes.ok, savedToFolder };
  } catch {
    return { savedToIndexedDb: false, savedToOpfs: false, savedToDiskBridge: false, savedToFolder: false };
  }
}

export async function readBackupFromLaptopFolder(): Promise<any | null> {
  const fromBridge = await readFullBackupFromWindowsDiskBridge();
  if (fromBridge) return fromBridge;

  try {
    const handle = await getStoredDirectoryHandle();
    if (handle) {
      const granted = await verifyDirectoryPermission(handle, true);
      if (granted) {
        const fileHandle = await handle.getFileHandle('Nagah_MS_Fixed_Backup.json', { create: false });
        const file = await fileHandle.getFile();
        const text = await file.text();
        return JSON.parse(text);
      }
    }
  } catch {}
  const cached = await idbGet<{ savedAt: string; data: any }>(STORE_SNAPSHOTS, FULL_BACKUP_KEY);
  if (cached?.data) return cached.data;
  const fromOpfs = await readOpfsJsonFile<{ savedAt?: string; data?: any }>('Nagah_MS_Fixed_Backup.json');
  return fromOpfs?.data || fromOpfs || null;
}

export async function getCachedFullBackupFromLaptop(): Promise<{ savedAt: string; data: any } | null> {
  const cached = await idbGet<{ savedAt: string; data: any }>(STORE_SNAPSHOTS, FULL_BACKUP_KEY);
  if (cached?.data) return cached;
  const fromOpfs = await readOpfsJsonFile<{ savedAt?: string; data?: any }>('Nagah_MS_Fixed_Backup.json');
  if (fromOpfs?.data) return { savedAt: fromOpfs.savedAt || new Date().toISOString(), data: fromOpfs.data };
  return null;
}

/**
 * Silent device backup reader (NEVER shows permission popups).
 * Inspects ALL available device sources (Windows Disk Bridge, linked folder, OPFS, IndexedDB)
 * and automatically picks the RICHEST snapshot so a stale/3-trainee cache never hides real data.
 */
export async function readSilentDeviceBackup(): Promise<{ source: 'bridge' | 'folder' | 'opfs' | 'indexeddb'; data: any; updatedAtMs: number } | null> {
  const candidates: Array<{ source: 'bridge' | 'folder' | 'opfs' | 'indexeddb'; data: any; score: number; updatedAtMs: number; isSeed: boolean }> = [];

  try {
    const fromBridge = await readFullBackupFromWindowsDiskBridge(1800);
    const bridgeData = fromBridge?.data || fromBridge;
    if (bridgeData && typeof bridgeData === 'object') {
      candidates.push({
        source: 'bridge',
        data: bridgeData,
        score: scoreBackupRichness(bridgeData),
        updatedAtMs: getBackupUpdatedAtMs(bridgeData, fromBridge?.savedAt),
        isSeed: isMinimalSeedBackup(bridgeData)
      });
    }
  } catch {}

  try {
    const handle = await getStoredDirectoryHandle();
    if (handle) {
      const granted = await verifyDirectoryPermission(handle, false);
      if (granted) {
        const fileHandle = await handle.getFileHandle('Nagah_MS_Fixed_Backup.json', { create: false });
        const file = await fileHandle.getFile();
        const text = await file.text();
        const parsed = JSON.parse(text);
        const folderData = parsed?.data || parsed;
        if (folderData && typeof folderData === 'object') {
          const fallbackIso = parsed?.savedAt || (file.lastModified ? new Date(file.lastModified).toISOString() : null);
          candidates.push({
            source: 'folder',
            data: folderData,
            score: scoreBackupRichness(folderData),
            updatedAtMs: getBackupUpdatedAtMs(folderData, fallbackIso),
            isSeed: isMinimalSeedBackup(folderData)
          });
        }
      }
    }
  } catch {}

  try {
    const fromOpfs = await readOpfsJsonFile<{ savedAt?: string; data?: any }>('Nagah_MS_Fixed_Backup.json');
    const opfsData = fromOpfs?.data || fromOpfs;
    if (opfsData && typeof opfsData === 'object') {
      candidates.push({
        source: 'opfs',
        data: opfsData,
        score: scoreBackupRichness(opfsData),
        updatedAtMs: getBackupUpdatedAtMs(opfsData, fromOpfs?.savedAt),
        isSeed: isMinimalSeedBackup(opfsData)
      });
    }
  } catch {}

  try {
    const cached = await idbGet<{ savedAt: string; data: any }>(STORE_SNAPSHOTS, FULL_BACKUP_KEY);
    if (cached?.data && typeof cached.data === 'object') {
      candidates.push({
        source: 'indexeddb',
        data: cached.data,
        score: scoreBackupRichness(cached.data),
        updatedAtMs: getBackupUpdatedAtMs(cached.data, cached.savedAt),
        isSeed: isMinimalSeedBackup(cached.data)
      });
    }
  } catch {}

  if (candidates.length === 0) return null;
  candidates.sort((a, b) => {
    // 1. Always prefer real data over minimal 3-trainee seed
    if (a.isSeed !== b.isSeed) return a.isSeed ? 1 : -1;
    // 2. If both are real datasets with comparable richness (within 10%), prefer the newest updatedAt
    const maxScore = Math.max(a.score, b.score, 1);
    const scoreDiffRatio = Math.abs(a.score - b.score) / maxScore;
    if (scoreDiffRatio <= 0.1 && a.updatedAtMs !== b.updatedAtMs) {
      return b.updatedAtMs - a.updatedAtMs;
    }
    // 3. Otherwise prefer richer dataset, then newest updatedAt
    if (b.score !== a.score) return b.score - a.score;
    return b.updatedAtMs - a.updatedAtMs;
  });
  return { source: candidates[0].source, data: candidates[0].data, updatedAtMs: candidates[0].updatedAtMs };
}

export function downloadBackupJsonFile(backupData: any, customPrefix = 'Nagah_Local_Backup'): string {
  const now = new Date();
  const stamp = `${now.toISOString().slice(0, 10)}_${String(now.getHours()).padStart(2, '0')}-${String(now.getMinutes()).padStart(2, '0')}`;
  const filename = `${customPrefix}_${stamp}.json`;
  if (typeof document !== 'undefined') {
    const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return filename;
}

export async function getLaptopStorageStatus(): Promise<LaptopStorageStatus> {
  const supportsFolderPicker = typeof window !== 'undefined' && 'showDirectoryPicker' in window;
  const opfsSupported = typeof navigator !== 'undefined' && Boolean(navigator.storage && typeof navigator.storage.getDirectory === 'function');
  let isEmbeddedIframe = false;
  try {
    isEmbeddedIframe = typeof window !== 'undefined' && window.self !== window.top;
  } catch {
    isEmbeddedIframe = true;
  }

  const [handle, bridgeHealth] = await Promise.all([
    getStoredDirectoryHandle(),
    checkWindowsDiskBridgeHealth(700)
  ]);
  const hasHandle = Boolean(handle);
  const hasPermission = handle ? await verifyDirectoryPermission(handle, false) : false;
  const folderName = handle?.name || localStorage.getItem('local_backup_folder_name') || null;
  const meta = (await idbGet<any>(STORE_SNAPSHOTS, META_KEY)) || {};
  const sessions = (await idbGet<Record<string, any>>(STORE_SNAPSHOTS, LOCAL_SESSION_DOC_KEY)) || {};

  let estimatedBytes = 0;
  try {
    if (typeof navigator !== 'undefined' && navigator.storage && navigator.storage.estimate) {
      const est = await navigator.storage.estimate();
      estimatedBytes = est.usage || 0;
    }
  } catch {}

  return {
    supportsFolderPicker,
    opfsSupported,
    isEmbeddedIframe,
    folderName,
    hasHandle,
    hasPermission,
    needsPermission: hasHandle && !hasPermission,
    lastSavedAt: meta.lastSavedAt || null,
    lastRestoredAt: meta.lastRestoredAt || null,
    lastFolderSavedAt: bridgeHealth.fixedUpdatedAt || meta.lastFolderSavedAt || null,
    lastFolderWriteError: bridgeHealth.connected ? null : (meta.lastFolderWriteError || null),
    lastRenewedAt: meta.lastRenewedAt || null,
    estimatedBytes,
    sessionRecordsCount: Object.keys(sessions).length,
    diskBridgeConnected: bridgeHealth.connected,
    diskBridgeDir: bridgeHealth.dir,
    diskBridgeUpdatedAt: bridgeHealth.fixedUpdatedAt,
    diskBridgeLabFiles: bridgeHealth.labFilesCount
  };
}

/**
 * Renews local laptop storage:
 * 1. Archives current local session & backup data to a dated archive file in the chosen folder (or triggers browser download fallback).
 * 2. Prunes temporary caches/old drafts in localStorage & clears temporary logs store while preserving core data.
 */
export async function renewLaptopStorage(latestBackupData?: any): Promise<{
  archivedToFolder: boolean;
  downloadedFallback: boolean;
  archiveFilename: string;
  clearedItemsCount: number;
}> {
  const now = new Date();
  const stamp = `${now.toISOString().slice(0, 10)}_${String(now.getHours()).padStart(2, '0')}-${String(now.getMinutes()).padStart(2, '0')}`;
  const archiveFilename = `Nagah_Archive_${stamp}.json`;

  const existingSessions = (await idbGet<Record<string, any>>(STORE_SNAPSHOTS, LOCAL_SESSION_DOC_KEY)) || {};
  const existingFull = (await idbGet<any>(STORE_SNAPSHOTS, FULL_BACKUP_KEY)) || null;
  const archivePayload = {
    archivedAt: now.toISOString(),
    sessions: existingSessions,
    backup: latestBackupData || existingFull?.data || null
  };

  let archivedToFolder = false;
  let downloadedFallback = false;

  try {
    const handle = await getStoredDirectoryHandle();
    if (handle) {
      const granted = await verifyDirectoryPermission(handle, true);
      if (granted) {
        archivedToFolder = await writeFileToFolder(handle, archiveFilename, archivePayload);
      }
    }
  } catch {
    archivedToFolder = false;
  }

  if (!archivedToFolder && typeof document !== 'undefined') {
    try {
      const blob = new Blob([JSON.stringify(archivePayload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = archiveFilename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      downloadedFallback = true;
    } catch {}
  }

  // Compact temporary localStorage caches & old session drafts (> 14 days)
  let clearedItemsCount = 0;
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k) continue;
      if (k.startsWith('nagah_cache_') || k.startsWith('nagah_lab_attendance_')) {
        keysToRemove.push(k);
      }
    }
    keysToRemove.forEach((k) => {
      localStorage.removeItem(k);
      clearedItemsCount++;
    });
  } catch {}

  await idbClearStore(STORE_LOGS);

  // Retain only recent 14 days of session snapshots inside IndexedDB
  const cutoff = Date.now() - 14 * 86400000;
  const recentSessions: Record<string, any> = {};
  for (const [k, val] of Object.entries(existingSessions)) {
    const ts = new Date(val?.updatedAt || val?.date || 0).getTime();
    if (!ts || ts >= cutoff) {
      recentSessions[k] = val;
    } else {
      clearedItemsCount++;
    }
  }
  await idbSet(STORE_SNAPSHOTS, LOCAL_SESSION_DOC_KEY, recentSessions);

  if (latestBackupData) {
    await idbSet(STORE_SNAPSHOTS, FULL_BACKUP_KEY, {
      savedAt: now.toISOString(),
      data: latestBackupData
    });
  }

  const meta = (await idbGet<any>(STORE_SNAPSHOTS, META_KEY)) || {};
  await idbSet(STORE_SNAPSHOTS, META_KEY, {
    ...meta,
    lastRenewedAt: now.toISOString(),
    lastSavedAt: now.toISOString(),
    sessionRecordsCount: Object.keys(recentSessions).length
  });

  return {
    archivedToFolder,
    downloadedFallback,
    archiveFilename,
    clearedItemsCount
  };
}
