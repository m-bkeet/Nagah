/**
 * Structured Local Folder Vault for Student Lab PCs.
 *
 * Automatically organizes every downloaded/synced student file into the exact hierarchy:
 *   [Selected Root Folder] / [Course Name] / [Group Name] / [Student Code] / [Category]
 *
 * Categories:
 *   - الكتب_والملخصات   (Books & Summaries sent by trainer)
 *   - الاختبارات_والنتائج (Exam records & graded result sheets)
 *   - الشهادات          (Student official certificates)
 *
 * Supports:
 *   1) Windows Desktop Electron bridge (window.nagahLabAgent.workspaceWriteFile) if running as Desktop app
 *   2) Browser File System Access API (window.showDirectoryPicker) with persistent IndexedDB DirectoryHandle
 *   3) Graceful fallback to standard browser download if the browser doesn't support File System Access API
 */

const DISK_VAULT_DB = 'nagah_student_disk_vault_v1';
const DISK_VAULT_STORE = 'handles';
const ROOT_HANDLE_KEY = 'student_root_dir_handle';
const ROOT_META_KEY = 'nagah_student_local_folder_meta_v1';

export type StudentDiskCategory = 'books' | 'exams' | 'certificates';

const CATEGORY_FOLDER_NAMES: Record<StudentDiskCategory, string> = {
  books: 'الكتب_والملخصات',
  exams: 'الاختبارات_والنتائج',
  certificates: 'الشهادات'
};

export interface StudentFolderContext {
  courseName?: string;
  groupName?: string;
  studentCode: string;
  studentName?: string;
}

export interface LocalFolderStatus {
  supported: boolean;
  connected: boolean;
  folderName: string;
  isDesktopNative: boolean;
}

export function sanitizeDiskSegment(raw: string, fallback: string): string {
  const cleaned = String(raw || '')
    .replace(/[<>:"/\\|?*\x00-\x1f]/g, '_')
    .replace(/\.+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned.slice(0, 72) || fallback;
}

export function buildStructuredPathPreview(
  ctx: StudentFolderContext,
  category?: StudentDiskCategory,
  rootLabel = 'مجلد الحفظ المحلي'
): string {
  const course = sanitizeDiskSegment(ctx.courseName || '', 'الدورة_التدريبية');
  const group = sanitizeDiskSegment(ctx.groupName || '', 'المجموعة');
  const code = sanitizeDiskSegment(ctx.studentCode || '', 'STUDENT').toUpperCase();
  const segments = [rootLabel, course, group, code];
  if (category) {
    segments.push(CATEGORY_FOLDER_NAMES[category]);
  }
  return segments.join(' / ');
}

function openDiskVaultDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DISK_VAULT_DB, 1);
      req.onupgradeneeded = () => {
        try {
          if (!req.result.objectStoreNames.contains(DISK_VAULT_STORE)) {
            req.result.createObjectStore(DISK_VAULT_STORE);
          }
        } catch {}
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function storeRootDirHandle(handle: any): Promise<void> {
  const db = await openDiskVaultDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(DISK_VAULT_STORE, 'readwrite');
      tx.objectStore(DISK_VAULT_STORE).put(handle, ROOT_HANDLE_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
  try {
    localStorage.setItem(
      ROOT_META_KEY,
      JSON.stringify({ folderName: String(handle?.name || 'NagahLab'), connectedAt: Date.now() })
    );
  } catch {}
}

async function loadRootDirHandle(): Promise<any | null> {
  const db = await openDiskVaultDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(DISK_VAULT_STORE, 'readonly');
      const req = tx.objectStore(DISK_VAULT_STORE).get(ROOT_HANDLE_KEY);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function clearSavedLocalRootFolder(): Promise<void> {
  try {
    localStorage.removeItem(ROOT_META_KEY);
  } catch {}
  const db = await openDiskVaultDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(DISK_VAULT_STORE, 'readwrite');
      tx.objectStore(DISK_VAULT_STORE).delete(ROOT_HANDLE_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function getStudentLocalFolderStatus(): Promise<LocalFolderStatus> {
  if (typeof window === 'undefined') {
    return { supported: false, connected: false, folderName: '', isDesktopNative: false };
  }
  const desktopBridge = (window as any).nagahLabAgent;
  if (desktopBridge && typeof desktopBridge.workspaceWriteFile === 'function') {
    return {
      supported: true,
      connected: true,
      folderName: 'NagahLab',
      isDesktopNative: true
    };
  }
  const pickerSupported = typeof (window as any).showDirectoryPicker === 'function';
  if (!pickerSupported) {
    return { supported: false, connected: false, folderName: '', isDesktopNative: false };
  }
  const handle = await loadRootDirHandle();
  if (handle) {
    return {
      supported: true,
      connected: true,
      folderName: String(handle.name || 'NagahLab'),
      isDesktopNative: false
    };
  }
  return { supported: true, connected: false, folderName: '', isDesktopNative: false };
}

export async function pickStudentLocalRootFolder(): Promise<{
  ok: boolean;
  folderName?: string;
  message: string;
}> {
  if (typeof window === 'undefined') {
    return { ok: false, message: 'غير متاح في هذه البيئة' };
  }
  const picker = (window as any).showDirectoryPicker;
  if (typeof picker !== 'function') {
    return {
      ok: false,
      message: 'متصفحك الحالي لا يدعم اختيار مجلد مباشر — استخدم Microsoft Edge أو Chrome الحديث (وسيتم التحميل العادي تلقائياً).'
    };
  }
  try {
    const dirHandle = await picker({
      id: 'nagah-lab-student-root',
      mode: 'readwrite',
      startIn: 'documents'
    });
    if (!dirHandle) {
      return { ok: false, message: 'لم يتم اختيار مجلد' };
    }
    await storeRootDirHandle(dirHandle);
    return {
      ok: true,
      folderName: String(dirHandle.name || 'NagahLab'),
      message: `تم ربط مجلد الحفظ المحلي (${dirHandle.name}) بنجاح! سيتم تنظيم الملفات تلقائياً حسب الدورة / المجموعة / كود الطالب.`
    };
  } catch (err: any) {
    if (err?.name === 'AbortError') {
      return { ok: false, message: 'تم إلغاء اختيار المجلد' };
    }
    return { ok: false, message: 'تعذر الوصول للمجلد المختار، تأكد من منح الإذن.' };
  }
}

async function ensureWritePermission(handle: any, promptIfNeeded: boolean): Promise<boolean> {
  if (!handle) return false;
  try {
    if (typeof handle.queryPermission === 'function') {
      const q = await handle.queryPermission({ mode: 'readwrite' });
      if (q === 'granted') return true;
    }
    if (promptIfNeeded && typeof handle.requestPermission === 'function') {
      const r = await handle.requestPermission({ mode: 'readwrite' });
      return r === 'granted';
    }
  } catch {}
  return false;
}

function base64OrDataUrlToUint8Array(input: string): Uint8Array {
  const clean = input.includes(',') ? input.slice(input.indexOf(',') + 1) : input;
  const binary = atob(clean);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export async function saveFileToStudentStructuredFolder(params: {
  context: StudentFolderContext;
  category: StudentDiskCategory;
  fileName: string;
  blob?: Blob;
  base64Data?: string;
  fileUrl?: string;
  textContent?: string;
  promptPermissionIfNeeded?: boolean;
  fallbackBrowserDownload?: boolean;
}): Promise<{
  ok: boolean;
  savedToStructuredDisk: boolean;
  relativePath: string;
  message: string;
}> {
  const courseSeg = sanitizeDiskSegment(params.context.courseName || '', 'الدورة_التدريبية');
  const groupSeg = sanitizeDiskSegment(params.context.groupName || '', 'المجموعة');
  const studentSeg = sanitizeDiskSegment(params.context.studentCode || '', 'STUDENT').toUpperCase();
  const catSeg = CATEGORY_FOLDER_NAMES[params.category];
  const safeFile = sanitizeDiskSegment(params.fileName, 'file.bin');
  const relativePath = `${courseSeg}/${groupSeg}/${studentSeg}/${catSeg}/${safeFile}`;

  let bytes: Uint8Array | null = null;
  try {
    if (params.blob) {
      bytes = new Uint8Array(await params.blob.arrayBuffer());
    } else if (params.textContent !== undefined) {
      bytes = new TextEncoder().encode(params.textContent);
    } else if (params.base64Data) {
      bytes = base64OrDataUrlToUint8Array(params.base64Data);
    } else if (params.fileUrl) {
      const resp = await fetch(params.fileUrl);
      if (resp.ok) {
        bytes = new Uint8Array(await resp.arrayBuffer());
      }
    }
  } catch {}

  if (!bytes) {
    return {
      ok: false,
      savedToStructuredDisk: false,
      relativePath,
      message: 'تعذر تجهيز محتوى الملف للحفظ المحلي.'
    };
  }

  // 1) Native Windows Desktop Bridge (if running inside Nagah Desktop Electron app)
  const desktopBridge = typeof window !== 'undefined' ? (window as any).nagahLabAgent : null;
  if (desktopBridge && typeof desktopBridge.workspaceWriteFile === 'function') {
    try {
      const res = await desktopBridge.workspaceWriteFile({
        relativePath,
        bytes: Array.from(bytes),
        overwrite: true
      });
      if (res?.ok) {
        return {
          ok: true,
          savedToStructuredDisk: true,
          relativePath: res.absolutePath || relativePath,
          message: `تم الحفظ تلقائياً في: ${relativePath}`
        };
      }
    } catch {}
  }

  // 2) Browser File System Access API (connected root directory)
  const rootHandle = await loadRootDirHandle();
  if (rootHandle) {
    const granted = await ensureWritePermission(rootHandle, Boolean(params.promptPermissionIfNeeded));
    if (granted) {
      try {
        const courseDir = await rootHandle.getDirectoryHandle(courseSeg, { create: true });
        const groupDir = await courseDir.getDirectoryHandle(groupSeg, { create: true });
        const studentDir = await groupDir.getDirectoryHandle(studentSeg, { create: true });
        const catDir = await studentDir.getDirectoryHandle(catSeg, { create: true });
        const fileHandle = await catDir.getFileHandle(safeFile, { create: true });
        const writable = await fileHandle.createWritable();
        await writable.write(bytes);
        await writable.close();
        return {
          ok: true,
          savedToStructuredDisk: true,
          relativePath: `${rootHandle.name}/${relativePath}`,
          message: `تم الحفظ داخل مجلدك المنظم: ${rootHandle.name}/${relativePath}`
        };
      } catch {}
    }
  }

  // 3) Graceful fallback: standard browser download (only when explicitly requested)
  if (params.fallbackBrowserDownload && typeof window !== 'undefined') {
    try {
      const dlBlob = params.blob || new Blob([bytes]);
      const url = URL.createObjectURL(dlBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${studentSeg}_${safeFile}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      return {
        ok: true,
        savedToStructuredDisk: false,
        relativePath,
        message: `تم تنزيل الملف (${safeFile}) إلى جهازك.`
      };
    } catch {}
  }

  return {
    ok: false,
    savedToStructuredDisk: false,
    relativePath,
    message: 'اربط «مجلد الحفظ المحلي» مرة واحدة لحفظ الملفات تلقائياً داخل مجلد دورتك وكودك.'
  };
}
