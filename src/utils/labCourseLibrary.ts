// Zero-Cloud Laptop-Local Course Library using IndexedDB
// Stores PDFs/slide decks directly on the trainer's device keyed by Course (shared automatically across all groups of that course!)

export interface LocalCourseFile {
  id: string;
  courseId: string;
  courseName: string;
  fileName: string;
  fileType: 'pdf' | 'image' | 'other';
  fileSize: number;
  updatedAt: number;
  blob: Blob;
}

export type LocalCourseFileMeta = Omit<LocalCourseFile, 'blob'>;

const DB_NAME = 'nagah_local_course_library_v1';
const STORE_NAME = 'course_files';
const DB_VERSION = 1;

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
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('فشل فتح مكتبة الجهاز'));
  });
}

export async function saveLocalCourseFile(entry: Omit<LocalCourseFile, 'id' | 'updatedAt'>): Promise<LocalCourseFileMeta> {
  const db = await openLibraryDB();
  const id = `cf_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const fullRecord: LocalCourseFile = {
    ...entry,
    id,
    updatedAt: Date.now()
  };

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(fullRecord);
    tx.oncomplete = () => {
      db.close();
      const { blob: _blob, ...meta } = fullRecord;
      resolve(meta);
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error || new Error('فشل حفظ الملف محلياً على الجهاز'));
    };
  });
}

export async function listLocalCourseFiles(courseId?: string): Promise<LocalCourseFileMeta[]> {
  try {
    const db = await openLibraryDB();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = courseId ? store.index('by_course').getAll(courseId) : store.getAll();
      req.onsuccess = () => {
        db.close();
        const items: LocalCourseFile[] = Array.isArray(req.result) ? req.result : [];
        resolve(
          items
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
    return await new Promise((resolve, reject) => {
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
  } catch {
    return null;
  }
}

export async function deleteLocalCourseFile(id: string): Promise<void> {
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
