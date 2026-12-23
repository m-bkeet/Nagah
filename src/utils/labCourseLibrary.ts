// Zero-Cloud Laptop-Local Grade & Course Book Library using IndexedDB + OPFS Mirror
// Stores PDFs/slide decks directly on the trainer's device keyed by Grade & Course
// so uploaded books for any grade (e.g., Grade 5) appear automatically everywhere for that grade!

export interface LocalCourseFile {
  id: string;
  courseId: string;
  courseName: string;
  groupName?: string;
  gradeKey?: string;
  gradeLabel?: string;
  fileName: string;
  fileType: 'pdf' | 'image' | 'other';
  fileSize: number;
  updatedAt: number;
  blob: Blob;
}

export type LocalCourseFileMeta = Omit<LocalCourseFile, 'blob'>;

const DB_NAME = 'nagah_local_course_library_v1';
const STORE_NAME = 'course_files';
const DB_VERSION = 2;
const OPFS_DIR_NAME = 'nagah_grade_books_v1';
const LAST_BOOK_STORAGE_KEY = 'nagah_last_grade_book_v1';

export function detectCurriculumGradeKey(rawText: string): { gradeKey: string; gradeLabel: string } {
  const s = String(rawText || '')
    .toLowerCase()
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .trim();

  if (!s) return { gradeKey: 'general', gradeLabel: 'الصف الحالي' };

  // Secondary stage first so "ثالثة ثانوي" doesn't match primary
  if (/(ثانوي|sec|secondary)/.test(s)) {
    if (/(اول|1|اولي|g10|10)/.test(s)) return { gradeKey: 'sec1', gradeLabel: 'الصف الأول الثانوي' };
    if (/(تان|ثان|2|g11|11)/.test(s)) return { gradeKey: 'sec2', gradeLabel: 'الصف الثاني الثانوي' };
    if (/(تالت|ثالث|3|g12|12)/.test(s)) return { gradeKey: 'sec3', gradeLabel: 'الصف الثالث الثانوي' };
  }

  // Preparatory / Middle stage
  if (/(اعدادي|prep|middle)/.test(s)) {
    if (/(اول|1|اولي|g7|7)/.test(s)) return { gradeKey: 'prep1', gradeLabel: 'الصف الأول الإعدادي' };
    if (/(تان|ثان|2|g8|8)/.test(s)) return { gradeKey: 'prep2', gradeLabel: 'الصف الثاني الإعدادي' };
    if (/(تالت|ثالث|3|g9|9)/.test(s)) return { gradeKey: 'prep3', gradeLabel: 'الصف الثالث الإعدادي' };
  }

  // Primary grades 4, 5, 6 (very common in ICT curriculum)
  if (/(رابع|رابعه|g\s*4|grade\s*4|year\s*4|ict\s*4|ict4|\b4\b)/.test(s)) {
    return { gradeKey: 'grade4', gradeLabel: 'الصف الرابع الابتدائي' };
  }
  if (/(خامس|خامسه|g\s*5|grade\s*5|year\s*5|ict\s*5|ict5|\b5\b)/.test(s)) {
    return { gradeKey: 'grade5', gradeLabel: 'الصف الخامس الابتدائي' };
  }
  if (/(سادس|سادسه|g\s*6|grade\s*6|year\s*6|ict\s*6|ict6|\b6\b)/.test(s)) {
    return { gradeKey: 'grade6', gradeLabel: 'الصف السادس الابتدائي' };
  }
  if (/(ثالث|تالت|تالته|g\s*3|grade\s*3|ict\s*3|ict3|\b3\b)/.test(s)) {
    return { gradeKey: 'grade3', gradeLabel: 'الصف الثالث الابتدائي' };
  }
  if (/(ثان|تان|تانيه|g\s*2|grade\s*2|ict\s*2|ict2|\b2\b)/.test(s)) {
    return { gradeKey: 'grade2', gradeLabel: 'الصف الثاني الابتدائي' };
  }
  if (/(اول|اولي|g\s*1|grade\s*1|ict\s*1|ict1|\b1\b)/.test(s)) {
    return { gradeKey: 'grade1', gradeLabel: 'الصف الأول الابتدائي' };
  }

  return { gradeKey: 'general', gradeLabel: rawText.trim() || 'الصف الحالي' };
}

async function mirrorBlobToOpfs(id: string, blob: Blob): Promise<void> {
  try {
    if (typeof navigator === 'undefined' || !navigator.storage?.getDirectory) return;
    const root = await navigator.storage.getDirectory();
    const dir = await root.getDirectoryHandle(OPFS_DIR_NAME, { create: true });
    const fileHandle = await dir.getFileHandle(`${id}.bin`, { create: true });
    const writable = await (fileHandle as any).createWritable();
    await writable.write(blob);
    await writable.close();
  } catch {
    // Ignore OPFS errors in restricted iframes / browsers
  }
}

async function readBlobFromOpfs(id: string): Promise<Blob | null> {
  try {
    if (typeof navigator === 'undefined' || !navigator.storage?.getDirectory) return null;
    const root = await navigator.storage.getDirectory();
    const dir = await root.getDirectoryHandle(OPFS_DIR_NAME, { create: false });
    const fileHandle = await dir.getFileHandle(`${id}.bin`, { create: false });
    return await fileHandle.getFile();
  } catch {
    return null;
  }
}

async function deleteBlobFromOpfs(id: string): Promise<void> {
  try {
    if (typeof navigator === 'undefined' || !navigator.storage?.getDirectory) return;
    const root = await navigator.storage.getDirectory();
    const dir = await root.getDirectoryHandle(OPFS_DIR_NAME, { create: false });
    await dir.removeEntry(`${id}.bin`);
  } catch {
    // Ignore
  }
}

export function getLastOpenedBookId(gradeKey: string): string | null {
  try {
    const raw = localStorage.getItem(LAST_BOOK_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed?.[gradeKey] || null;
  } catch {
    return null;
  }
}

export function setLastOpenedBookId(gradeKey: string, fileId: string): void {
  try {
    const raw = localStorage.getItem(LAST_BOOK_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    parsed[gradeKey || 'general'] = fileId;
    localStorage.setItem(LAST_BOOK_STORAGE_KEY, JSON.stringify(parsed));
  } catch {
    // Ignore
  }
}

function openLibraryDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('المتصفح لا يدعم التخزين المحلي (IndexedDB)'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('by_course', 'courseId', { unique: false });
        store.createIndex('by_grade', 'gradeKey', { unique: false });
      } else {
        const store = req.transaction?.objectStore(STORE_NAME);
        if (store && !store.indexNames.contains('by_grade')) {
          store.createIndex('by_grade', 'gradeKey', { unique: false });
        }
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('فشل فتح مكتبة الجهاز'));
  });
}

export async function saveLocalCourseFile(
  entry: Omit<LocalCourseFile, 'id' | 'updatedAt'>
): Promise<LocalCourseFileMeta> {
  const db = await openLibraryDB();
  const id = `cf_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const detected = detectCurriculumGradeKey(
    `${entry.courseName || ''} ${entry.groupName || ''} ${entry.fileName || ''}`
  );
  const fullRecord: LocalCourseFile = {
    ...entry,
    gradeKey: entry.gradeKey || detected.gradeKey,
    gradeLabel: entry.gradeLabel || detected.gradeLabel,
    id,
    updatedAt: Date.now()
  };

  // Mirror file blob cleanly to OPFS in parallel (persistent device storage)
  mirrorBlobToOpfs(id, entry.blob).catch(() => {});

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(fullRecord);
    tx.oncomplete = () => {
      db.close();
      const { blob: _blob, ...meta } = fullRecord;
      if (meta.gradeKey) {
        setLastOpenedBookId(meta.gradeKey, meta.id);
      }
      resolve(meta);
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error || new Error('فشل حفظ الملف محلياً على الجهاز'));
    };
  });
}

export interface ListLocalFilesQuery {
  courseId?: string;
  gradeKey?: string;
  matchText?: string;
}

export async function listLocalCourseFiles(
  courseOrQuery?: string | ListLocalFilesQuery
): Promise<LocalCourseFileMeta[]> {
  try {
    const query: ListLocalFilesQuery =
      typeof courseOrQuery === 'string'
        ? { courseId: courseOrQuery }
        : courseOrQuery || {};

    const inferredTarget = query.gradeKey
      ? { gradeKey: query.gradeKey, gradeLabel: '' }
      : query.matchText
      ? detectCurriculumGradeKey(query.matchText)
      : { gradeKey: 'general', gradeLabel: '' };

    const targetGradeKey = inferredTarget.gradeKey;
    const db = await openLibraryDB();

    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        db.close();
        const items: LocalCourseFile[] = Array.isArray(req.result) ? req.result : [];
        const filtered = items.filter((item) => {
          // If no filter specified at all, return everything
          if (!query.courseId && (!targetGradeKey || targetGradeKey === 'general')) return true;
          // Exact courseId match always passes
          if (query.courseId && item.courseId === query.courseId) return true;
          // Grade match: match either stored gradeKey or inferred from item's course/file/group name
          if (targetGradeKey && targetGradeKey !== 'general') {
            const itemGrade =
              item.gradeKey && item.gradeKey !== 'general'
                ? item.gradeKey
                : detectCurriculumGradeKey(
                    `${item.courseName || ''} ${item.groupName || ''} ${item.fileName || ''}`
                  ).gradeKey;
            if (itemGrade === targetGradeKey) return true;
          }
          return false;
        });

        resolve(
          filtered
            .map(({ blob: _b, ...meta }) => meta)
            .sort((a, b) => b.updatedAt - a.updatedAt)
        );
      };
      req.onerror = () => {
        db.close();
        reject(req.error);
      };
    });
  } catch {
    return [];
  }
}

export async function getLocalCourseFile(id: string): Promise<LocalCourseFile | null> {
  try {
    const db = await openLibraryDB();
    const record = await new Promise<LocalCourseFile | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(id);
      req.onsuccess = () => {
        db.close();
        resolve((req.result as LocalCourseFile) || null);
      };
      req.onerror = () => {
        db.close();
        reject(req.error);
      };
    });
    if (record && record.blob && record.blob.size > 0) return record;
    if (record) {
      const opfsBlob = await readBlobFromOpfs(id);
      if (opfsBlob) return { ...record, blob: opfsBlob };
    }
    return record;
  } catch {
    return null;
  }
}

export async function deleteLocalCourseFile(id: string): Promise<void> {
  deleteBlobFromOpfs(id).catch(() => {});
  const db = await openLibraryDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(id);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

export function formatBytesCompact(bytes: number): string {
  if (!bytes || bytes < 1024) return `${bytes || 0} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
