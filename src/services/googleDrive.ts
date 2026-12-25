// Google Drive Cloud Storage & File Service for Nagah Platform
import { GoogleDriveBackupFile } from '../types';
import { getGoogleDriveThumbnailUrl } from '../utils/googleDriveHelper';
import { auth } from '../lib/firebase';
import { signInWithPopup, GoogleAuthProvider } from 'firebase/auth';

declare global {
  interface Window {
    google?: any;
    gapi?: any;
  }
}

const DRIVE_UPLOAD_URL = 'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart';
const DRIVE_FILES_URL = 'https://www.googleapis.com/drive/v3/files';
const LEGACY_TOKEN_KEY = 'nagah_google_drive_token';
const LEGACY_USER_KEY = 'nagah_google_drive_user';

export type DetectedDriveGradeKey =
  | 'grade4'
  | 'grade5'
  | 'grade6'
  | 'prep1'
  | 'prep2'
  | 'prep3'
  | 'sec1'
  | 'sec2'
  | 'general';

export interface DriveLibraryFile {
  id: string;
  name: string;
  mimeType: string;
  size?: string;
  modifiedTime?: string;
  createdTime?: string;
  webViewLink?: string;
  thumbnailLink?: string;
  detectedGradeKey?: DetectedDriveGradeKey;
  detectedGradeLabelAr?: string;
}

export function classifyDriveCurriculumFile(fileName: string): {
  detectedGradeKey: DetectedDriveGradeKey;
  detectedGradeLabelAr: string;
} {
  const s = String(fileName || '')
    .toLowerCase()
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه');

  if (/(sec\s*2|s2|ثاني\s*ثانوي|تاني\s*ثانوي|ثانيه\s*ثانوي|بكالوريا|بكلوريا|البرمجه\s*والذكاء)/.test(s)) {
    return { detectedGradeKey: 'sec2', detectedGradeLabelAr: 'تانية ثانوي بكالوريا (Sec 2)' };
  }
  if (/(sec\s*1|s1|اول\s*ثانوي|اولي\s*ثانوي)/.test(s)) {
    return { detectedGradeKey: 'sec1', detectedGradeLabelAr: 'أولى ثانوي (Sec 1)' };
  }
  if (/(prep\s*3|p3|ثالث\s*اعدادي|ثالثه\s*اعدادي|تالته\s*اعدادي|3\s*اعدادي|python.*ai|computational\s*thinking)/.test(s)) {
    return { detectedGradeKey: 'prep3', detectedGradeLabelAr: 'تالتة إعدادي (Prep 3)' };
  }
  if (/(prep\s*2|p2|ثاني\s*اعدادي|ثانيه\s*اعدادي|تاني\s*اعدادي|2\s*اعدادي)/.test(s)) {
    return { detectedGradeKey: 'prep2', detectedGradeLabelAr: 'تانية إعدادي (Prep 2)' };
  }
  if (/(prep\s*1|first\s*prep|p1|اول\s*اعدادي|اولي\s*اعدادي|1\s*اعدادي)/.test(s)) {
    return { detectedGradeKey: 'prep1', detectedGradeLabelAr: 'أولى إعدادي (Prep 1)' };
  }
  if (/(grade\s*6|prim\s*6|ict\s*6|p6|السادس|سادسه|ساته|6\s*ابتدائي)/.test(s)) {
    return { detectedGradeKey: 'grade6', detectedGradeLabelAr: 'الصف السادس الابتدائي' };
  }
  if (/(grade\s*5|prim\s*5|ict\s*5|p5|الخامس|خامسه|5\s*ابتدائي)/.test(s)) {
    return { detectedGradeKey: 'grade5', detectedGradeLabelAr: 'الصف الخامس الابتدائي' };
  }
  if (/(grade\s*4|prim\s*4|ict\s*4|p4|الرابع|رابعه|4\s*ابتدائي)/.test(s)) {
    return { detectedGradeKey: 'grade4', detectedGradeLabelAr: 'الصف الرابع الابتدائي' };
  }
  return { detectedGradeKey: 'general', detectedGradeLabelAr: 'ملف عام' };
}

export class GoogleDriveService {
  private static cachedAccessToken: string | null = null;
  private static tokenExpiresAt: number = 0;
  private static cachedUser: { email?: string; name?: string; picture?: string } | null = null;
  private static studentPhotosFolderId: string | null = null;
  private static curriculumFolderId: string | null = null;
  private static lifecycleAttached = false;

  private static attachLifecycleCleanup() {
    if (this.lifecycleAttached || typeof window === 'undefined') return;
    this.lifecycleAttached = true;
    // Purge any legacy browser-stored OAuth tokens
    try {
      sessionStorage.removeItem(LEGACY_TOKEN_KEY);
      sessionStorage.removeItem(LEGACY_USER_KEY);
      localStorage.removeItem(LEGACY_TOKEN_KEY);
      localStorage.removeItem(LEGACY_USER_KEY);
    } catch {}
    const clearTokens = () => this.disconnect();
    window.addEventListener('nagah-before-logout', clearTokens);
    window.addEventListener('nagah_auth_expired', clearTokens);
  }

  static isConfigured(): boolean {
    return true;
  }

  static isConnected(): boolean {
    return Boolean(this.getStoredToken());
  }

  // Strictly in-memory OAuth access token (never persisted to localStorage/sessionStorage)
  static getStoredToken(): string | null {
    this.attachLifecycleCleanup();
    if (this.cachedAccessToken && (this.tokenExpiresAt === 0 || Date.now() < this.tokenExpiresAt)) {
      return this.cachedAccessToken;
    }
    if (this.cachedAccessToken && this.tokenExpiresAt > 0 && Date.now() >= this.tokenExpiresAt) {
      this.disconnect();
    }
    return null;
  }

  static getConnectedUser(): { email?: string; name?: string; picture?: string } | null {
    if (!this.getStoredToken()) return null;
    return this.cachedUser;
  }

  static saveToken(token: string, expiresInSeconds: number = 3600) {
    this.attachLifecycleCleanup();
    const expiresAt = Date.now() + Math.max(60, expiresInSeconds - 60) * 1000;
    this.cachedAccessToken = token;
    this.tokenExpiresAt = expiresAt;
  }

  static setConnectedUser(user: { email?: string; name?: string; picture?: string } | null) {
    this.cachedUser = user;
  }

  static disconnect() {
    this.cachedAccessToken = null;
    this.tokenExpiresAt = 0;
    this.cachedUser = null;
    this.studentPhotosFolderId = null;
    this.curriculumFolderId = null;
    try {
      sessionStorage.removeItem(LEGACY_TOKEN_KEY);
      sessionStorage.removeItem(LEGACY_USER_KEY);
      localStorage.removeItem(LEGACY_TOKEN_KEY);
      localStorage.removeItem(LEGACY_USER_KEY);
    } catch {}
  }

  // Request OAuth access token using Google Identity Services (GIS) or Firebase Auth Provider
  static async requestAccessToken(forceInteractive = false): Promise<string> {
    this.attachLifecycleCleanup();
    const existingToken = !forceInteractive ? this.getStoredToken() : null;
    if (existingToken) {
      return existingToken;
    }

    const requiredScopes = [
      'https://www.googleapis.com/auth/drive.file',
      'https://www.googleapis.com/auth/drive.readonly',
      'https://www.googleapis.com/auth/userinfo.email',
      'https://www.googleapis.com/auth/userinfo.profile'
    ];

    // 1. Try Firebase Auth Google Provider first if available
    try {
      if (auth) {
        const provider = new GoogleAuthProvider();
        requiredScopes.forEach(s => provider.addScope(s));
        provider.setCustomParameters({ prompt: forceInteractive ? 'consent' : 'select_account' });

        const result = await signInWithPopup(auth, provider);
        const credential = GoogleAuthProvider.credentialFromResult(result);
        const token = credential?.accessToken;

        if (token) {
          this.saveToken(token, 3600);
          if (result.user) {
            this.setConnectedUser({
              email: result.user.email || '',
              name: result.user.displayName || 'مدير النظام',
              picture: result.user.photoURL || ''
            });
          }
          return token;
        }
      }
    } catch (firebaseAuthErr) {
      console.warn('[GoogleDriveService] Firebase Auth popup notice:', firebaseAuthErr);
    }

    // 2. Fallback to Google Identity Services (GIS)
    return new Promise((resolve, reject) => {
      if (typeof window !== 'undefined' && window.google?.accounts?.oauth2) {
        try {
          const client = window.google.accounts.oauth2.initTokenClient({
            client_id: '303545128372-rca45auh51sii7416n6e44ckdj5hme2o.apps.googleusercontent.com',
            scope: requiredScopes.join(' '),
            callback: async (tokenResponse: any) => {
              if (tokenResponse.error) {
                reject(new Error(`فشل الاتصال بـ Google Drive: ${tokenResponse.error}`));
                return;
              }
              if (tokenResponse.access_token) {
                this.saveToken(tokenResponse.access_token, Number(tokenResponse.expires_in) || 3600);
                try {
                  const uRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
                    headers: { Authorization: `Bearer ${tokenResponse.access_token}` }
                  });
                  if (uRes.ok) {
                    const uData = await uRes.json();
                    this.setConnectedUser({
                      email: uData.email,
                      name: uData.name,
                      picture: uData.picture
                    });
                  }
                } catch (e) {
                  console.warn('Could not fetch user profile:', e);
                }
                resolve(tokenResponse.access_token);
              } else {
                reject(new Error('لم يتم استلام رمز المصادقة من Google'));
              }
            }
          });

          client.requestAccessToken({ prompt: forceInteractive ? 'consent' : '' });
        } catch (err: any) {
          reject(new Error(`تعذر بدء جلسة Google Drive: ${err?.message || err}`));
        }
      } else {
        reject(new Error('خدمة Google Identity Services غير محملة في المتصفح'));
      }
    });
  }

  // Search PDF / Google Docs / Slides curriculum books in user's Google Drive (drive.readonly)
  static async searchDrivePdfFiles(searchQuery: string = '', tokenOverride?: string): Promise<DriveLibraryFile[]> {
    let token = tokenOverride || this.getStoredToken();
    if (!token) {
      token = await this.requestAccessToken(false);
    }

    const sanitizedTerm = searchQuery.trim().replace(/'/g, "\\'");
    const mimeClause = `(mimeType = 'application/pdf' or mimeType = 'application/vnd.google-apps.document' or mimeType = 'application/vnd.google-apps.presentation')`;
    const nameClause = sanitizedTerm ? ` and name contains '${sanitizedTerm}'` : '';
    const query = `${mimeClause}${nameClause} and trashed = false`;
    const url = `${DRIVE_FILES_URL}?q=${encodeURIComponent(query)}&orderBy=modifiedTime desc&pageSize=40&fields=files(id,name,mimeType,size,createdTime,modifiedTime,webViewLink,thumbnailLink)`;

    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` }
    });

    if (res.status === 401 || res.status === 403) {
      this.disconnect();
      throw new Error('انتهت صلاحية جلسة Google Drive أو يلزم منح صلاحية القراءة (drive.readonly). يرجى إعادة تسجيل الدخول.');
    }
    if (!res.ok) {
      const errTxt = await res.text().catch(() => '');
      throw new Error(`تعذر جلب ملفات Google Drive: ${errTxt || res.statusText}`);
    }

    const data = await res.json();
    const rawFiles: DriveLibraryFile[] = Array.isArray(data.files) ? data.files : [];
    return rawFiles.map((f) => ({
      ...f,
      ...classifyDriveCurriculumFile(f.name)
    }));
  }

  // Scan up to 100 Drive PDFs/Docs/Slides and classify them across Grade 4, 5, 6, Prep 1, Prep 3, Sec 2
  static async scanCurriculumLibraryFiles(tokenOverride?: string): Promise<DriveLibraryFile[]> {
    let token = tokenOverride || this.getStoredToken();
    if (!token) {
      token = await this.requestAccessToken(false);
    }

    const mimeClause = `(mimeType = 'application/pdf' or mimeType = 'application/vnd.google-apps.document' or mimeType = 'application/vnd.google-apps.presentation')`;
    const query = `${mimeClause} and trashed = false`;
    const url = `${DRIVE_FILES_URL}?q=${encodeURIComponent(query)}&orderBy=modifiedTime desc&pageSize=100&fields=files(id,name,mimeType,size,createdTime,modifiedTime,webViewLink,thumbnailLink)`;

    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` }
    });

    if (res.status === 401 || res.status === 403) {
      this.disconnect();
      throw new Error('انتهت صلاحية جلسة Google Drive أو يلزم منح صلاحية القراءة (drive.readonly). يرجى إعادة تسجيل الدخول.');
    }
    if (!res.ok) {
      const errTxt = await res.text().catch(() => '');
      throw new Error(`تعذر مسح ملفات المناهج في Google Drive: ${errTxt || res.statusText}`);
    }

    const data = await res.json();
    const rawFiles: DriveLibraryFile[] = Array.isArray(data.files) ? data.files : [];
    const orderWeight: Record<DetectedDriveGradeKey, number> = {
      grade4: 1,
      grade5: 2,
      grade6: 3,
      prep1: 4,
      prep2: 5,
      prep3: 6,
      sec1: 7,
      sec2: 8,
      general: 99
    };

    return rawFiles
      .map((f) => ({
        ...f,
        ...classifyDriveCurriculumFile(f.name)
      }))
      .sort((a, b) => {
        const wa = orderWeight[a.detectedGradeKey || 'general'];
        const wb = orderWeight[b.detectedGradeKey || 'general'];
        return wa - wb;
      });
  }

  // Download PDF bytes from Google Drive (supports native PDF and Google Docs/Slides export)
  static async downloadDriveFileArrayBuffer(
    fileId: string,
    mimeType: string = 'application/pdf',
    tokenOverride?: string
  ): Promise<ArrayBuffer> {
    let token = tokenOverride || this.getStoredToken();
    if (!token) {
      token = await this.requestAccessToken(false);
    }

    const isGoogleWorkspaceDoc =
      mimeType === 'application/vnd.google-apps.document' ||
      mimeType === 'application/vnd.google-apps.presentation';

    const url = isGoogleWorkspaceDoc
      ? `${DRIVE_FILES_URL}/${encodeURIComponent(fileId)}/export?mimeType=application/pdf`
      : `${DRIVE_FILES_URL}/${encodeURIComponent(fileId)}?alt=media`;

    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` }
    });

    if (res.status === 401 || res.status === 403) {
      this.disconnect();
      throw new Error('انتهت صلاحية جلسة Google Drive. يرجى إعادة ربط الحساب.');
    }
    if (!res.ok) {
      throw new Error(`تعذر تنزيل الملف من Google Drive (رمز ${res.status})`);
    }

    return await res.arrayBuffer();
  }

  // Find or create dedicated folder for Student Photos
  static async getOrCreateStudentPhotosFolder(tokenOverride?: string): Promise<string> {
    if (this.studentPhotosFolderId) return this.studentPhotosFolderId;
    const token = tokenOverride || await this.requestAccessToken();
    if (!token) throw new Error('يرجى ربط حساب Google Drive أولاً');

    const folderName = 'Nagah_Student_Photos';
    const query = `name = '${folderName}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`;
    const searchUrl = `${DRIVE_FILES_URL}?q=${encodeURIComponent(query)}&fields=files(id,name)`;

    try {
      const searchRes = await fetch(searchUrl, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (searchRes.ok) {
        const searchData = await searchRes.json();
        if (searchData.files && searchData.files.length > 0) {
          this.studentPhotosFolderId = searchData.files[0].id;
          return searchData.files[0].id;
        }
      }

      // Create folder if not found
      const createRes = await fetch(DRIVE_FILES_URL, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          name: folderName,
          mimeType: 'application/vnd.google-apps.folder',
          description: 'مجلد صور المتدربين والطلاب لمركز النجاح للتدريب'
        })
      });

      if (createRes.ok) {
        const createData = await createRes.json();
        this.studentPhotosFolderId = createData.id;
        return createData.id;
      }
    } catch (err) {
      console.warn('[GoogleDriveService] Error finding/creating student photos folder:', err);
    }

    return '';
  }

  // Upload student photo directly to Google Drive
  static async uploadStudentPhoto(
    source: File | Blob | string,
    studentName: string = 'student',
    studentCode?: string,
    tokenOverride?: string
  ): Promise<{ success: boolean; fileId: string; photoUrl: string; fileName: string }> {
    let token = tokenOverride || this.getStoredToken();
    if (!token) {
      token = await this.requestAccessToken();
    }

    let blob: Blob;
    let contentType = 'image/jpeg';

    if (typeof source === 'string') {
      if (source.startsWith('data:')) {
        const parts = source.split(',');
        const mimeMatch = parts[0].match(/:(.*?);/);
        contentType = mimeMatch ? mimeMatch[1] : 'image/jpeg';
        const byteString = atob(parts[1]);
        const ab = new ArrayBuffer(byteString.length);
        const ia = new Uint8Array(ab);
        for (let i = 0; i < byteString.length; i++) {
          ia[i] = byteString.charCodeAt(i);
        }
        blob = new Blob([ab], { type: contentType });
      } else {
        // Source is already a URL
        return {
          success: true,
          fileId: '',
          photoUrl: source,
          fileName: `${studentCode || 'std'}_photo.jpg`
        };
      }
    } else {
      blob = source;
      contentType = source.type || 'image/jpeg';
    }

    const folderId = await this.getOrCreateStudentPhotosFolder(token).catch(() => '');
    const cleanCode = (studentCode || '').replace(/[^a-zA-Z0-9_-]/g, '_');
    const cleanName = (studentName || 'trainee').replace(/[^a-zA-Z0-9_\u0600-\u06FF]/g, '_');
    const fileName = `Photo_${cleanCode || 'std'}_${cleanName}_${Date.now()}.jpg`;

    const metadata: any = {
      name: fileName,
      mimeType: contentType,
      description: `صورة المتدرب: ${studentName} (${studentCode || ''})`
    };

    if (folderId) {
      metadata.parents = [folderId];
    }

    const boundary = '-------314159265358979323846';
    const delimiter = `\r\n--${boundary}\r\n`;
    const closeDelimiter = `\r\n--${boundary}--`;

    const metadataPart = delimiter +
      'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
      JSON.stringify(metadata) +
      delimiter +
      `Content-Type: ${contentType}\r\n\r\n`;

    const metadataBlob = new Blob([metadataPart], { type: 'text/plain' });
    const closeBlob = new Blob([closeDelimiter], { type: 'text/plain' });
    const multipartBody = new Blob([metadataBlob, blob, closeBlob]);

    const uploadRes = await fetch(DRIVE_UPLOAD_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': `multipart/related; boundary=${boundary}`
      },
      body: multipartBody
    });

    if (!uploadRes.ok) {
      const errText = await uploadRes.text();
      if (uploadRes.status === 401) {
        this.disconnect();
        throw new Error('انتهت صلاحية جلسة Google Drive. يرجى إعادة تسجيل الدخول بحساب Google');
      }
      throw new Error(`فشل رفع صورة المتدرب إلى Google Drive: ${errText}`);
    }

    const uploadData = await uploadRes.json();
    const fileId = uploadData.id;

    // Make photo accessible via link for display in cards and badges
    try {
      await fetch(`${DRIVE_FILES_URL}/${fileId}/permissions`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          role: 'reader',
          type: 'anyone'
        })
      });
    } catch (permErr) {
      console.warn('[GoogleDriveService] Permission grant notice:', permErr);
    }

    const photoUrl = getGoogleDriveThumbnailUrl(fileId, 400);

    return {
      success: true,
      fileId,
      photoUrl,
      fileName
    };
  }

  // Delete file from Google Drive (prevent orphaned files)
  static async deleteDriveFile(fileId: string, tokenOverride?: string): Promise<boolean> {
    if (!fileId || fileId.trim().length === 0) return true;
    const token = tokenOverride || this.getStoredToken();
    if (!token) return false;

    try {
      const res = await fetch(`${DRIVE_FILES_URL}/${fileId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });

      // 204 No Content or 404 Not Found (already deleted) are successes
      return res.status === 204 || res.status === 404 || res.ok;
    } catch (err) {
      console.warn('[GoogleDriveService] deleteDriveFile warning:', err);
      return false;
    }
  }

  // Find or create a specific folder for curriculum files
  static async getOrCreateCurriculumFolder(tokenOverride?: string): Promise<string> {
    if (this.curriculumFolderId) return this.curriculumFolderId;
    const token = tokenOverride || this.getStoredToken();
    if (!token) return '';

    const folderName = 'مناهج مركز النجاح للتدريب';
    const query = `name = '${folderName}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`;
    const searchUrl = `${DRIVE_FILES_URL}?q=${encodeURIComponent(query)}&fields=files(id)`;

    try {
      const searchRes = await fetch(searchUrl, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (searchRes.ok) {
        const searchData = await searchRes.json();
        if (searchData.files && searchData.files.length > 0) {
          this.curriculumFolderId = searchData.files[0].id;
          return searchData.files[0].id;
        }
      }

      // Create folder if not found
      const createRes = await fetch(DRIVE_FILES_URL, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          name: folderName,
          mimeType: 'application/vnd.google-apps.folder',
          description: 'مجلد مخصص لمناهج ومذكرات دورات مركز النجاح للتدريب والاستشارات'
        })
      });

      if (createRes.ok) {
        const createData = await createRes.json();
        this.curriculumFolderId = createData.id;
        return createData.id;
      }
    } catch (err) {
      console.error('Error finding/creating curriculum folder:', err);
    }

    return '';
  }

  // Upload binary file directly to Google Drive (PDFs, PPT, Videos, Course Materials)
  static async uploadFile(
    file: File, 
    folderId?: string, 
    tokenOverride?: string,
    onProgress?: (percent: number, loadedBytes: number, totalBytes: number) => void
  ): Promise<{ success: boolean; fileId: string; webViewLink?: string; webContentLink?: string }> {
    let token = tokenOverride || this.getStoredToken();
    if (!token) {
      token = await this.requestAccessToken();
    }

    const targetFolderId = folderId || await this.getOrCreateCurriculumFolder(token);

    const metadata: any = {
      name: file.name,
      mimeType: file.type || 'application/octet-stream',
      description: 'مرفق أو ملف دورة تدريبية تم رفعه عبر منصة النجاح'
    };

    if (targetFolderId) {
      metadata.parents = [targetFolderId];
    }

    const boundary = '-------314159265358979323846';
    const delimiter = `\r\n--${boundary}\r\n`;
    const closeDelimiter = `\r\n--${boundary}--`;

    const metadataPart = delimiter +
      'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
      JSON.stringify(metadata) +
      delimiter +
      `Content-Type: ${file.type || 'application/octet-stream'}\r\n\r\n`;

    const metadataBlob = new Blob([metadataPart], { type: 'text/plain' });
    const closeBlob = new Blob([closeDelimiter], { type: 'text/plain' });
    const multipartBody = new Blob([metadataBlob, file, closeBlob]);

    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', DRIVE_UPLOAD_URL);
      xhr.setRequestHeader('Authorization', `Bearer ${token}`);
      xhr.setRequestHeader('Content-Type', `multipart/related; boundary=${boundary}`);

      if (xhr.upload && onProgress) {
        xhr.upload.onprogress = (e) => {
          if (e.lengthComputable) {
            const percent = Math.round((e.loaded / e.total) * 100);
            onProgress(percent, e.loaded, e.total);
          }
        };
      }

      xhr.onload = async () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          try {
            const data = JSON.parse(xhr.responseText);
            const fileId = data.id;

            // Grant read permission
            fetch(`${DRIVE_FILES_URL}/${fileId}/permissions`, {
              method: 'POST',
              headers: {
                Authorization: `Bearer ${token}`,
                'Content-Type': 'application/json'
              },
              body: JSON.stringify({ role: 'reader', type: 'anyone' })
            }).catch(() => {});

            if (onProgress) onProgress(100, file.size, file.size);
            resolve({
              success: true,
              fileId,
              webViewLink: `https://drive.google.com/file/d/${fileId}/view?usp=sharing`,
              webContentLink: `https://drive.google.com/uc?export=download&id=${fileId}`
            });
          } catch (parseErr) {
            reject(new Error('فشل معالجة استجابة Google Drive'));
          }
        } else if (xhr.status === 401) {
          GoogleDriveService.disconnect();
          reject(new Error('انتهت صلاحية الجلسة، يرجى إعادة تسجيل الدخول بحساب Google'));
        } else {
          reject(new Error(`فشل الرفع إلى Google Drive (رمز ${xhr.status}): ${xhr.responseText}`));
        }
      };

      xhr.onerror = () => {
        reject(new Error('حدث خطأ في الاتصال بالشبكة أثناء الرفع إلى Google Drive'));
      };

      xhr.send(multipartBody);
    });
  }

  // Upload backup snapshot to Google Drive
  static async uploadBackup(backupData: any, tokenOverride?: string): Promise<{ success: boolean; fileId: string; fileName: string }> {
    let token = tokenOverride || this.getStoredToken();
    if (!token) {
      token = await this.requestAccessToken();
    }

    const dateStr = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const fileName = `Nagah_MS_Backup_${dateStr}.json`;
    const fileContent = JSON.stringify(backupData, null, 2);

    const metadata = {
      name: fileName,
      mimeType: 'application/json',
      description: 'نسخة احتياطية سحابية كاملة من نظام إدارة مركز النجاح للتدريب والاستشارات'
    };

    const boundary = '-------314159265358979323846';
    const delimiter = `\r\n--${boundary}\r\n`;
    const closeDelimiter = `\r\n--${boundary}--`;

    const multipartRequestBody =
      delimiter +
      'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
      JSON.stringify(metadata) +
      delimiter +
      'Content-Type: application/json\r\n\r\n' +
      fileContent +
      closeDelimiter;

    const response = await fetch(DRIVE_UPLOAD_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': `multipart/related; boundary=${boundary}`
      },
      body: multipartRequestBody
    });

    if (!response.ok) {
      const err = await response.text();
      if (response.status === 401) {
        this.disconnect();
        throw new Error('انتهت صلاحية الجلسة في Google Drive، يرجى إعادة تسجيل الدخول');
      }
      throw new Error(`فشل رفع النسخة السحابية: ${err}`);
    }

    const data = await response.json();
    return {
      success: true,
      fileId: data.id,
      fileName
    };
  }

  // List existing backups from Google Drive
  static async listBackups(tokenOverride?: string): Promise<GoogleDriveBackupFile[]> {
    const token = tokenOverride || this.getStoredToken();
    if (!token) return [];

    const query = "name contains 'Nagah_MS_Backup' and trashed=false";
    const url = `${DRIVE_FILES_URL}?q=${encodeURIComponent(query)}&orderBy=createdTime desc&fields=files(id,name,size,createdTime,modifiedTime)`;

    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${token}`
      }
    });

    if (!response.ok) {
      if (response.status === 401) {
        this.disconnect();
      }
      return [];
    }

    const data = await response.json();
    return data.files || [];
  }

  // Download a backup snapshot from Google Drive
  static async downloadBackup(fileId: string, tokenOverride?: string): Promise<any> {
    const token = tokenOverride || this.getStoredToken();
    if (!token) {
      throw new Error('يرجى تسجيل الدخول بحساب Google أولاً');
    }

    const url = `${DRIVE_FILES_URL}/${fileId}?alt=media`;
    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${token}`
      }
    });

    if (!response.ok) {
      throw new Error('فشل تحميل ملف النسخة الاحتياطية من Google Drive');
    }

    const json = await response.json();
    return json;
  }

  // Encrypt any Term Archive / Backup JSON with AES-256-GCM + PBKDF2 SHA-256 using Web Crypto API
  static async encryptArchivePayload(archiveData: any, passphrase: string): Promise<any> {
    const cleanPass = String(passphrase || '').trim();
    if (!cleanPass || typeof window === 'undefined' || !window.crypto?.subtle) {
      return archiveData;
    }
    const enc = new TextEncoder();
    const salt = window.crypto.getRandomValues(new Uint8Array(16));
    const iv = window.crypto.getRandomValues(new Uint8Array(12));
    const keyMaterial = await window.crypto.subtle.importKey(
      'raw',
      enc.encode(cleanPass),
      { name: 'PBKDF2' },
      false,
      ['deriveKey']
    );
    const derivedKey = await window.crypto.subtle.deriveKey(
      { name: 'PBKDF2', salt, iterations: 100000, hash: 'SHA-256' },
      keyMaterial,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt']
    );
    const plainBytes = enc.encode(JSON.stringify(archiveData));
    const cipherBuf = await window.crypto.subtle.encrypt({ name: 'AES-GCM', iv }, derivedKey, plainBytes);
    const toB64 = (arr: Uint8Array) => {
      let bin = '';
      for (let i = 0; i < arr.length; i++) bin += String.fromCharCode(arr[i]);
      return btoa(bin);
    };
    return {
      format: 'NAGAH_ENCRYPTED_TERM_ARCHIVE_V1',
      algorithm: 'AES-256-GCM',
      kdf: 'PBKDF2-SHA256-100000',
      termTitle: archiveData?.termTitle || 'أرشيف فصل دراسي',
      archivedAt: archiveData?.archivedAt || new Date().toISOString(),
      saltB64: toB64(salt),
      ivB64: toB64(iv),
      cipherB64: toB64(new Uint8Array(cipherBuf))
    };
  }

  // Upload (optionally AES-256 encrypted) Term Archive JSON directly to Google Drive
  static async uploadTermArchive(
    archiveData: any,
    passphrase?: string,
    tokenOverride?: string
  ): Promise<{ success: boolean; fileId: string; fileName: string; encrypted: boolean }> {
    let token = tokenOverride || this.getStoredToken();
    if (!token) {
      token = await this.requestAccessToken();
    }

    const encrypted = Boolean(passphrase && passphrase.trim().length > 0);
    const finalPayload = encrypted
      ? await this.encryptArchivePayload(archiveData, passphrase!.trim())
      : archiveData;

    const dateStr = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const safeTitle = String(archiveData?.termTitle || 'TermArchive').replace(/[^\w\u0600-\u06FF-]+/g, '_').slice(0, 32);
    const fileName = `Nagah_TermArchive_${safeTitle}_${dateStr}${encrypted ? '.enc' : ''}.json`;
    const fileContent = JSON.stringify(finalPayload, null, 2);

    const folderId = await this.getOrCreateCurriculumFolder(token).catch(() => '');
    const metadata: any = {
      name: fileName,
      mimeType: 'application/json',
      description: encrypted
        ? 'أرشيف فصل دراسي مشفر (AES-256) من نظام مركز النجاح للتدريب'
        : 'أرشيف فصل دراسي من نظام مركز النجاح للتدريب'
    };
    if (folderId) metadata.parents = [folderId];

    const boundary = '-------314159265358979323846';
    const delimiter = `\r\n--${boundary}\r\n`;
    const closeDelimiter = `\r\n--${boundary}--`;
    const multipartRequestBody =
      delimiter +
      'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
      JSON.stringify(metadata) +
      delimiter +
      'Content-Type: application/json\r\n\r\n' +
      fileContent +
      closeDelimiter;

    const response = await fetch(DRIVE_UPLOAD_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': `multipart/related; boundary=${boundary}`
      },
      body: multipartRequestBody
    });

    if (!response.ok) {
      if (response.status === 401) {
        this.disconnect();
        throw new Error('انتهت صلاحية جلسة Google Drive، يرجى إعادة الربط');
      }
      const err = await response.text();
      throw new Error(`فشل رفع أرشيف الفصل إلى Google Drive: ${err}`);
    }

    const data = await response.json();
    return { success: true, fileId: data.id, fileName, encrypted };
  }
}
