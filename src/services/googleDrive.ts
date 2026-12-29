// Google Drive Cloud Storage & File Service for Nagah Platform
import { GoogleDriveBackupFile } from '../types';
import { getGoogleDriveThumbnailUrl } from '../utils/googleDriveHelper';
import firebaseConfig from '../../firebase-applet-config.json';
import { getWorkspaceAccessToken } from './googleWorkspace';

declare global {
  interface Window {
    google?: any;
    gapi?: any;
  }
}

const DEFAULT_OAUTH_CLIENT_ID =
  (typeof import.meta !== 'undefined' && (import.meta as any).env?.VITE_GOOGLE_OAUTH_CLIENT_ID) ||
  (firebaseConfig as any)?.oAuthClientId ||
  '303545128372-rca45auh51sii7416n6e44ckdj5hme2o.apps.googleusercontent.com';

function loadGsiScript(timeoutMs = 12000): Promise<void> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined') {
      return reject(new Error('خدمة Google Drive متاحة داخل المتصفح فقط'));
    }
    if (window.google?.accounts?.oauth2) {
      return resolve();
    }

    let settled = false;
    const finish = (err?: Error) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (err) reject(err);
      else resolve();
    };

    const timer = setTimeout(() => {
      finish(new Error('انتهى وقت تحميل خدمة Google Identity Services. تأكد من الاتصال بالإنترنت وعدم حجب accounts.google.com.'));
    }, timeoutMs);

    const existing = document.getElementById('google-gsi-client') as HTMLScriptElement | null;
    if (existing) {
      const checkReady = () => {
        if (window.google?.accounts?.oauth2) finish();
      };
      existing.addEventListener('load', checkReady, { once: true });
      existing.addEventListener('error', () => finish(new Error('تعذر تحميل مكتبة Google Identity Services')), { once: true });
      // In case script already loaded before listener attached
      setTimeout(checkReady, 250);
      return;
    }

    const script = document.createElement('script');
    script.id = 'google-gsi-client';
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => {
      if (window.google?.accounts?.oauth2) finish();
      else setTimeout(() => {
        if (window.google?.accounts?.oauth2) finish();
        else finish(new Error('تم تحميل السكربت لكن واجهة Google OAuth غير جاهزة'));
      }, 200);
    };
    script.onerror = () => finish(new Error('تعذر تحميل مكتبة Google Identity Services (تأكد من الاتصال بالإنترنت)'));
    document.head.appendChild(script);
  });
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
  private static nagahRootFolderId: string | null = null;
  private static nagahSubfoldersCache: Record<string, string> = {};
  private static lifecycleAttached = false;

  static readonly STANDARD_NAGAH_SUBFOLDERS = [
    'Students',
    'Student Photos',
    'Certificates',
    'Exams',
    'Assignments',
    'Submissions',
    'Study Materials',
    'Booklets',
    'Reports',
    'Backups',
    'Lab',
    'Exports'
  ] as const;

  private static attachLifecycleCleanup() {
    if (this.lifecycleAttached || typeof window === 'undefined') return;
    this.lifecycleAttached = true;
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

  // Short-lived OAuth access token survives same-tab reloads via sessionStorage until expiry or logout
  static getStoredToken(): string | null {
    this.attachLifecycleCleanup();
    if (this.cachedAccessToken && (this.tokenExpiresAt === 0 || Date.now() < this.tokenExpiresAt)) {
      return this.cachedAccessToken;
    }
    if (typeof window !== 'undefined') {
      try {
        const raw = sessionStorage.getItem(LEGACY_TOKEN_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed?.token && (!parsed.expiresAt || Date.now() < Number(parsed.expiresAt))) {
            this.cachedAccessToken = String(parsed.token);
            this.tokenExpiresAt = Number(parsed.expiresAt) || 0;
            return this.cachedAccessToken;
          }
          sessionStorage.removeItem(LEGACY_TOKEN_KEY);
        }
      } catch {}
    }
    if (this.cachedAccessToken && this.tokenExpiresAt > 0 && Date.now() >= this.tokenExpiresAt) {
      this.cachedAccessToken = null;
      this.tokenExpiresAt = 0;
    }
    return null;
  }

  static getConnectedUser(): { email?: string; name?: string; picture?: string } | null {
    if (this.cachedUser) return this.cachedUser;
    if (typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem(LEGACY_USER_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && (parsed.email || parsed.name)) {
            this.cachedUser = parsed;
            return parsed;
          }
        }
      } catch {}
    }
    return null;
  }

  static saveToken(token: string, expiresInSeconds: number = 3600) {
    this.attachLifecycleCleanup();
    const expiresAt = Date.now() + Math.max(60, expiresInSeconds - 60) * 1000;
    this.cachedAccessToken = token;
    this.tokenExpiresAt = expiresAt;
    if (typeof window !== 'undefined') {
      try {
        sessionStorage.setItem(LEGACY_TOKEN_KEY, JSON.stringify({ token, expiresAt }));
      } catch {}
    }
  }

  static setConnectedUser(user: { email?: string; name?: string; picture?: string } | null) {
    this.cachedUser = user;
    if (typeof window !== 'undefined') {
      try {
        if (user) {
          localStorage.setItem(LEGACY_USER_KEY, JSON.stringify(user));
        } else {
          localStorage.removeItem(LEGACY_USER_KEY);
        }
      } catch {}
    }
  }

  static disconnect() {
    this.cachedAccessToken = null;
    this.tokenExpiresAt = 0;
    this.cachedUser = null;
    this.studentPhotosFolderId = null;
    this.curriculumFolderId = null;
    this.nagahRootFolderId = null;
    this.nagahSubfoldersCache = {};
    try {
      sessionStorage.removeItem(LEGACY_TOKEN_KEY);
      sessionStorage.removeItem(LEGACY_USER_KEY);
      localStorage.removeItem(LEGACY_TOKEN_KEY);
      localStorage.removeItem(LEGACY_USER_KEY);
    } catch {}
  }

  private static assertOwnerOrAdminDriveAccess() {
    if (typeof window === 'undefined') return;
    try {
      const rawUser = sessionStorage.getItem('success_v7_user') || localStorage.getItem('success_v7_user');
      if (rawUser) {
        const parsed = JSON.parse(rawUser);
        const role = String(parsed?.role || '').toLowerCase();
        if (role && !['super_admin', 'admin', 'branch_manager'].includes(role)) {
          throw new Error('ربط Google Drive مخصص لحساب المالك والإدارة العليا فقط.');
        }
      } else {
        const path = String(window.location?.pathname || '').toLowerCase();
        const hash = String(window.location?.hash || '').toLowerCase();
        if (/student|parent|lab-student|register/.test(`${path} ${hash}`)) {
          throw new Error('لا يُسمح لبوابات الطلاب أو أولياء الأمور بربط حساب Google Drive الخاص بالمركز.');
        }
      }
    } catch (err: any) {
      if (err?.message && err.message.includes('Google Drive')) throw err;
    }
  }

  private static async findOrCreateFolder(
    folderName: string,
    token: string,
    parentId?: string,
    description?: string
  ): Promise<string> {
    const safeName = folderName.replace(/'/g, "\\'");
    const parentClause = parentId ? ` and '${parentId}' in parents` : '';
    const query = `name = '${safeName}' and mimeType = 'application/vnd.google-apps.folder'${parentClause} and trashed = false`;
    const searchUrl = `${DRIVE_FILES_URL}?q=${encodeURIComponent(query)}&fields=files(id,name)&pageSize=5`;

    const searchRes = await fetch(searchUrl, {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (searchRes.ok) {
      const searchData = await searchRes.json();
      if (Array.isArray(searchData.files) && searchData.files.length > 0) {
        return searchData.files[0].id;
      }
    }

    const body: any = {
      name: folderName,
      mimeType: 'application/vnd.google-apps.folder',
      description: description || `مجلد ${folderName} — منصة النجاح للتدريب والاستشارات`
    };
    if (parentId) body.parents = [parentId];

    const createRes = await fetch(DRIVE_FILES_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(body)
    });
    if (!createRes.ok) return '';
    const created = await createRes.json();
    return created?.id || '';
  }

  // Idempotently ensure the standardized Nagah folder hierarchy without duplicating existing folders
  static async ensureNagahFolderTree(
    tokenOverride?: string
  ): Promise<{ rootId: string; folders: Record<string, string> }> {
    const token = tokenOverride || this.getStoredToken() || (await this.requestAccessToken(false));
    if (!token) throw new Error('يرجى ربط حساب Google Drive أولاً');

    if (!this.nagahRootFolderId) {
      this.nagahRootFolderId = await this.findOrCreateFolder(
        'Nagah',
        token,
        undefined,
        'المجلد الرئيسي الموحد لمركز النجاح للتدريب والاستشارات'
      );
    }

    const rootId = this.nagahRootFolderId || '';
    if (!rootId) return { rootId: '', folders: {} };

    for (const subName of this.STANDARD_NAGAH_SUBFOLDERS) {
      if (!this.nagahSubfoldersCache[subName]) {
        const id = await this.findOrCreateFolder(subName, token, rootId);
        if (id) this.nagahSubfoldersCache[subName] = id;
      }
    }

    return {
      rootId,
      folders: { ...this.nagahSubfoldersCache }
    };
  }

  // Request OAuth access token using Google Identity Services (GIS) directly (client-side OAuth)
  // Avoids Firebase /__/auth/handler popup which triggers "The requested action is invalid" across origins/Electron.
  static async requestAccessToken(forceInteractive = false): Promise<string> {
    this.attachLifecycleCleanup();
    this.assertOwnerOrAdminDriveAccess();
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

    // Electron Desktop loopback OAuth (Desktop client).
    // When running inside Electron desktop with loopback configured, NEVER fall back to the web GIS popup
    // (which is blocked by Electron's setWindowOpenHandler).
    const desktopBridge = typeof window !== 'undefined' ? (window as any).nagahDesktop : null;
    let desktopLoopbackEnabled = false;
    if (desktopBridge?.googleOAuthLoopback && desktopBridge?.googleOAuthAvailable) {
      try {
        desktopLoopbackEnabled = Boolean(await desktopBridge.googleOAuthAvailable());
      } catch {
        desktopLoopbackEnabled = false;
      }
    }
    if (desktopLoopbackEnabled) {
      const res = await desktopBridge.googleOAuthLoopback(requiredScopes);
      if (res?.ok && res.accessToken) {
        this.saveToken(res.accessToken, Number(res.expiresIn) || 3600);
        try {
          const uRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
            headers: { Authorization: `Bearer ${res.accessToken}` }
          });
          if (uRes.ok) {
            const uData = await uRes.json();
            this.setConnectedUser({ email: uData.email, name: uData.name, picture: uData.picture });
          }
        } catch {}
        return res.accessToken;
      }
      const errCode = String(res?.error || 'oauth_failed');
      if (errCode === 'access_denied') {
        throw new Error('تم إلغاء ربط Google Drive من المتصفح.');
      }
      if (errCode === 'timeout') {
        throw new Error('انتهت مهلة تسجيل الدخول بـ Google Drive في المتصفح الخارجي. يرجى المحاولة مرة أخرى.');
      }
      if (errCode === 'flow_in_progress') {
        throw new Error('توجد نافذة تسجيل دخول Google Drive مفتوحة بالفعل في المتصفح.');
      }
      throw new Error(`تعذر إتمام ربط Google Drive عبر تطبيق الديسكتوب (${errCode}).`);
    }

    await loadGsiScript();

    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const clientId = DEFAULT_OAUTH_CLIENT_ID;

    return new Promise((resolve, reject) => {
      if (typeof window === 'undefined' || !window.google?.accounts?.oauth2) {
        reject(new Error('خدمة Google Identity Services غير محملة في المتصفح.'));
        return;
      }

      let settled = false;
      const done = (fn: () => void) => {
        if (settled) return;
        settled = true;
        clearTimeout(popupTimeout);
        fn();
      };

      const popupTimeout = setTimeout(() => {
        done(() =>
          reject(
            new Error(
              'انتهت مهلة نافذة تسجيل الدخول بـ Google Drive. يرجى المحاولة مرة أخرى والسماح بالنوافذ المنبثقة (Popups).'
            )
          )
        );
      }, 120000);

      try {
        const client = window.google.accounts.oauth2.initTokenClient({
          client_id: clientId,
          scope: requiredScopes.join(' '),
          callback: async (tokenResponse: any) => {
            if (tokenResponse?.error) {
              const rawErr = `${tokenResponse.error} ${tokenResponse.error_description || ''}`.trim();
              const isOriginIssue = /origin|redirect_uri|invalid_request|action is invalid|unauthorized/i.test(rawErr);
              done(() =>
                reject(
                  new Error(
                    isOriginIssue
                      ? `فشل ربط Google Drive بسبب عدم اعتماد النطاق (${origin}) في إعدادات OAuth Authorized JavaScript Origins داخل Google Cloud Console.`
                      : `فشل الاتصال بـ Google Drive: ${rawErr}`
                  )
                )
              );
              return;
            }
            if (tokenResponse?.access_token) {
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
              done(() => resolve(tokenResponse.access_token));
            } else {
              done(() => reject(new Error('لم يتم استلام رمز المصادقة من Google')));
            }
          },
          error_callback: (errObj: any) => {
            const errType = String(errObj?.type || errObj?.message || 'unknown');
            if (errType === 'popup_closed') {
              done(() => reject(new Error('تم إغلاق نافذة تسجيل الدخول بـ Google قبل إتمام الربط.')));
            } else if (errType === 'popup_failed_to_open') {
              done(() => reject(new Error('المتصفح حجب نافذة تسجيل الدخول المنبثقة (Popup). يرجى السماح بالنوافذ المنبثقة لهذا الموقع ثم إعادة المحاولة.')));
            } else {
              done(() =>
                reject(
                  new Error(
                    `تعذر إتمام مصادقة Google Drive (${errType}). تأكد من اعتماد النطاق (${origin}) في Google Cloud Console OAuth Client.`
                  )
                )
              );
            }
          }
        });

        client.requestAccessToken({ prompt: forceInteractive ? 'select_account consent' : '' });
      } catch (err: any) {
        done(() => reject(new Error(`تعذر بدء جلسة Google Drive: ${err?.message || err}`)));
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

    // Privacy by default: do NOT automatically grant public anyone-with-link permissions
    // on student photos. Files stay private inside the owner's Drive folder.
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

            // Privacy by default: keep uploaded files private in the owner's Nagah folder
            // instead of automatically creating public "anyone" links.
            if (onProgress) onProgress(100, file.size, file.size);
            resolve({
              success: true,
              fileId,
              webViewLink: `https://drive.google.com/file/d/${fileId}/view`,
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

  // Verify an uploaded backup file exists and has non-zero size before considering backup complete
  static async verifyBackupFile(fileId: string, tokenOverride?: string): Promise<{ verified: boolean; sizeBytes: number }> {
    const token = tokenOverride || this.getStoredToken();
    if (!token || !fileId) return { verified: false, sizeBytes: 0 };
    try {
      const res = await fetch(`${DRIVE_FILES_URL}/${encodeURIComponent(fileId)}?fields=id,name,size,trashed`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) return { verified: false, sizeBytes: 0 };
      const meta = await res.json();
      const sizeBytes = Number(meta?.size || 0);
      return { verified: Boolean(meta?.id && !meta?.trashed && sizeBytes > 0), sizeBytes };
    } catch {
      return { verified: false, sizeBytes: 0 };
    }
  }

  // Upload backup snapshot to Google Drive (non-destructive: creates new timestamped snapshot & verifies integrity)
  static async uploadBackup(
    backupData: any,
    tokenOverride?: string
  ): Promise<{ success: boolean; fileId: string; fileName: string; verified?: boolean; sizeBytes?: number }> {
    if (!backupData || typeof backupData !== 'object') {
      throw new Error('بيانات النسخة الاحتياطية غير صالحة أو فارغة — تم إيقاف الرفع لحماية النسخ السابقة.');
    }
    const fileContent = JSON.stringify(backupData, null, 2);
    if (!fileContent || fileContent.length < 20) {
      throw new Error('حجم ملف النسخة الاحتياطية غير مكتمل — تم إلغاء الرفع لحماية النسخ السابقة.');
    }

    let token = tokenOverride || this.getStoredToken();
    if (!token) {
      token = await this.requestAccessToken();
    }

    const dateStr = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const fileName = `Nagah_MS_Backup_${dateStr}.json`;

    let backupsFolderId = '';
    try {
      const tree = await this.ensureNagahFolderTree(token);
      backupsFolderId = tree.folders['Backups'] || tree.rootId || '';
    } catch {}

    const metadata: any = {
      name: fileName,
      mimeType: 'application/json',
      description: 'نسخة احتياطية سحابية كاملة من نظام إدارة مركز النجاح للتدريب والاستشارات'
    };
    if (backupsFolderId) {
      metadata.parents = [backupsFolderId];
    }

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
    const check = await this.verifyBackupFile(data.id, token);
    if (!check.verified) {
      throw new Error('تم رفع الملف لكن تعذر التحقق من سلامته على Google Drive — لم يتم حذف أي نسخ سابقة.');
    }
    return {
      success: true,
      fileId: data.id,
      fileName,
      verified: check.verified,
      sizeBytes: check.sizeBytes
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

  /**
   * Silent non-destructive cloud mirror to Google Drive (Nagah/Backups).
   * Only runs when an active in-session OAuth token already exists (never spawns popups or stores tokens in localStorage).
   */
  static async syncImmutableCloudMirrorBackup(
    backupData: any,
    options?: { minIntervalMs?: number; force?: boolean }
  ): Promise<{ synced: boolean; skippedReason?: string; fileId?: string; fileName?: string; syncedAt?: string }> {
    if (typeof window === 'undefined') {
      return { synced: false, skippedReason: 'non_browser' };
    }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      return { synced: false, skippedReason: 'offline' };
    }
    if (!backupData || typeof backupData !== 'object') {
      return { synced: false, skippedReason: 'invalid_payload' };
    }
    const hasCoreRecords =
      (Array.isArray(backupData.trainees) && backupData.trainees.length > 0) ||
      (Array.isArray(backupData.exams) && backupData.exams.length > 0) ||
      (Array.isArray(backupData.courses) && backupData.courses.length > 0);
    if (!hasCoreRecords) {
      return { synced: false, skippedReason: 'empty_payload' };
    }

    const token = this.getStoredToken() || (await getWorkspaceAccessToken().catch(() => null));
    if (!token) {
      return { synced: false, skippedReason: 'no_active_token' };
    }

    const META_KEY = 'nagah_drive_last_mirror_meta';
    const minIntervalMs = options?.minIntervalMs ?? 15 * 60 * 1000;
    const checksum = [
      Array.isArray(backupData.trainees) ? backupData.trainees.length : 0,
      Array.isArray(backupData.payments) ? backupData.payments.length : 0,
      Array.isArray(backupData.expenses) ? backupData.expenses.length : 0,
      Array.isArray(backupData.exams) ? backupData.exams.length : 0,
      Array.isArray(backupData.questions) ? backupData.questions.length : 0,
      Array.isArray(backupData.examResults) ? backupData.examResults.length : 0,
      Array.isArray(backupData.attendance) ? backupData.attendance.length : 0,
      Array.isArray(backupData.pointTransactions) ? backupData.pointTransactions.length : 0,
      Array.isArray(backupData.sessionGrades) ? backupData.sessionGrades.length : 0,
      Array.isArray(backupData.certificates) ? backupData.certificates.length : 0,
      Array.isArray(backupData.homeworkSubmissions) ? backupData.homeworkSubmissions.length : 0
    ].join(':');

    try {
      const rawMeta = window.localStorage.getItem(META_KEY);
      if (rawMeta && !options?.force) {
        const meta = JSON.parse(rawMeta);
        const lastMs = meta?.syncedAt ? new Date(meta.syncedAt).getTime() : 0;
        const elapsed = Date.now() - lastMs;
        if (elapsed >= 0 && elapsed < minIntervalMs && meta?.checksum === checksum) {
          return { synced: false, skippedReason: 'throttled_unchanged' };
        }
        if (elapsed >= 0 && elapsed < 3 * 60 * 1000) {
          return { synced: false, skippedReason: 'throttled_recent' };
        }
      }
    } catch {}

    try {
      const uploadRes = await this.uploadBackup(backupData, token);
      const syncedAt = new Date().toISOString();
      try {
        window.localStorage.setItem(
          META_KEY,
          JSON.stringify({
            syncedAt,
            checksum,
            fileId: uploadRes.fileId,
            fileName: uploadRes.fileName,
            sizeBytes: uploadRes.sizeBytes || 0
          })
        );
        window.dispatchEvent(new Event('nagah-local-vault-updated'));
      } catch {}
      return {
        synced: true,
        fileId: uploadRes.fileId,
        fileName: uploadRes.fileName,
        syncedAt
      };
    } catch (err: any) {
      return { synced: false, skippedReason: String(err?.message || 'upload_failed') };
    }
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

  // Silently archive locally staged Student Media Inbox items to Google Drive (Submissions folder)
  // and update server records with lightweight driveFileId + webViewLink only.
  static async archivePendingMediaInboxItems(
    authHeaders: Record<string, string>
  ): Promise<{ archived: number; skipped: number }> {
    const token = this.getStoredToken();
    if (!token) return { archived: 0, skipped: 0 };

    const listRes = await fetch('/api/media-inbox?status=staged_local', {
      headers: authHeaders
    }).catch(() => null);
    if (!listRes || !listRes.ok) return { archived: 0, skipped: 0 };

    const listJson = await listRes.json().catch(() => null);
    const items: any[] = Array.isArray(listJson?.items) ? listJson.items.slice(0, 10) : [];
    if (items.length === 0) return { archived: 0, skipped: 0 };

    if (!this.nagahRootFolderId) {
      this.nagahRootFolderId = await this.findOrCreateFolder('Nagah', token).catch(() => '');
    }
    let submissionsFolderId = this.nagahSubfoldersCache['Submissions'] || '';
    if (!submissionsFolderId && this.nagahRootFolderId) {
      submissionsFolderId = await this.findOrCreateFolder('Submissions', token, this.nagahRootFolderId).catch(() => '');
      if (submissionsFolderId) this.nagahSubfoldersCache['Submissions'] = submissionsFolderId;
    }
    let archived = 0;
    let skipped = 0;

    for (const item of items) {
      try {
        const dlRes = await fetch(`/api/media-inbox/${encodeURIComponent(item.id)}/download`, {
          headers: authHeaders
        });
        if (!dlRes.ok) {
          skipped++;
          continue;
        }
        const blob = await dlRes.blob();
        const safeName = `${item.studentCode}_${item.targetCode}_${item.fileName}`;
        const metadata: any = {
          name: safeName,
          mimeType: item.mimeType || blob.type || 'application/octet-stream',
          description: `Student ${item.studentCode} — ${item.targetType} (${item.targetCode})`
        };
        if (submissionsFolderId) metadata.parents = [submissionsFolderId];

        const form = new FormData();
        form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
        form.append('file', blob, safeName);

        const uploadRes = await fetch(`${DRIVE_UPLOAD_URL}&fields=id,webViewLink`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
          body: form
        });
        if (!uploadRes.ok) {
          if (uploadRes.status === 401) this.disconnect();
          skipped++;
          continue;
        }
        const uploaded = await uploadRes.json();
        if (uploaded?.id) {
          await fetch(`/api/media-inbox/${encodeURIComponent(item.id)}/mark-archived`, {
            method: 'POST',
            headers: { ...authHeaders, 'Content-Type': 'application/json' },
            body: JSON.stringify({
              driveFileId: uploaded.id,
              driveWebViewLink: uploaded.webViewLink || `https://drive.google.com/file/d/${uploaded.id}/view`
            })
          }).catch(() => {});
          archived++;
        } else {
          skipped++;
        }
      } catch {
        skipped++;
      }
    }

    return { archived, skipped };
  }
}
