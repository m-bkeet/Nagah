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
 * console errors and wasted 127.0.0.1 requests â€” so it is strictly gated.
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
      return reject(new Error('IndexedDB ØºÙŠØ± Ù…Ø¯Ø¹ÙˆÙ… ÙÙŠ Ù‡Ø°Ø§ Ø§Ù„Ù…ØªØµÙØ­'));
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
    req.onerror = () => reject(req.error || new Error('ÙØ´Ù„ ÙØªØ­ Ù‚Ø§Ø¹Ø¯Ø© Ø§Ù„Ø¨ÙŠØ§Ù†Ø§Øª Ø§Ù„Ù…Ø­Ù„ÙŠØ©'));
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
      error: 'Ù‡Ø°Ø§ Ø§Ù„Ù…ØªØµÙØ­ Ù„Ø§ ÙŠØ¯Ø¹Ù… Ø±Ø¨Ø· Ø§Ù„Ù…Ø¬Ù„Ø¯Ø§Øª Ù…Ø¨Ø§Ø´Ø±Ø©. Ø§Ø³ØªØ®Ø¯Ù… Ø£Ø¯Ø§Ø© Ø§Ù„Ù‡Ø§Ø±Ø¯ Ø§Ù„ØªÙ„Ù‚Ø§Ø¦ÙŠØ© (C:\\Nagah_Local_Storage) Ù„Ø±Ø¨Ø· Ø§Ù„Ø¬Ù‡Ø§Ø² Ø¨Ø¯ÙˆÙ† Ù‚ÙŠÙˆØ¯ Ø§Ù„Ù…ØªØµÙØ­.'
    };
  }

  if (inIframe) {
    return {
      success: false,
      needsNewTab: true,
      error: 'Ù†Ø§ÙØ°Ø© Ø§Ù„Ù…Ø¹Ø§ÙŠÙ†Ø© Ø§Ù„Ù…ØµØºØ±Ø© ØªÙ…Ù†Ø¹ Ø±Ø¨Ø· Ù…Ø¬Ù„Ø¯Ø§Øª Ø§Ù„ÙˆÙŠÙ†Ø¯ÙˆØ². Ø§ÙØªØ­ Ø§Ù„Ù…Ù†ØµØ© ÙÙŠ ØªØ¨ÙˆÙŠØ¨ Ù…Ø³ØªÙ‚Ù„ Ø£Ùˆ Ø´ØºÙ‘Ù„ Ø£Ø¯Ø§Ø© Ø§Ù„Ù‡Ø§Ø±Ø¯ (.bat).'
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
        error: 'Ù„Ù… ÙŠØªÙ… Ù…Ù†Ø­ Ø§Ù„Ù…ØªØµÙØ­ Ø¥Ø°Ù† Ø§Ù„ÙƒØªØ§Ø¨Ø© Ø¯Ø§Ø®Ù„ Ø§Ù„Ù…Ø¬Ù„Ø¯ Ø§Ù„Ù…Ø®ØªØ§Ø±.'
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
        error: 'ÙˆÙŠÙ†Ø¯ÙˆØ² ÙˆØ§Ù„Ù…ØªØµÙØ­ ÙŠÙ…Ù†Ø¹Ø§Ù† Ø±Ø¨Ø· Ù…Ø¬Ù„Ø¯ Ø±Ø¦ÙŠØ³ÙŠ Ù…Ø¨Ø§Ø´Ø± (Ù…Ø«Ù„ C:\\ Ø£Ùˆ Ø³Ø·Ø­ Ø§Ù„Ù…ÙƒØªØ¨ Ø£Ùˆ Ø§Ù„ØªÙ†Ø²ÙŠÙ„Ø§Øª). Ø£Ù†Ø´Ø¦ Ù…Ø¬Ù„Ø¯Ø§Ù‹ ÙØ±Ø¹ÙŠØ§Ù‹ Ø¨Ø§Ø³Ù… Ù…Ø«Ù„ Nagah_Backup Ø¨Ø§Ù„Ø¯Ø§Ø®Ù„ ÙˆØ§Ø®ØªØ±Ù‡ â€” Ø£Ùˆ Ø´ØºÙ‘Ù„ Ø£Ø¯Ø§Ø© Ø§Ù„Ù‡Ø§Ø±Ø¯ (.bat) Ù„Ù„Ø­ÙØ¸ Ø£ÙˆØªÙˆÙ…Ø§ØªÙŠÙƒ ÙÙŠ C:\\Nagah_Local_Storage.'
      };
    }
    return { success: false, error: msg || 'ØªØ¹Ø°Ø± ØªØ­Ø¯ÙŠØ¯ Ù…Ø¬Ù„Ø¯ Ø§Ù„Ù„Ø§Ø¨' };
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
  error?: string;
}> {
  const nowIso = new Date().toISOString();
  await idbSet(STORE_SNAPSHOTS, FULL_BACKUP_KEY, {
    savedAt: nowIso,
    data: backupData
  });

  // Always mirror into Origin Private File System (OPFS) â€” zero prompts, disk-backed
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
    writeError = err?.message || 'ØªØ¹Ø°Ø± Ø§Ù„ÙƒØªØ§Ø¨Ø© ÙÙŠ Ù…Ø¬Ù„Ø¯ Ø§Ù„Ø¬Ù‡Ø§Ø²';
  }

  const anyHardDriveSuccess = savedToDiskBridge || savedToFolder;
  await idbSet(STORE_SNAPSHOTS, META_KEY, {
    ...meta,
    lastSavedAt: nowIso,
    lastFolderSavedAt: folderSavedAt,
    lastFolderWriteError: anyHardDriveSuccess
      ? null
      : (writeError || (needsPermission ? 'Ø¨Ø§Ù†ØªØ¸Ø§Ø± Ù…ÙˆØ§ÙÙ‚Ø© Ø§Ù„Ù…ØªØµÙØ­ Ø¹Ù„Ù‰ ØªØ¹Ø¯ÙŠÙ„ Ø§Ù„Ù…Ø¬Ù„Ø¯' : (!hasHandle ? 'Ù„Ù… ÙŠØªÙ… ØªÙØ¹ÙŠÙ„ Ø®Ø¯Ù…Ø© Ø§Ù„Ù‡Ø§Ø±Ø¯ Ø£Ùˆ Ø±Ø¨Ø· Ù…Ø¬Ù„Ø¯ Ø¨Ø¹Ø¯' : null)))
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
 * Used automatically on app boot to reconcile device storage with server/cloud.
 */
export async function readSilentDeviceBackup(): Promise<{ source: 'bridge' | 'folder' | 'opfs' | 'indexeddb'; data: any } | null> {
  try {
    const fromBridge = await readFullBackupFromWindowsDiskBridge(1800);
    if (fromBridge && typeof fromBridge === 'object') {
      return { source: 'bridge', data: fromBridge?.data || fromBridge };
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
        if (parsed && typeof parsed === 'object') {
          return { source: 'folder', data: parsed?.data || parsed };
        }
      }
    }
  } catch {}

  try {
    const fromOpfs = await readOpfsJsonFile<{ savedAt?: string; data?: any }>('Nagah_MS_Fixed_Backup.json');
    const opfsData = fromOpfs?.data || fromOpfs;
    if (opfsData && typeof opfsData === 'object') {
      return { source: 'opfs', data: opfsData };
    }
  } catch {}

  try {
    const cached = await idbGet<{ savedAt: string; data: any }>(STORE_SNAPSHOTS, FULL_BACKUP_KEY);
    if (cached?.data && typeof cached.data === 'object') {
      return { source: 'indexeddb', data: cached.data };
    }
  } catch {}

  return null;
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
