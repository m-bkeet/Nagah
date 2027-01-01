import { cloudDb } from './cloudDatabase';
import { offlineSyncQueue } from './offlineSyncQueue';
import { resolvePlatformApiUrl, getPlatformApiFallbackUrl } from '../config/platformLinks';
import {
  User,
  Branch,
  Trainee,
  Trainer,
  Course,
  Program,
  Group,
  AttendanceRecord,
  Payment,
  Expense,
  TrainerSettlement,
  PointRule,
  PointTransaction,
  Exam,
  ExamQuestion,
  ExamResult,
  Question,
  QuestionBankItem,
  StudentExamSubmission,
  CodingTestCase,
  ProctorViolationEvent,
  InteractiveSession,
  Device,
  DeviceCommand,
  DeviceAuditEntry,
  Certificate,
  CertificateTemplate,
  AuditLog,
  CenterSettings,
  SystemSettings,
  SystemNotification,
  PromotionPreviewItem,
  LabScheduleSlot
} from '../types';

const isRetiredEphemeralHost = (val: string) => {
  const lower = String(val || '').toLowerCase();
  return (
    lower.includes('ais-dev-') ||
    lower.includes('ais-pre-') ||
    lower.includes('7wkppak7c63am6ebvulppu') ||
    lower.includes('nagah-ms.vercel.app') ||
    lower.includes('nagah-ms.cloud.app')
  );
};

const getApiBaseUrl = () => {
  if (typeof window !== 'undefined') {
    const proto = window.location.protocol;
    const host = (window.location.hostname || '').toLowerCase();
    const isPrivateLan =
      host === 'localhost' ||
      host === '127.0.0.1' ||
      /^192\.168\.\d{1,3}\.\d{1,3}$/.test(host) ||
      /^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(host) ||
      /^172\.(1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3}$/.test(host);
    // Any web/LAN origin serving the SPA directly uses same-origin /api unless an external backend is explicitly configured
    if (isPrivateLan || proto === 'http:' || proto === 'https:') {
      const rawEnv = typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_API_BASE_URL;
      const cleanEnv = typeof rawEnv === 'string' ? rawEnv.trim() : '';
      if (!cleanEnv || cleanEnv.startsWith('/') || isPrivateLan || host.includes('vercel.app') || host.includes('netlify.app') || isRetiredEphemeralHost(cleanEnv)) {
        return '/api';
      }
    }
  }
  const envUrl = typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_API_BASE_URL;
  if (envUrl && typeof envUrl === 'string' && envUrl.trim() && !envUrl.startsWith('/') && !isRetiredEphemeralHost(envUrl)) {
    let clean = String(envUrl).trim().replace(/\/$/, '');
    if (!clean.startsWith('http://') && !clean.startsWith('https://')) {
      clean = `https://${clean}`;
    }
    return clean.endsWith('/api') ? clean : `${clean}/api`;
  }
  return '/api';
};

const BASE_URL = getApiBaseUrl();

export async function request<T>(endpoint: string, options: RequestInit = {}, retryCount = 0): Promise<T> {
  let token: string | null = null;
  let branchId = 'all';

  if (typeof window !== 'undefined') {
    const pathLower = window.location.pathname.toLowerCase();
    const searchLower = window.location.search.toLowerCase();
    const hashLower = window.location.hash.toLowerCase();
    const isTrainerView =
      searchLower.includes('view=trainer_portal') ||
      searchLower.includes('view=trainer-portal') ||
      searchLower.includes('role=trainer') ||
      searchLower.includes('trainer=true') ||
      pathLower.includes('/trainer') ||
      hashLower.includes('trainer');
    const isStudentView =
      searchLower.includes('view=student_portal') ||
      searchLower.includes('view=student-portal') ||
      searchLower.includes('view=student') ||
      pathLower.includes('/student') ||
      hashLower.includes('student');
    const isParentView =
      searchLower.includes('view=parent_portal') ||
      searchLower.includes('view=parent-portal') ||
      searchLower.includes('view=parent') ||
      pathLower.includes('/parent') ||
      hashLower.includes('parent');

    const trainerToken = sessionStorage.getItem('nagah_trainer_portal_token') || localStorage.getItem('nagah_trainer_portal_token');
    const studentToken = sessionStorage.getItem('nagah_student_portal_token') || localStorage.getItem('nagah_student_portal_token');
    const parentToken = sessionStorage.getItem('nagah_parent_portal_token') || localStorage.getItem('nagah_parent_portal_token');
    const staffToken = sessionStorage.getItem('success_v7_token') || localStorage.getItem('success_v7_token') || localStorage.getItem('token');

    if (isTrainerView && trainerToken) {
      token = trainerToken;
    } else if (isStudentView && studentToken) {
      token = studentToken;
    } else if (isParentView && parentToken) {
      token = parentToken;
    } else {
      token = staffToken || trainerToken || studentToken || parentToken;
    }
    const userStr = sessionStorage.getItem('success_v7_user') || localStorage.getItem('success_v7_user');
    if (userStr) {
      try {
        const u = JSON.parse(userStr);
        if (u.branchId) branchId = u.branchId;
      } catch {}
    }
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
    'x-branch-id': branchId,
    ...((options.headers as Record<string, string>) || {})
  };

  // Automatically propagate operationId / idempotencyKey from JSON body into X-Idempotency-Key header
  // so retries across request() reuse the exact same idempotency token and never double-increment points/grades!
  if (!headers['X-Idempotency-Key'] && !headers['x-idempotency-key'] && typeof options.body === 'string' && options.body.startsWith('{')) {
    try {
      const parsed = JSON.parse(options.body);
      const opKey = parsed?.operationId || parsed?.idempotencyKey || parsed?.clientRequestId;
      if (opKey) {
        headers['X-Idempotency-Key'] = String(opKey);
      }
    } catch {}
  }

  const resolvedFromLinks = resolvePlatformApiUrl(endpoint);
  const targetUrl =
    resolvedFromLinks.startsWith('http://') || resolvedFromLinks.startsWith('https://')
      ? resolvedFromLinks
      : `${BASE_URL}${endpoint}`;

  const sameOriginUrl = `${BASE_URL}${endpoint}`;

  try {
    let response: Response;
    try {
      response = await fetch(targetUrl, {
        ...options,
        headers
      });
    } catch (fetchErr: any) {
      // If a custom/external API URL threw a network/CORS/Mixed-Content error, automatically fall back to same-origin /api
      if (targetUrl !== sameOriginUrl) {
        response = await fetch(sameOriginUrl, {
          ...options,
          headers
        });
      } else {
        throw fetchErr;
      }
    }

    const initialContentType = (response.headers.get('content-type') || '').toLowerCase();
    const isHtmlSpaFallback = initialContentType.includes('text/html');
    if (response.status === 405 || isHtmlSpaFallback) {
      const fallbackUrl = getPlatformApiFallbackUrl(endpoint);
      if (fallbackUrl && fallbackUrl !== targetUrl) {
        response = await fetch(fallbackUrl, { ...options, headers });
      }
    }

    // Handle 429 Rate Limit / Resource Exhausted with exponential backoff retry
    if (response.status === 429 && retryCount < 3) {
      const retryAfterHeader = response.headers.get('Retry-After');
      const waitMs = retryAfterHeader ? parseInt(retryAfterHeader, 10) * 1000 : (1000 * Math.pow(2, retryCount)) + Math.random() * 500;
      await new Promise((resolve) => setTimeout(resolve, waitMs));
      return request<T>(endpoint, options, retryCount + 1);
    }

    const contentType = response.headers.get('content-type');
    const isJson = contentType && contentType.includes('application/json');

    if (response.ok && contentType && contentType.toLowerCase().includes('text/html')) {
      throw new Error('الخادم الوسيط أعاد صفحة HTML بدلاً من API JSON — تأكد من توجيه مسارات /api/* في Cloudflare Worker إلى الخادم الأصلي.');
    }

    if (!response.ok) {
      if (
        response.status === 401 &&
        token &&
        typeof window !== 'undefined' &&
        !endpoint.includes('/auth/login') &&
        !endpoint.includes('/auth/verify-passcode') &&
        !endpoint.includes('/auth/verify-trainer-passcode')
      ) {
        window.dispatchEvent(new CustomEvent('nagah_auth_expired'));
      }

      if (response.status === 405) {
        throw new Error('خطأ 405 (Method Not Allowed): الخادم الوسيط أو Cloudflare Worker يرفض طلبات POST — يجب تمرير /api/* إلى السيرفر الأصلي.');
      }

      let errMsg = 'حدث خطأ في الاتصال بالخادم';
      let errData: any = null;
      if (isJson) {
        try {
          const errJson = await response.json();
          errData = errJson;
          if (errJson.error) errMsg = errJson.error;
        } catch {}
      } else {
        try {
          const text = await response.text();
          const lower = text.trim().toLowerCase();
          if (text && !lower.startsWith('<!doctype') && !lower.startsWith('<html')) {
            errMsg = text;
          }
        } catch {}
      }
      if (errMsg === 'حدث خطأ في الاتصال بالخادم') {
        errMsg = `خطأ ${response.status}: ${response.statusText}`;
      }

      const isVercelPaused =
        response.status === 402 ||
        response.status === 503 ||
        /deployment is temporarily paused|deployment_paused|temporarily paused/i.test(errMsg);
      if (isVercelPaused && typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('nagah-external-host-paused', { detail: { endpoint, status: response.status } }));
      }

      // If Rate Exceeded / 429 / Resource Exhausted / Cloud Paused, queue locally and return optimistic success
      const isRateLimit = isVercelPaused || response.status === 429 || /rate exceeded|resource exhausted|quota/i.test(errMsg);
      if (isRateLimit && options.method && options.method !== 'GET') {
        try {
          const parsedBody = options.body ? JSON.parse(String(options.body)) : {};
          offlineSyncQueue.enqueue(endpoint, options.method, parsedBody);
          console.warn('[API] Rate limit / external host pause detected. Enqueued in syncOutbox:', endpoint);
          return {
            success: true,
            queuedOffline: true,
            externalPaused: isVercelPaused,
            message: isVercelPaused
              ? 'الاستضافة الخارجية متوقفة مؤقتاً — تم الحفظ محلياً في syncOutbox وسيتم الرفع تلقائياً عند العودة.'
              : 'تم حفظ العملية محلياً وتتم جدولتها للمزامنة التدريجية.'
          } as any;
        } catch {}
      }

      const apiErr: any = new Error(errMsg);
      apiErr.status = response.status;
      if (errData) {
        apiErr.data = errData;
        if (errData.alreadySubmitted !== undefined) apiErr.alreadySubmitted = errData.alreadySubmitted;
        if (errData.singleAttemptLocked !== undefined) apiErr.singleAttemptLocked = errData.singleAttemptLocked;
      }
      throw apiErr;
    }

    if (isJson) {
      const data = await response.json();
      if (typeof window !== 'undefined') {
        const method = String(options.method || 'GET').toUpperCase();
        if (method === 'POST' || method === 'PUT' || method === 'PATCH' || method === 'DELETE') {
          const skip =
            endpoint.includes('/backup') ||
            endpoint.includes('/restore') ||
            endpoint.includes('/system/quota') ||
            endpoint.includes('/log-error') ||
            endpoint.includes('/auth/') ||
            endpoint.includes('/agent/') ||
            endpoint.includes('/lab/status') ||
            endpoint.includes('/classroom/') ||
            endpoint.includes('/rtc/') ||
            endpoint.includes('/ai/');
          if (!skip) {
            window.dispatchEvent(new CustomEvent('nagah-data-mutated', { detail: { endpoint, method } }));
          }
        }
      }
      return data;
    } else {
      const text = await response.text();
      const trimmed = text.trim();
      const lower = trimmed.toLowerCase();
      if (lower.startsWith('<!doctype') || lower.startsWith('<html') || lower.includes('<head>') || lower.includes('<body')) {
        throw new Error(`انتهت الجلسة أو تعذر الاتصال بالخادم (${endpoint}). يرجى إعادة تحميل الصفحة.`);
      }
      try {
        return JSON.parse(text) as T;
      } catch {
        if (trimmed.startsWith('<')) {
          throw new Error(`Invalid JSON response from ${endpoint}`);
        }
        return text as unknown as T;
      }
    }
  } catch (err: any) {
    if (retryCount < 2 && (err?.message?.includes('429') || err?.message?.includes('Rate exceeded') || err?.message?.includes('RESOURCE_EXHAUSTED') || err?.name === 'TypeError')) {
      await new Promise((resolve) => setTimeout(resolve, 1000 * (retryCount + 1)));
      return request<T>(endpoint, options, retryCount + 1);
    }
    const methodUpper = String(options.method || 'GET').toUpperCase();
    const isNetworkOffline =
      err?.name === 'TypeError' ||
      (typeof navigator !== 'undefined' && navigator.onLine === false) ||
      /failed to fetch|networkerror|load failed/i.test(String(err?.message || ''));
    const isOutboxEligible =
      isNetworkOffline &&
      (methodUpper === 'POST' || methodUpper === 'PUT' || methodUpper === 'PATCH') &&
      /^\/(payments|expenses|trainees|attendance|grades|sessions\/grades|exams|points|homeworks)/i.test(endpoint);
    if (isOutboxEligible) {
      try {
        const parsedBody = options.body ? JSON.parse(String(options.body)) : {};
        const queued = offlineSyncQueue.enqueue(endpoint, methodUpper, parsedBody);
        console.warn('[API] Offline network detected. Enqueued operation in Outbox:', endpoint, queued.id);
        return {
          success: true,
          queuedOffline: true,
          outboxId: queued.id,
          idempotencyKey: queued.idempotencyKey,
          message: 'تم الحفظ محلياً في قائمة المزامنة الآمنة (Outbox) وسيُرفع تلقائياً عند عودة الاتصال.'
        } as any;
      } catch {}
    }
    throw err;
  }
}

function getExportAuthHeaders(): Record<string, string> {
  const token =
    (typeof sessionStorage !== 'undefined' ? sessionStorage.getItem('success_v7_token') : null) ||
    (typeof localStorage !== 'undefined' ? localStorage.getItem('success_v7_token') || localStorage.getItem('token') : null) ||
    '';
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export const api = {
  // Migration & Forensic Backup Center
  exportMigrationPackage: async () => {
    const res = await fetch('/api/migration/export-package', {
      headers: getExportAuthHeaders()
    });
    if (!res.ok) throw new Error('Failed to export migration package');
    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'nagah_migration_package.zip';
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    a.remove();
  },
  exportFullDatabaseExcel: async () => {
    const res = await fetch('/api/migration/export-excel', {
      headers: getExportAuthHeaders()
    });
    if (!res.ok) throw new Error('Failed to export database excel');
    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'nagah_database.xlsx';
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    a.remove();
  },
  exportDeltaSyncPackage: async () => {
    const res = await fetch('/api/migration/export-delta', {
      headers: getExportAuthHeaders()
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      if (data.error === 'NO_CHANGES_DETECTED') throw new Error('NO_CHANGES_DETECTED');
      throw new Error(data.error || 'Failed to export delta sync package');
    }
    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const disposition = res.headers.get('Content-Disposition');
    let filename = 'delta_sync.zip';
    if (disposition && disposition.indexOf('filename=') !== -1) {
      const matches = /filename="([^"]*)"/.exec(disposition);
      if (matches != null && matches[1]) filename = matches[1];
    }
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    a.remove();
  },
  getMigrationManifest: () => request<{ success: boolean; manifest: any }>('/migration/manifest'),
  getMigrationHistory: () => request<{ success: boolean; history: any[] }>('/migration/history'),
  exportLegacyExcel: async () => {
    const res = await fetch('/api/migration/legacy-export-excel', {
      headers: getExportAuthHeaders()
    });
    if (!res.ok) throw new Error('Failed to export legacy excel');
    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'legacy_export.xlsx';
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    a.remove();
  },
  exportLegacyJson: async () => {
    const res = await fetch('/api/migration/legacy-export-json', {
      headers: getExportAuthHeaders()
    });
    if (!res.ok) throw new Error('Failed to export legacy json');
    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'legacy_export.json';
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    a.remove();
  },
  generateFullBackupArchive: () => request<{ success: boolean; filename: string; checksum: string; sizeBytes: number; backupData: any }>('/migration/full-backup', { method: 'POST' }),
  verifyIntegrity: (data?: any) => request<{ success: boolean; result: any }>('/migration/verify', { method: 'POST', body: JSON.stringify(data || {}) }),
  previewImportPackage: (data: any) => request<{ success: boolean; preview: any }>('/migration/preview-import', { method: 'POST', body: JSON.stringify(data) }),
  executeImportPackage: (payload: { data: any; mode?: 'MERGE' | 'SKIP_DUPLICATES' | 'REPLACE'; confirmReplace?: boolean; confirmToken?: string }) =>
    request<{ success: boolean; importedCount: number; backupFile?: string; message: string }>('/migration/execute-import', { method: 'POST', body: JSON.stringify(payload) }),

  // System Info & Backup / Restore
  getSystemInfo: () => request<any>('/system/info'),
  exportBackup: () => {
    window.location.href = '/api/system/export-backup';
  },
  importBackup: (backupData: any) =>
    request<{ success: boolean; message: string; stats?: any }>('/system/import-backup', {
      method: 'POST',
      body: JSON.stringify(backupData)
    }),
  getBackupsList: () => request<{ success: boolean; backups: any[] }>('/system/backups-list'),

  // Gemini TTS
  generateTTS: (text: string) => 
    request<{ success: boolean; audio: string }>('/gemini/tts', {
      method: 'POST',
      body: JSON.stringify({ text })
    }),

  // Auth
  login: (credentials: { username: string; password: string }) =>
    request<{ success: boolean; user: User; token: string }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials)
    }),
  getUsers: () => request<User[]>('/auth/users'),
  createUser: (userData: any) =>
    request<{ success: boolean; user: User }>('/auth/users', {
      method: 'POST',
      body: JSON.stringify(userData)
    }),
  updateUser: (id: string, userData: any) =>
    request<{ success: boolean; user: User }>(`/auth/users/${id}`, {
      method: 'PUT',
      body: JSON.stringify(userData)
    }),
  deleteUser: (id: string) =>
    request<{ success: boolean }>(`/auth/users/${id}`, {
      method: 'DELETE'
    }),

  // Branches
  getBranches: async () => {
    const res = await request<any>('/branches');
    if (Array.isArray(res)) return res as Branch[];
    if (res && Array.isArray(res.data)) return res.data as Branch[];
    if (res && Array.isArray(res.branches)) return res.branches as Branch[];
    return [] as Branch[];
  },
  createBranch: (branchData: Partial<Branch>) =>
    request<{ success: boolean; branch: Branch }>('/branches', {
      method: 'POST',
      body: JSON.stringify(branchData)
    }),
  updateBranch: (id: string, branchData: Partial<Branch>) =>
    request<{ success: boolean; branch: Branch }>(`/branches/${id}`, {
      method: 'PUT',
      body: JSON.stringify(branchData)
    }),
  deleteBranch: (id: string) =>
    request<{ success: boolean; message: string }>(`/branches/${id}`, {
      method: 'DELETE'
    }),
  duplicateBranch: (id: string) =>
    request<{ success: boolean; branch: Branch }>(`/branches/${id}/duplicate`, {
      method: 'POST'
    }),

  // Trainees
  getNextTraineeCode: (params?: { prefix?: string; courseId?: string; grade?: string; groupId?: string; excludeId?: string } | string) => {
    let query = '';
    if (typeof params === 'string') {
      query = `?prefix=${encodeURIComponent(params)}`;
    } else if (params) {
      const q = new URLSearchParams();
      if (params.prefix) q.set('prefix', params.prefix);
      if (params.courseId) q.set('courseId', params.courseId);
      if (params.grade) q.set('grade', params.grade);
      if (params.groupId) q.set('groupId', params.groupId);
      if (params.excludeId) q.set('excludeId', params.excludeId);
      query = `?${q.toString()}`;
    }
    return request<{ code: string; prefix?: string; nextNumber?: number; isRecycled?: boolean; freedSlotInfo?: any }>(`/trainees/next-code${query}`);
  },
  previewCodeFix: () =>
    request<{
      success: boolean;
      totalTrainees: number;
      validCount: number;
      changesCount: number;
      itemsToFix: Array<{
        id: string;
        fullName: string;
        grade: string;
        groupName: string;
        currentCode: string;
        proposedCode: string;
        expectedPrefix: string;
        reason: string;
      }>;
    }>('/trainees/preview-code-fix', {
      method: 'POST'
    }),
  executeCodeFix: (updates: Array<{ id: string; proposedCode: string; expectedPrefix?: string; grade?: string }>) =>
    request<{ success: boolean; updatedCount: number }>('/trainees/execute-code-fix', {
      method: 'POST',
      body: JSON.stringify({ updates })
    }),
  getPromotionPreview: (params?: { branchId?: string; academicYear?: string }) => {
    const query = new URLSearchParams(params || {}).toString();
    return request<{
      academicYear?: string;
      currentYear?: string;
      nextYear?: string;
      rules?: any[];
      courses?: Course[];
      availableCourses?: Course[];
      availableGroups?: any[];
      totalEligible: number;
      items?: PromotionPreviewItem[];
      students?: any[];
    }>(`/trainees/promotion-preview${query ? `?${query}` : ''}`);
  },
  executeBatchPromotion: (data: {
    academicYear: string;
    selectedTraineeIds: string[];
    mappings: any[];
    autoUpgradeGroups: boolean;
  }) =>
    request<{
      success: boolean;
      promotedCount: number;
      graduatedCount: number;
      upgradedGroupsCount: number;
      academicYear?: string;
    }>('/trainees/promote-batch', {
      method: 'POST',
      body: JSON.stringify(data)
    }),
  getTrainees: async (params?: Record<string, string>) => {
    const query = new URLSearchParams(params || {}).toString();
    const res = await request<any>(`/trainees${query ? '?' + query : ''}`);
    if (Array.isArray(res)) return res as Trainee[];
    if (res && Array.isArray(res.data)) return res.data as Trainee[];
    if (res && Array.isArray(res.trainees)) return res.trainees as Trainee[];
    return [] as Trainee[];
  },
  getTraineeDetails: (id: string) =>
    request<{
      trainee: Trainee;
      payments: Payment[];
      attendance: AttendanceRecord[];
      points: PointTransaction[];
      exams: ExamResult[];
    }>(`/trainees/${id}`),
  createTrainee: (traineeData: any) =>
    request<{ success: boolean; trainee: Trainee }>('/trainees', {
      method: 'POST',
      body: JSON.stringify(traineeData)
    }),
  updateTrainee: (id: string, traineeData: any) =>
    request<{ success: boolean; trainee: Trainee }>(`/trainees/${id}`, {
      method: 'PUT',
      body: JSON.stringify(traineeData)
    }),
  deleteTrainee: (id: string) => request<{ success: boolean; message?: string; recycledCode?: string; trainee?: any }>(`/trainees/${id}`, { method: 'DELETE' }),
  bulkAssignGroup: (ids: string[], groupId: string) =>
    request<{ success: boolean; count: number }>("/trainees/bulk-assign-group", {
      method: "POST",
      body: JSON.stringify({ traineeIds: ids, groupId })
    }),
  bulkDeleteTrainees: (ids: string[]) =>
    request<{ success: boolean; count: number }>('/trainees/bulk-delete', {
      method: 'POST',
      body: JSON.stringify({ ids })
    }),
  bulkUpgradeTrainees: (ids: string[], status?: string) =>
    request<{ success: boolean; count: number }>('/trainees/bulk-upgrade', {
      method: 'POST',
      body: JSON.stringify({ ids, status: status || 'active' })
    }),
  bulkImportTrainees: (data: { rows: any[]; defaultBranchId?: string; defaultCourseId?: string }) =>
    request<{
      success: boolean;
      importedCount: number;
      errorsCount: number;
      errors: any[];
      importedTrainees: Trainee[];
    }>('/trainees/bulk-import', {
      method: 'POST',
      body: JSON.stringify(data)
    }),
  importPreviewTrainees: (data: { rows: any[]; defaultBranchId?: string }) =>
    request<{
      success: boolean;
      students: any[];
      groups: any[];
    }>('/trainees/import-preview', {
      method: 'POST',
      body: JSON.stringify(data)
    }),
  importCommitTrainees: (data: { students: any[] }) =>
    request<{
      success: boolean;
      importedCount: number;
      errorsCount: number;
      errors: any[];
    }>('/trainees/import-commit', {
      method: 'POST',
      body: JSON.stringify(data)
    }),
  batchSyncTraineeRecords: () =>
    request<{
      success: boolean;
      totalTrainees: number;
      updatedCount: number;
      parentNamesAutoFilledCount: number;
      birthDatesExtractedCount: number;
      siblingsLinkedCount: number;
      exemptionsProcessedCount: number;
    }>('/trainees/batch-sync-records', {
      method: 'POST'
    }),

  // Trainers
  getTrainers: async () => {
    const res = await request<any>('/trainers');
    if (Array.isArray(res)) return res as Trainer[];
    if (res && Array.isArray(res.data)) return res.data as Trainer[];
    if (res && Array.isArray(res.trainers)) return res.trainers as Trainer[];
    return [] as Trainer[];
  },
  createTrainer: (trainerData: Partial<Trainer>) =>
    request<{ success: boolean; trainer: Trainer }>('/trainers', {
      method: 'POST',
      body: JSON.stringify(trainerData)
    }),
  updateTrainer: (id: string, trainerData: Partial<Trainer>) =>
    request<{ success: boolean; trainer: Trainer }>(`/trainers/${id}`, {
      method: 'PUT',
      body: JSON.stringify(trainerData)
    }),
  fixTrainerCodes: () =>
    request<{ success: boolean; count: number; trainers: Trainer[] }>('/trainers/fix-codes', {
      method: 'POST'
    }),

  // Courses, Programs, Groups
  getCourses: async () => {
    const res = await request<any>('/courses');
    if (Array.isArray(res)) return res as Course[];
    if (res && Array.isArray(res.data)) return res.data as Course[];
    if (res && Array.isArray(res.courses)) return res.courses as Course[];
    return [] as Course[];
  },
  createCourse: (courseData: Partial<Course>) =>
    request<{ success: boolean; course: Course }>('/courses', {
      method: 'POST',
      body: JSON.stringify(courseData)
    }),
  updateCourse: (id: string, courseData: Partial<Course>) =>
    request<{ success: boolean; course: Course }>(`/courses/${id}`, {
      method: 'PUT',
      body: JSON.stringify(courseData)
    }),
  deleteCourse: (id: string) =>
    request<{ success: boolean; message: string }>(`/courses/${id}`, {
      method: 'DELETE'
    }),
  duplicateCourse: (id: string) =>
    request<{ success: boolean; course: Course }>(`/courses/${id}/duplicate`, {
      method: 'POST'
    }),
  addCourseMaterial: (courseId: string, materialData: any) =>
    request<{ success: boolean; material: any; course: Course }>(`/courses/${courseId}/materials`, {
      method: 'POST',
      body: JSON.stringify(materialData)
    }),
  deleteCourseMaterial: (courseId: string, materialId: string) =>
    request<{ success: boolean; course: Course }>(`/courses/${courseId}/materials/${materialId}`, {
      method: 'DELETE'
    }),
  addCourseAssessment: (courseId: string, assessmentData: any) =>
    request<{ success: boolean; assessment: any; course: Course }>(`/courses/${courseId}/assessments`, {
      method: 'POST',
      body: JSON.stringify(assessmentData)
    }),
  deleteCourseAssessment: (courseId: string, assessmentId: string) =>
    request<{ success: boolean; course: Course }>(`/courses/${courseId}/assessments/${assessmentId}`, {
      method: 'DELETE'
    }),

  getPrograms: async () => {
    const res = await request<any>('/programs');
    if (Array.isArray(res)) return res as Program[];
    if (res && Array.isArray(res.data)) return res.data as Program[];
    if (res && Array.isArray(res.programs)) return res.programs as Program[];
    return [] as Program[];
  },
  createProgram: (progData: Partial<Program> & Record<string, any>) =>
    request<{ success: boolean; program: Program }>('/programs', {
      method: 'POST',
      body: JSON.stringify(progData)
    }),
  updateProgram: (id: string, progData: Partial<Program>) =>
    request<{ success: boolean; program: Program }>(`/programs/${id}`, {
      method: 'PUT',
      body: JSON.stringify(progData)
    }),
  deleteProgram: (id: string) =>
    request<{ success: boolean; message: string }>(`/programs/${id}`, {
      method: 'DELETE'
    }),
  addCoursesToProgram: (id: string, data: any) =>
    request<{ success: boolean; program: Program; addedCoursesCount: number }>(`/programs/${id}/add-courses`, {
      method: 'POST',
      body: JSON.stringify(data)
    }),

  getGroups: async () => {
    const res = await request<any>('/groups');
    if (Array.isArray(res)) return res as Group[];
    if (res && Array.isArray(res.data)) return res.data as Group[];
    if (res && Array.isArray(res.groups)) return res.groups as Group[];
    return [] as Group[];
  },
  createGroup: (groupData: Partial<Group>) =>
    request<{ success: boolean; group: Group }>('/groups', {
      method: 'POST',
      body: JSON.stringify(groupData)
    }),
  batchCreateGroups: (data: { courseId: string; branchId: string; count: number; track?: string; prefixName?: string }) =>
    request<{ success: boolean; groups: Group[] }>('/groups/batch', {
      method: 'POST',
      body: JSON.stringify(data)
    }),
  updateGroup: (id: string, groupData: Partial<Group>) =>
    request<{ success: boolean; group: Group }>(`/groups/${id}`, {
      method: 'PUT',
      body: JSON.stringify(groupData)
    }),
  deleteGroup: (id: string) =>
    request<{ success: boolean; message: string }>(`/groups/${id}`, {
      method: 'DELETE'
    }),
  duplicateGroup: (id: string, overrides?: Partial<Group>) =>
    request<{ success: boolean; group: Group }>(`/groups/${id}/duplicate`, {
      method: 'POST',
      body: overrides ? JSON.stringify(overrides) : undefined
    }),
  addGroupMaterial: (groupId: string, materialData: any) =>
    request<{ success: boolean; material: any; group: Group }>(`/groups/${groupId}/materials`, {
      method: 'POST',
      body: JSON.stringify(materialData)
    }),
  deleteGroupMaterial: (groupId: string, materialId: string) =>
    request<{ success: boolean; group: Group }>(`/groups/${groupId}/materials/${materialId}`, {
      method: 'DELETE'
    }),
  getMaterials: async (params?: Record<string, string>) => {
    const query = new URLSearchParams(params || {}).toString();
    return request<{ success: boolean; materials: any[] }>(`/materials${query ? `?${query}` : ''}`);
  },
  addMaterial: (materialData: any) =>
    request<{ success: boolean; material: any }>('/materials', {
      method: 'POST',
      body: JSON.stringify(materialData)
    }),

  // Attendance
  getAttendance: async (params?: Record<string, string>) => {
    const query = new URLSearchParams(params || {}).toString();
    const res = await request<any>(`/attendance${query ? `?${query}` : ''}`);
    if (Array.isArray(res)) return res as AttendanceRecord[];
    if (res && Array.isArray(res.data)) return res.data as AttendanceRecord[];
    if (res && Array.isArray(res.attendance)) return res.attendance as AttendanceRecord[];
    return [] as AttendanceRecord[];
  },
  saveAttendanceBatch: (
    data: {
      records: { traineeId: string; status: string; notes?: string }[];
      date: string;
      groupId?: string;
      branchId?: string;
      courseId?: string;
      trainerId?: string;
      conductedByTrainerId?: string;
      conductedByTrainerName?: string;
    },
    options?: { keepalive?: boolean }
  ) =>
    request<{ success: boolean; count: number; updatedTrainees?: any[] }>('/attendance/batch', {
      method: 'POST',
      body: JSON.stringify(data),
      ...(options?.keepalive ? { keepalive: true } : {})
    }),
  markAttendance: (data: {
    traineeId: string;
    status: string;
    date?: string;
    notes?: string;
    groupId?: string;
    branchId?: string;
    courseId?: string;
    trainerId?: string;
    checkInTime?: string;
    method?: string;
  }) => {
    const today = data.date || new Date().toISOString().split('T')[0];
    return api.saveAttendanceBatch({
      records: [{ traineeId: data.traineeId, status: data.status, notes: data.notes }],
      date: today,
      groupId: data.groupId || '',
      branchId: data.branchId,
      courseId: data.courseId,
      trainerId: data.trainerId
    });
  },
  recordAttendance: (data: {
    traineeId: string;
    status: string;
    date?: string;
    notes?: string;
    groupId?: string;
    branchId?: string;
    courseId?: string;
    trainerId?: string;
  }) =>
    request<{
      success: boolean;
      record: AttendanceRecord;
      pointsAwarded: number;
      newTotalPoints: number;
    }>('/attendance', {
      method: 'POST',
      body: JSON.stringify(data)
    }),
  deleteAttendance: (id: string) =>
    request<{ success: boolean }>(`/attendance/${id}`, {
      method: 'DELETE'
    }),

  // Finance
  getPayments: (params?: Record<string, string>) => {
    const query = new URLSearchParams(params || {}).toString();
    return request<Payment[]>(`/finance/payments${query ? `?${query}` : ''}`);
  },
  createPayment: (paymentData: any) =>
    request<{ success: boolean; payment: Payment; trainee: Trainee }>('/finance/payments', {
      method: 'POST',
      body: JSON.stringify(paymentData)
    }),
  quickPay: (data: { traineeId: string; targetMonth?: string; paidMonths?: string[]; nextDueDate?: string; trainerId?: string; amount?: number; paymentMethod?: string; notes?: string }) =>
    request<{ success: boolean; payment: Payment; trainee: Trainee; cloudSynced?: boolean; savedLocally?: boolean }>('/finance/payments/quick-pay', {
      method: 'POST',
      body: JSON.stringify(data)
    }),
  quickBatchPay: (data: {
    traineeIds: string[];
    items?: Array<{ traineeId: string; amount?: number; paidMonths?: string[]; targetMonth?: string }>;
    targetMonth?: string;
    paymentMethod?: string;
    allowDuplicate?: boolean;
  }) =>
    request<{
      success: boolean;
      count: number;
      skippedAlreadyPaid?: number;
      payments: Payment[];
      trainees: Trainee[];
      cloudSynced?: boolean;
      savedLocally?: boolean;
    }>('/finance/payments/quick-batch-pay', {
      method: 'POST',
      body: JSON.stringify(data)
    }),
  deletePayment: (paymentId: string) =>
    request<{ success: boolean; message: string; deletedPaymentId: string; trainee?: Trainee }>(`/finance/payments/${paymentId}`, {
      method: 'DELETE'
    }),
  migrateOctoberPayments: () =>
    request<{ success: boolean; migratedPaymentsCount: number; migratedTraineesCount: number; message: string }>('/finance/payments/migrate-october-to-september', {
      method: 'POST'
    }),

  getExpenses: (params?: Record<string, string>) => {
    const query = new URLSearchParams(params || {}).toString();
    return request<Expense[]>(`/finance/expenses${query ? `?${query}` : ''}`);
  },
  createExpense: (expenseData: any) =>
    request<{ success: boolean; expense: Expense }>('/finance/expenses', {
      method: 'POST',
      body: JSON.stringify(expenseData)
    }),
  updateExpense: (id: string, expenseData: any) =>
    request<{ success: boolean; expense: Expense }>(`/finance/expenses/${id}`, {
      method: 'PUT',
      body: JSON.stringify(expenseData)
    }),
  deleteExpense: (id: string) =>
    request<{ success: boolean; message: string }>(`/finance/expenses/${id}`, {
      method: 'DELETE'
    }),

  getTrainerSettlements: (params?: Record<string, string>) => {
    const query = new URLSearchParams(params || {}).toString();
    return request<TrainerSettlement[]>(`/finance/trainer-settlements${query ? `?${query}` : ''}`);
  },
  createTrainerSettlement: (settlementData: any) =>
    request<{ success: boolean; settlement: TrainerSettlement; trainer: Trainer }>('/finance/trainer-settlements', {
      method: 'POST',
      body: JSON.stringify(settlementData)
    }),

  getFinanceSummary: (params?: Record<string, any>) => {
    const clean: Record<string, string> = {};
    if (params) {
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== '' && v !== 'undefined' && v !== 'null') {
          clean[k] = String(v);
        }
      });
    }
    const query = new URLSearchParams(clean).toString();
    return request<{
      totalRevenue: number;
      totalExpenses: number;
      totalTrainerPayouts: number;
      totalOwnerWithdrawals?: number;
      netTreasury: number;
      totalTraineeRemaining: number;
      totalExpectedRevenue: number;
      totalTrainerDues: number;
      totalCenterShare: number;
      paymentsCount: number;
      expensesCount: number;
      ownerWithdrawalsCount?: number;
    }>(`/finance/summary${query ? `?${query}` : ''}`);
  },
  getOwnerWithdrawals: (params?: Record<string, any>) => {
    const clean: Record<string, string> = {};
    if (params) {
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== '' && v !== 'undefined' && v !== 'null') {
          clean[k] = String(v);
        }
      });
    }
    const query = new URLSearchParams(clean).toString();
    return request<any[]>(`/finance/owner-withdrawals${query ? `?${query}` : ''}`);
  },
  createOwnerWithdrawal: (data: {
    amount: number;
    date?: string;
    notes?: string;
    branchId?: string;
    paymentMethod?: string;
    withdrawnByUserId?: string;
    withdrawnByUserName?: string;
  }) =>
    request<{ success: boolean; withdrawal: any; message: string }>('/finance/owner-withdrawal', {
      method: 'POST',
      body: JSON.stringify(data)
    }),
  deleteOwnerWithdrawal: (id: string) =>
    request<{ success: boolean; message: string }>(`/finance/owner-withdrawal/${id}`, {
      method: 'DELETE'
    }),
  resetFinancialsAndArchive: (data: { archiveTitle: string; pin: string; userId?: string; userName?: string }) =>
    request<{ success: boolean; message: string; archiveId: string }>('/finance/reset-and-archive', {
      method: 'POST',
      body: JSON.stringify(data)
    }),
  getSecretArchives: (pin: string, userRole?: string) =>
    request<{ success: boolean; archives: any[] }>('/finance/secret-archives', {
      method: 'POST',
      body: JSON.stringify({ pin, role: userRole, userRole })
    }),
  resetSecretTreasury: (data: { pin?: string; userId?: string; userName?: string; userRole?: string; role?: string }) =>
    request<{ success: boolean; message: string; previousBalance: number; newBalance: number }>('/finance/reset-secret-treasury', {
      method: 'POST',
      body: JSON.stringify(data)
    }),

  // System & Cloud Quota Health Telemetry (Cloud & Firestore)
  getSystemQuotaStatus: (forceRefresh = false) => request<any>(`/system/quota-status${forceRefresh ? '?forceRefresh=true' : ''}`),
  refreshQuotaStatus: () => request<any>('/system/quota-refresh', { method: 'POST' }),
  saveVercelApiConfig: (config: { token: string; projectId?: string; teamId?: string }) =>
    request<any>('/system/quota-config', {
      method: 'POST',
      body: JSON.stringify(config)
    }),

  // Points
  getPointRules: () => request<PointRule[]>('/points/rules'),
  createPointRule: (ruleData: Partial<PointRule>) =>
    request<{ success: boolean; rule: PointRule }>('/points/rules', {
      method: 'POST',
      body: JSON.stringify(ruleData)
    }),
  getPointTransactions: () => request<PointTransaction[]>('/points/transactions'),
  addPoints: (data: {
    traineeIds?: string[];
    traineeId?: string;
    points: number;
    reason: string;
    ruleId?: string;
    branchId?: string;
    addedByUserId?: string;
    addedByUserName?: string;
    operationId?: string;
    idempotencyKey?: string;
  }) => {
    const opId = data.operationId || data.idempotencyKey || `pts-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const payload = {
      ...data,
      operationId: opId,
      idempotencyKey: opId,
      traineeIds: data.traineeIds || (data.traineeId ? [data.traineeId] : [])
    };
    return request<{
      success: boolean;
      modifiedCount?: number;
      updatedTrainees?: Array<{ id: string; code?: string; totalPoints: number; points: number; starsCount: number }>;
    }>('/points/add', {
      method: 'POST',
      headers: { 'X-Idempotency-Key': opId },
      body: JSON.stringify(payload)
    });
  },
  updateTraineePoints: (traineeId: string, points: number, reason: string = 'تحديث نقاط المتدرب', operationId?: string) => {
    const opId = operationId || `pts-upd-${traineeId}-${points}-${Date.now()}`;
    return request<{ success: boolean }>('/points/add', {
      method: 'POST',
      headers: { 'X-Idempotency-Key': opId },
      body: JSON.stringify({ traineeId, traineeIds: [traineeId], points, reason, operationId: opId, idempotencyKey: opId })
    });
  },
  awardPoints: (traineeId: string, points: number, reason: string = 'مكافأة الجلسة التفاعلية', operationId?: string) => {
    const opId = operationId || `pts-awd-${traineeId}-${points}-${Date.now()}`;
    return request<{ success: boolean }>('/points/add', {
      method: 'POST',
      headers: { 'X-Idempotency-Key': opId },
      body: JSON.stringify({ traineeId, traineeIds: [traineeId], points, reason, operationId: opId, idempotencyKey: opId })
    });
  },
  getLeaderboard: (params?: Record<string, string>) => {
    const query = new URLSearchParams(params || {}).toString();
    return request<Trainee[]>(`/points/leaderboard${query ? `?${query}` : ''}`);
  },

  // Exams
  getExams: (params?: Record<string, string>) => {
    const query = new URLSearchParams(params || {}).toString();
    return request<Exam[]>(`/exams${query ? `?${query}` : ''}`);
  },
  createExam: (examData: Partial<Exam>) =>
    request<{ success: boolean; exam: Exam }>('/exams', {
      method: 'POST',
      body: JSON.stringify(examData)
    }),
  createFullExam: (data: {
    exam: Partial<Exam> & {
      language?: 'ar' | 'en';
      wordBank?: string[];
      grade?: string;
      gradeLabel?: string;
      gradeKey?: string;
      paperStyle?: string;
      strict15?: boolean;
    };
    questions: any[];
  }) =>
    request<{ success: boolean; exam: Exam; questionsCount: number }>('/exams/create-full', {
      method: 'POST',
      body: JSON.stringify(data)
    }),
  extractExamQuestionsWithAI: (data: {
    imageBase64?: string;
    mimeType?: string;
    textPrompt?: string;
    courseName?: string;
    targetLanguage?: 'auto' | 'ar' | 'en';
    extractedText?: string;
    pageImages?: string[];
    startPage?: number;
    endPage?: number;
    bookTitle?: string;
  }) =>
    request<{
      success: boolean;
      data: {
        title: string;
        subject?: string;
        language?: 'ar' | 'en';
        suggestedDurationMinutes: number;
        totalMarks: number;
        passingMarks: number;
        wordBank?: string[];
        questions: any[];
        summary: string;
      };
    }>('/ai/extract-exam-questions', {
      method: 'POST',
      body: JSON.stringify(data)
    }),
  getPublicExam: (examId: string) => request<{ success: boolean; exam: any; questions: any[] }>(`/public/exams/${encodeURIComponent(examId)}`),
  lookupPublicTrainee: (code: string, examId?: string) =>
    request<{
      found: boolean;
      trainee?: any;
      alreadySubmitted?: boolean;
      existingResult?: any;
      singleAttemptLocked?: boolean;
      retakeAllowed?: boolean;
    }>(
      `/public/trainees/lookup?code=${encodeURIComponent(code)}${
        examId ? `&examId=${encodeURIComponent(examId)}` : ''
      }`
    ),
  checkPublicExamQuestion: (
    examId: string,
    data: { questionId: string; studentAnswer: string; isPreview?: boolean; questionFallback?: any }
  ) =>
    request<{
      success: boolean;
      questionId: string;
      isCorrect: boolean;
      correctAnswer: string;
      explanation: string;
      feedback?: string;
      marksEarned: number;
      marksTotal: number;
    }>(`/public/exams/${encodeURIComponent(examId)}/check-question`, {
      method: 'POST',
      body: JSON.stringify(data)
    }),
  previewPublicExam: (
    examId: string,
    data: {
      answers: Record<string, string>;
      timeSpentSeconds?: number;
      passingMarks?: number;
      questionsFallback?: any[];
    }
  ) =>
    request<{
      success: boolean;
      behavioralReport?: any;
      score: number;
      totalMarks: number;
      percentage: number;
      rating: string;
      passed: boolean;
      answerReview: any[];
      traineeName: string;
      traineeCode: string;
    }>(`/public/exams/${encodeURIComponent(examId)}/preview-grade`, {
      method: 'POST',
      body: JSON.stringify(data)
    }),
  submitPublicExam: (
    examId: string,
    data: {
      traineeCode?: string;
      traineeName?: string;
      answers: Record<string, string>;
      timeSpentSeconds?: number;
      cheatWarningsCount?: number;
      questionTimings?: Record<string, number>;
      questionsFallback?: any[];
      examMetaFallback?: any;
    }
  ) =>
    request<{
      success: boolean;
      result: any;
      behavioralReport?: any;
      score: number;
      totalMarks: number;
      percentage: number;
      rating: string;
      passed: boolean;
      answerReview: any[];
      traineeName: string;
      traineeCode: string;
    }>(`/public/exams/${encodeURIComponent(examId)}/submit`, {
      method: 'POST',
      body: JSON.stringify(data)
    }),
  getPublicExamStudentReview: (examId: string, studentCode: string) =>
    request<{
      success: boolean;
      readOnlyReview?: boolean;
      alreadySubmitted?: boolean;
      allowRetake?: boolean;
      result?: any;
      score: number;
      totalMarks: number;
      percentage: number;
      rating: string;
      passed: boolean;
      behavioralReport?: any;
      answerReview: any[];
      traineeName: string;
      traineeCode: string;
      submittedAt?: string;
    }>(`/public/exams/${encodeURIComponent(examId)}/student-review?code=${encodeURIComponent(studentCode)}`),
  getExamQuestions: (examId: string) => request<ExamQuestion[]>(`/exams/${examId}/questions`),
  addExamQuestion: (examId: string, qData: Partial<ExamQuestion>) =>
    request<{ success: boolean; question: ExamQuestion }>(`/exams/${examId}/questions`, {
      method: 'POST',
      body: JSON.stringify(qData)
    }),
  getExamResults: (examId: string) => request<ExamResult[]>(`/exams/${examId}/results`),
  saveExamResultsBatch: (examId: string, data: { results: any[]; totalMarks: number; operationId?: string }) => {
    const opId = data.operationId || `grd-batch-${examId}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    return request<{ success: boolean; count: number }>(`/exams/${examId}/results/batch`, {
      method: 'POST',
      headers: { 'X-Idempotency-Key': opId },
      body: JSON.stringify({ ...data, operationId: opId })
    });
  },
  submitExamResult: (resultData: Partial<ExamResult> & { operationId?: string }) => {
    const opId = resultData.operationId || `grd-single-${resultData.examId || 'ex'}-${resultData.traineeId || 'st'}-${Date.now()}`;
    return request<{ success: boolean; result: ExamResult }>('/exams/results', {
      method: 'POST',
      headers: { 'X-Idempotency-Key': opId },
      body: JSON.stringify({ ...resultData, operationId: opId })
    });
  },
  updateExam: (id: string, examData: Partial<Exam>) =>
    request<{ success: boolean; exam: Exam }>(`/exams/${id}`, {
      method: 'PUT',
      body: JSON.stringify(examData)
    }),
  deleteExam: (id: string) =>
    request<{ success: boolean; message: string }>(`/exams/${id}`, {
      method: 'DELETE'
    }),
  deleteExamQuestion: (examId: string, questionId: string) =>
    request<{ success: boolean }>(`/exams/${examId}/questions/${questionId}`, {
      method: 'DELETE'
    }),
  updateExamQuestion: (examId: string, questionId: string, qData: Partial<ExamQuestion>) =>
    request<{ success: boolean; question: ExamQuestion }>(`/exams/${examId}/questions/${questionId}`, {
      method: 'PUT',
      body: JSON.stringify(qData)
    }),
  deleteExamResult: (examId: string, resultId: string) =>
    request<{ success: boolean; message: string }>(`/exams/${examId}/results/${resultId}`, {
      method: 'DELETE'
    }),
  updateExamResult: (examId: string, resultId: string, data: Partial<ExamResult> & Record<string, any>) =>
    request<{ success: boolean; result: ExamResult; message?: string }>(`/exams/${examId}/results/${resultId}`, {
      method: 'PUT',
      body: JSON.stringify(data)
    }),
  publishExamEvaluations: (
    examId: string,
    evaluations: Array<{
      resultId?: string;
      traineeId: string;
      traineeCode?: string;
      traineeName?: string;
      trainerEvaluation: string;
    }>
  ) =>
    request<{ success: boolean; count: number; results: ExamResult[]; message?: string }>(
      `/exams/${examId}/evaluations/publish`,
      {
        method: 'POST',
        body: JSON.stringify({ evaluations })
      }
    ),
  grantTraineeRetake: (examId: string, resultId: string, options?: { mode?: 'keep_best' | 'keep_latest' | 'reset_score'; reason?: string; revoke?: boolean }) =>
    request<{ success: boolean; message: string; result: ExamResult }>(`/exams/${examId}/results/${resultId}/grant-retake`, {
      method: 'POST',
      body: JSON.stringify(options || {})
    }),
  updateExamActivation: (
    examId: string,
    activation: {
      active: boolean;
      mode: 'exam' | 'study';
      targetScope: 'all' | 'course' | 'group' | 'student';
      targetCourseIds?: string[];
      targetGroupIds?: string[];
      targetStudentCodes?: string[];
    }
  ) =>
    request<{ success: boolean; examId: string; activationMeta: any; message?: string }>(`/exams/${encodeURIComponent(examId)}/activation`, {
      method: 'POST',
      body: JSON.stringify(activation)
    }),
  updateBookActivation: (
    itemId: string,
    activation: {
      active: boolean;
      mode: 'exam' | 'study';
      targetScope: 'all' | 'course' | 'group' | 'student';
      targetCourseIds?: string[];
      targetGroupIds?: string[];
      targetStudentCodes?: string[];
    }
  ) =>
    request<{ success: boolean; itemId: string; activationMeta: any; message?: string }>('/lab/books/activation', {
      method: 'POST',
      body: JSON.stringify({ itemId, ...activation })
    }),
  resetExamResult: (examId: string, resultId: string) =>
    request<{ success: boolean; message: string }>(`/exams/${examId}/results/${resultId}/reset`, {
      method: 'POST'
    }),
  clearTraineeExamResults: (data: { traineeId?: string; traineeCode?: string; traineeName?: string }) =>
    request<{ success: boolean; message: string }>('/exams/clear-trainee-results', {
      method: 'POST',
      body: JSON.stringify(data)
    }),
  generateAIQuestions: (data: { courseId?: string; courseName?: string; topic?: string; difficulty: string; count: number; questionTypes: string[] }) =>
    request<{ success: boolean; questions: any[] }>('/ai/generate-exam-questions', {
      method: 'POST',
      body: JSON.stringify(data)
    }),
  addQuestionBankItem: (item: Partial<QuestionBankItem>) =>
    request<{ success: boolean; item: QuestionBankItem }>('/question-bank', {
      method: 'POST',
      body: JSON.stringify(item)
    }),
  deleteQuestionBankItem: (id: string) =>
    request<{ success: boolean }>(`/question-bank/${id}`, {
      method: 'DELETE'
    }),
  submitStudentExam: (submission: Partial<StudentExamSubmission>) =>
    request<{ success: boolean; submission: StudentExamSubmission; certificateIssued?: boolean; certificateId?: string }>('/exams/submit-student-exam', {
      method: 'POST',
      body: JSON.stringify(submission)
    }),
  runCodeTestCases: (data: { code: string; language: string; testCases: CodingTestCase[] }) =>
    request<{
      success: boolean;
      passedCount: number;
      totalCount: number;
      results: { input: string; expectedOutput: string; actualOutput: string; passed: boolean; error?: string }[];
    }>('/exams/run-code-test-cases', {
      method: 'POST',
      body: JSON.stringify(data)
    }),

  // Master Lab Lock & Access Control
  getLabStatus: (branchId?: string) =>
    request<{ success: boolean; isOpen: boolean; branchId?: string; trainerName?: string; roomName?: string; updatedAt: string }>(
      `/lab/status${branchId ? `?branchId=${encodeURIComponent(branchId)}` : ''}`
    ),
  setLabStatus: (data: { isOpen: boolean; branchId?: string; trainerName?: string; roomName?: string }) =>
    request<{ success: boolean; isOpen: boolean; branchId?: string; trainerName?: string; roomName?: string; updatedAt: string }>('/lab/status', {
      method: 'POST',
      body: JSON.stringify(data)
    }),

  // Assignments & Task Creation
  getAssignments: (params?: Record<string, string>) => {
    const query = new URLSearchParams(params || {}).toString();
    return request<any[]>(`/assignments${query ? `?${query}` : ''}`);
  },
  createAssignment: (data: any) =>
    request<{ success: boolean; assignment: any }>('/assignments', {
      method: 'POST',
      body: JSON.stringify(data)
    }),
  deleteAssignment: (id: string) =>
    request<{ success: boolean }>(`/assignments/${id}`, {
      method: 'DELETE'
    }),
  getAssignmentById: (id: string) =>
    request<{ success: boolean; assignment: any }>(`/assignments/${id}`),
  getPublicChallenge: (id: string) =>
    request<{ success: boolean; challenge: any; trainees?: any[] }>(`/public/challenge/${id}`),
  generateKahootQuiz: (data: { 
    topic?: string; 
    grade?: string; 
    subject?: string; 
    questionCount?: number; 
    difficulty?: string; 
    image?: string;
    pageStart?: number;
    pageEnd?: number;
    specificInstructions?: string;
  }) =>
    request<{ success: boolean; kahootGame: any }>('/trainer/generate-kahoot', {
      method: 'POST',
      body: JSON.stringify(data)
    }),
  submitQuizResult: (data: any) =>
    request<{ success: boolean; submission: any; message: string }>('/homeworks/submit-quiz', {
      method: 'POST',
      body: JSON.stringify(data)
    }),
  generateTestCases: (data: { title: string; description: string; programmingLanguage?: string; courseName?: string }) =>
    request<{ success: boolean; testCases: any[] }>('/assignments/generate-testcases', {
      method: 'POST',
      body: JSON.stringify(data)
    }),
  autoGradeCode: (data: { taskTitle: string; taskDescription: string; studentCode: string; studentNotes?: string; maxGrade: number; testCases?: any[] }) =>
    request<{ success: boolean; result: any }>('/homeworks/auto-grade-code', {
      method: 'POST',
      body: JSON.stringify(data)
    }),
  batchGradeHomeworks: (data: { submissionIds: string[]; grade?: number; trainerNotes?: string; generalFeedback?: string; bonusPoints?: number }) =>
    request<{ success: boolean; updatedCount: number; message: string }>('/homeworks/batch-grade', {
      method: 'POST',
      body: JSON.stringify(data)
    }),
  getLiveProctoring: (examId: string) =>
    request<{
      exam: Exam;
      submissions: StudentExamSubmission[];
      violations: ProctorViolationEvent[];
    }>(`/exams/${examId}/proctoring`),
  sendProctorAction: (examId: string, data: { traineeId: string; action: 'extend_time' | 'warn' | 'disqualify' | 'unlock_device'; payload?: any }) =>
    request<{ success: boolean; message: string }>(`/exams/${examId}/proctor-action`, {
      method: 'POST',
      body: JSON.stringify(data)
    }),

  // Multi-Group Nagah Cup ("كأس النجاح")
  getNagahCup: (assignmentId?: string, grade?: string) => {
    const params = new URLSearchParams();
    if (assignmentId) params.set('assignmentId', assignmentId);
    if (grade) params.set('grade', grade);
    const qs = params.toString();
    return request<{
      success: boolean;
      activeCup: {
        id: string;
        title: string;
        description?: string;
        courseName?: string;
        gradeLevel?: string;
        totalMarks?: number;
        dueDate?: string;
        cupDurationDays?: number;
        targetGroupIds?: string[];
        targetGroupNames?: string[];
      } | null;
      cupsList: Array<{ id: string; title: string; gradeLevel?: string; dueDate?: string }>;
      groupStandings: Array<{
        rank: number;
        groupId: string;
        groupName: string;
        enrolledCount: number;
        participantsCount: number;
        participationRate: number;
        avgScore: number;
        avgPercentage: number;
        totalScore: number;
        cupPoints: number;
      }>;
      studentLeaderboard: Array<{
        rank: number;
        submissionId: string;
        traineeId: string;
        traineeName: string;
        traineeCode: string;
        groupId: string;
        groupName: string;
        score: number;
        maxScore: number;
        percentage: number;
        pointsAwarded: number;
        submittedAt: string;
      }>;
    }>(`/public/nagah-cup${qs ? `?${qs}` : ''}`);
  },
  awardNagahCupWinners: (data: {
    assignmentId: string;
    topStudentIds: string[];
    winningGroupId?: string;
    bonusFirst?: number;
    bonusSecond?: number;
    bonusThird?: number;
    groupBonus?: number;
  }) =>
    request<{ success: boolean; awardedCount: number; message: string }>('/nagah-cup/award-winners', {
      method: 'POST',
      body: JSON.stringify(data)
    }),

  // Official Exam Timetable & Night-Before-Exam Revision Scheduler
  getExamTimetable: () =>
    request<{
      success: boolean;
      entries: Array<{
        id: string;
        gradeKey: string;
        gradeNameAr: string;
        subject: string;
        examDate: string;
        period: 'morning' | 'afternoon';
        examTimeLabel?: string;
        notes?: string;
        createdAt?: string;
      }>;
      revisionOverrides: any[];
    }>('/exam-timetable'),
  upsertExamTimetableEntry: (data: {
    id?: string;
    gradeKey?: string;
    gradeNameAr: string;
    subject: string;
    examDate: string;
    period: 'morning' | 'afternoon';
    examTimeLabel?: string;
    notes?: string;
  }) =>
    request<{ success: boolean; entry: any }>('/exam-timetable', {
      method: 'POST',
      body: JSON.stringify(data)
    }),
  deleteExamTimetableEntry: (id: string) =>
    request<{ success: boolean }>(`/exam-timetable/${encodeURIComponent(id)}`, {
      method: 'DELETE'
    }),
  applyNightBeforePlan: (data: {
    examEntryId: string;
    gradeNameAr: string;
    revisionDate: string;
    dayOfWeekAr: string;
    slots: Array<{
      groupId: string;
      groupName: string;
      branchId?: string;
      courseName?: string;
      trainerName?: string;
      roomName?: string;
      startTime: string;
      endTime: string;
    }>;
  }) =>
    request<{ success: boolean; override: any; message: string }>('/exam-timetable/apply-night-before', {
      method: 'POST',
      body: JSON.stringify(data)
    }),

  // Interactive Sessions
  getInteractiveSessions: () => request<InteractiveSession[]>('/interactive-sessions'),
  getNagahQuizzes: () => request<any[]>('/interactive/quizzes'),
  createNagahQuiz: (quizData: any) =>
    request<{ success: boolean; quiz: any }>('/interactive/quizzes', {
      method: 'POST',
      body: JSON.stringify(quizData)
    }),
  createInteractiveSession: (sessionData: Partial<InteractiveSession>) =>
    request<{ success: boolean; session: InteractiveSession }>('/interactive-sessions', {
      method: 'POST',
      body: JSON.stringify(sessionData)
    }),
  updateInteractiveSession: (id: string, sessionData: Partial<InteractiveSession>) =>
    request<{ success: boolean; session: InteractiveSession }>(`/interactive-sessions/${id}`, {
      method: 'PUT',
      body: JSON.stringify(sessionData)
    }),
  deleteInteractiveSession: (id: string) =>
    request<{ success: boolean }>(`/interactive-sessions/${id}`, {
      method: 'DELETE'
    }),
  broadcastInteractiveQuestion: (data: { sessionId?: string; question: Question }) =>
    request<{ success: boolean; count: number }>('/interactive-sessions/broadcast-question', {
      method: 'POST',
      body: JSON.stringify(data)
    }),
  clearInteractiveQuestion: () =>
    request<{ success: boolean }>('/interactive-sessions/clear-question', {
      method: 'POST'
    }),
  broadcastNagahQuiz: (quiz: any) =>
    request<{ success: boolean; count: number }>('/interactive/broadcast-nagah-quiz', {
      method: 'POST',
      body: JSON.stringify({ quiz })
    }),
  broadcastInteractiveExternal: (data: { title: string; platform: string; url: string; gamePin?: string }) =>
    request<{ success: boolean; count: number }>('/interactive-sessions/broadcast-external', {
      method: 'POST',
      body: JSON.stringify(data)
    }),
  broadcastCeremony: (data: {
    step: number;
    top3: any[];
    sessionName: string;
    isStarting?: boolean;
    isFinished?: boolean;
    isCleared?: boolean;
    podiumImageUrl?: string;
    ceremonyPostId?: string;
    platformUrl?: string;
    updateWallOnly?: boolean;
  }) =>
    request<{ success: boolean; count: number; ceremonyPostId?: string; imageAttached?: boolean }>('/interactive-sessions/broadcast-ceremony', {
      method: 'POST',
      body: JSON.stringify(data)
    }),
  createWallPost: (data: {
    authorName?: string;
    authorRole?: string;
    content: string;
    imageUrl?: string;
    clientLocalId?: string;
  }) =>
    request<{ success: boolean; post?: any; synced?: boolean; error?: string }>('/wall/posts', {
      method: 'POST',
      body: JSON.stringify(data)
    }),
  verifyPasscode: (passcode: string) =>
    request<{ success: boolean; verified: boolean }>('/auth/verify-passcode', {
      method: 'POST',
      body: JSON.stringify({ passcode })
    }),
  forceCeremony: (active: boolean) =>
    request<{ success: boolean }>('/devices/force-ceremony', {
      method: 'POST',
      body: JSON.stringify({ active })
    }),
  updateStudentPhoto: (data: { traineeId: string; photoUrl: string }) =>
    request<{ success: boolean; message: string; photoUrl?: string }>('/student/update-photo', {
      method: 'POST',
      body: JSON.stringify(data)
    }),
  submitInteractiveAnswer: (data: any) =>
    request<{ success: boolean; response: any }>('/interactive-sessions/answer', {
      method: 'POST',
      body: JSON.stringify(data)
    }),
  getQuestionBank: () => request<any[]>('/question-bank'),

  // Devices & Agent
  getDevices: () => request<Device[]>('/devices'),
  registerDevice: (deviceData: Partial<Device>) =>
    request<{ success: boolean; device: Device }>('/devices', {
      method: 'POST',
      body: JSON.stringify(deviceData)
    }),
  sendDeviceCommand: (
    deviceId: string,
    command: string | { commandType: string; payload?: string; issuedByUserId?: string },
    extraPayload?: any
  ) => {
    const payload =
      typeof command === 'string'
        ? { commandType: command, payload: extraPayload?.message || JSON.stringify(extraPayload || {}) }
        : command;
    return request<{ success: boolean; command: DeviceCommand }>(`/devices/${deviceId}/command`, {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  // Lab Master Controller & Screen Broadcast
  startScreenBroadcast: (data: { trainerName: string; initialFrame?: string; activeUrl?: string; message?: string }) =>
    request<{ success: boolean; broadcast: any }>('/agent/broadcast/start', {
      method: 'POST',
      body: JSON.stringify(data)
    }),
  sendBroadcastFrame: (frame: string, audioChunk?: string, activeUrl?: string) =>
    request<{ success: boolean }>('/agent/broadcast/frame', {
      method: 'POST',
      body: JSON.stringify({ frame, audioChunk, activeUrl })
    }),
  stopScreenBroadcast: () =>
    request<{ success: boolean; broadcast: any }>('/agent/broadcast/stop', {
      method: 'POST'
    }),
  getBroadcastState: () =>
    request<{
      isBroadcasting: boolean;
      trainerName: string;
      streamFrame: string;
      activeUrl: string;
      activeMessage: string;
      pushedFile: any;
      updatedAt: string;
    }>('/agent/broadcast/state'),

  // Remote Push File & Open URL
  pushFileToDevices: (data: {
    fileName: string;
    fileUrl?: string;
    fileBase64?: string;
    fileType?: string;
    openImmediately?: boolean;
    targetDeviceIds?: string[];
  }) =>
    request<{ success: boolean; deliveredToCount: number }>('/agent/push-file', {
      method: 'POST',
      body: JSON.stringify(data)
    }),
  openUrlOnDevices: (url: string, targetDeviceIds?: string[]) =>
    request<{ success: boolean; deliveredToCount: number }>('/agent/open-url', {
      method: 'POST',
      body: JSON.stringify({ url, targetDeviceIds })
    }),

  // Student Kiosk Login & Auto-Attendance
  studentCodeLogin: (data: { codeOrPhone: string; deviceId?: string; deviceName?: string; ipAddress?: string }) =>
    request<{
      success: boolean;
      message: string;
      trainee: {
        id: string;
        code: string;
        fullName: string;
        phone: string;
        photoUrl?: string;
        points: number;
        totalPoints?: number;
        courseName: string;
        groupName: string;
        remainingAmount: number;
        stats?: {
          id: string;
          fullName: string;
          code: string;
          points: number;
          totalPoints: number;
          starsCount: number;
          overallRank: number;
          totalTrainees: number;
          groupRank: number;
          groupTotal: number;
          tierName: string;
          badgeColor: string;
          rankBadge: string;
          courseName: string;
          groupName: string;
        };
      };
      device: { id: string; deviceId: string; name: string };
      attendance: AttendanceRecord;
    }>('/agent/student-login', {
      method: 'POST',
      body: JSON.stringify(data)
    }),

  // Send Reinforcement & Encouragements to Student Devices
  sendDeviceReinforcement: (data: {
    targetDeviceIds?: string[];
    targetTraineeIds?: string[];
    broadcastToAll?: boolean;
    reinforcementType?: string;
    title: string;
    message: string;
    stars?: number;
    points?: number;
    icon?: string;
    trainerName?: string;
    badgeText?: string;
  }) =>
    request<{
      success: boolean;
      message: string;
      deliveredDevicesCount: number;
      awardedTraineesCount: number;
    }>('/agent/send-reinforcement', {
      method: 'POST',
      body: JSON.stringify(data)
    }),

  // Lab Schedule
  getLabSchedules: (params?: { branchId?: string }) => {
    const q = params?.branchId && params.branchId !== 'all' ? `?branchId=${encodeURIComponent(params.branchId)}` : '';
    return request<LabScheduleSlot[]>(`/lab-schedules${q}`);
  },
  createLabSchedule: (data: Partial<LabScheduleSlot>) =>
    request<{ success: boolean; slot: LabScheduleSlot }>('/lab-schedules', {
      method: 'POST',
      body: JSON.stringify(data)
    }),
  deleteLabSchedule: (id: string) =>
    request<{ success: boolean; message: string }>(`/lab-schedules/${id}`, {
      method: 'DELETE'
    }),

  // Clean Session Reset
  resetDeviceSession: (deviceId: string) =>
    request<{ success: boolean; message: string }>('/agent/reset-device', {
      method: 'POST',
      body: JSON.stringify({ deviceId })
    }),

  // Projector Stream Mode
  setProjectorSource: (data: { source: 'master' | 'student'; deviceId?: string; deviceName?: string; streamFrame?: string }) =>
    request<{ success: boolean; projector: any }>('/agent/projector/set-source', {
      method: 'POST',
      body: JSON.stringify(data)
    }),
  getProjectorState: () =>
    request<{
      activeSource: 'master' | 'student';
      deviceId: string;
      deviceName: string;
      streamFrame: string;
      updatedAt: string;
    }>('/agent/projector/state'),

  // Upload Recording & Step Logger
  uploadStudentRecording: (data: {
    deviceId: string;
    traineeId?: string;
    traineeName?: string;
    stepsLog: any[];
    durationSeconds: number;
  }) =>
    request<{ success: boolean; message: string }>('/agent/upload-recording', {
      method: 'POST',
      body: JSON.stringify(data)
    }),

  getScreenshotArchive: () => request<any[]>('/devices/screenshots/archive'),
  deleteScreenshot: (id: string) => request<{ success: boolean }>(`/devices/screenshots/archive/${id}`, { method: 'DELETE' }),
  clearScreenshotArchive: () => request<{ success: boolean }>('/devices/screenshots/archive', { method: 'DELETE' }),
  deleteDevice: (id: string) => request<{ success: boolean }>('/devices/remove', {
    method: 'POST',
    body: JSON.stringify({ id })
  }),
  updateDeviceName: (id: string, name: string) => request<{ success: boolean; device: any }>(`/devices/${id}`, { method: 'PUT', body: JSON.stringify({ name }) }),
  runDiagnostics: () => request<any>('/devices/diagnostics', { method: 'POST' }),

  sendBulkDeviceCommand: (data: { deviceIds?: string[]; branchId?: string; commandType: string; payload?: string; issuedByUserId?: string }) =>
    request<{ success: boolean; executedCount: number; message: string }>('/devices/bulk-command', {
      method: 'POST',
      body: JSON.stringify(data)
    }),

  enrollDevice: (data: { enrollmentKey: string; pcName: string; branchId: string; labName: string; macAddress?: string; os?: string; agentVersion?: string }) =>
    request<{ success: boolean; device: Device; token: string }>('/devices/enroll', {
      method: 'POST',
      body: JSON.stringify(data)
    }),

  setDeviceExamPolicy: (data: { deviceIds: string[]; examPolicy: any }) =>
    request<{ success: boolean; message: string }>('/devices/exam-policy', {
      method: 'POST',
      body: JSON.stringify(data)
    }),

  cleanupDeviceSession: (deviceId: string) =>
    request<{ success: boolean; message: string }>('/devices/session-cleanup', {
      method: 'POST',
      body: JSON.stringify({ deviceId })
    }),

  sessionCleanup: (deviceId?: string) =>
    request<{ success: boolean; message?: string }>(deviceId ? '/devices/session-cleanup' : '/devices/reset-lab', {
      method: 'POST',
      body: JSON.stringify(deviceId ? { deviceId } : {})
    }),

  resetLab: () =>
    request<{ success: boolean; message: string }>('/devices/reset-lab', {
      method: 'POST'
    }),

  clearAllDevices: () =>
    request<{ success: boolean; message: string }>('/devices/clear-all', {
      method: 'POST'
    }),

  agentLeave: (deviceId: string) =>
    request<{ success: boolean }>('/agent/leave', {
      method: 'POST',
      body: JSON.stringify({ deviceId })
    }),

  getDeviceAuditLogs: () => request<DeviceAuditEntry[]>('/devices/audit-logs'),

  // Certificates & Templates
  getCertificateTemplates: () => request<CertificateTemplate[]>('/certificates/templates'),
  createCertificateTemplate: (templateData: Partial<CertificateTemplate>) =>
    request<{ success: boolean; template: CertificateTemplate }>('/certificates/templates', {
      method: 'POST',
      body: JSON.stringify(templateData)
    }),
  updateCertificateTemplate: (id: string, templateData: Partial<CertificateTemplate>) =>
    request<{ success: boolean; template: CertificateTemplate }>(`/certificates/templates/${id}`, {
      method: 'PUT',
      body: JSON.stringify(templateData)
    }),
  deleteCertificateTemplate: (id: string) =>
    request<{ success: boolean; message: string }>(`/certificates/templates/${id}`, {
      method: 'DELETE'
    }),
  getCertificates: () => request<Certificate[]>('/certificates'),
  createCertificate: (certData: Partial<Certificate>) =>
    request<{ success: boolean; certificate: Certificate }>('/certificates', {
      method: 'POST',
      body: JSON.stringify(certData)
    }),
  updateCertificate: (id: string, certData: Partial<Certificate>) =>
    request<{ success: boolean; certificate: Certificate }>(`/certificates/${id}`, {
      method: 'PUT',
      body: JSON.stringify(certData)
    }),
  deleteCertificate: (id: string) =>
    request<{ success: boolean; message: string }>(`/certificates/${id}`, {
      method: 'DELETE'
    }),

  // Global Search
  search: (query: string) =>
    request<{
      trainees: Trainee[];
      trainers: Trainer[];
      courses: Course[];
      payments: Payment[];
      devices: Device[];
    }>(`/search?q=${encodeURIComponent(query)}`),

  // Reports
  getReportData: async (reportId: string, params?: Record<string, string>) => {
    const query = new URLSearchParams(params || {}).toString();
    return request<any>(`/reports/${reportId}${query ? `?${query}` : ''}`);
  },
  getExamBroadcastReports: (examId?: string) =>
    request<{ success: boolean; reports: any[] }>(
      `/exams/broadcast-reports${examId ? `?examId=${encodeURIComponent(examId)}` : ''}`
    ),
  saveExamBroadcastReport: (examId: string, payload: any) =>
    request<{ success: boolean; report: any }>(`/exams/${encodeURIComponent(examId)}/broadcast-reports`, {
      method: 'POST',
      body: JSON.stringify(payload)
    }),
  deleteExamBroadcastReport: (reportId: string) =>
    request<{ success: boolean }>(`/exams/broadcast-reports/${encodeURIComponent(reportId)}`, {
      method: 'DELETE'
    }),

  // Notifications & Audit Logs
  getNotifications: () =>
    request<{ notifications: SystemNotification[]; arrearsCount: number; offlineDevicesCount: number }>(
      '/notifications'
    ),
  markNotificationsRead: () => request<{ success: boolean }>('/notifications/read-all', { method: 'POST' }),
  markSingleNotificationRead: (id: string) =>
    request<{ success: boolean }>(`/notifications/${encodeURIComponent(id)}/read`, { method: 'PUT' }),
  clearAllNotifications: () =>
    request<{ success: boolean; clearedCount?: number }>('/notifications/clear-all', { method: 'POST' }),
  deleteNotification: (id: string) =>
    request<{ success: boolean }>(`/notifications/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  getAuditLogs: () => request<AuditLog[]>('/audit-logs'),

  // Settings & Backup
  getSettings: () => request<SystemSettings>('/settings'),
  updateSettings: (settingsData: Partial<SystemSettings | CenterSettings>) =>
    request<{ success: boolean; settings: SystemSettings }>('/settings', {
      method: 'PUT',
      body: JSON.stringify(settingsData)
    }),
  getBackupUrl: () => `${BASE_URL}/backup`,
  getBackupData: () => request<any>('/backup'),
  restoreBackupData: (snapshotData: any) =>
    request<{ success: boolean; message: string }>('/restore', {
      method: 'POST',
      body: JSON.stringify(snapshotData)
    }),
  restoreBackup: (snapshotData: any) =>
    request<{ success: boolean; message: string }>('/restore', {
      method: 'POST',
      body: JSON.stringify(snapshotData)
    }),
  resetSystem: (options: any, userInfo?: { userId?: string; userRole?: string; userName?: string }) =>
    request<{ success: boolean; message: string }>('/settings/reset', {
      method: 'POST',
      body: JSON.stringify({ options, ...(userInfo || {}) })
    }),
  syncSystem: () =>
    request<{ success: boolean; message: string }>('/system/sync', {
      method: 'POST'
    }),

  // AI & Bot Integrations
  askManagerAssistant: (prompt: string) =>
    request<{ success: boolean; reply: string }>('/ai/manager-assistant', {
      method: 'POST',
      body: JSON.stringify({ prompt })
    }),
  askDeveloperAgent: (prompt: string) =>
    request<{ success: boolean; result: string }>('/ai/developer-agent', {
      method: 'POST',
      body: JSON.stringify({ prompt })
    }),
  applyDeveloperCode: (payload: { prompt: string; code: string }) =>
    request<{ success: boolean; message: string }>('/ai/developer-agent/apply', {
      method: 'POST',
      body: JSON.stringify(payload)
    }),
  simulateFacebookLead: (payload: { senderName: string; phone: string; message: string; courseId?: string }) =>
    request<{ success: boolean; reply: string; trainee: Trainee }>('/ai/facebook-webhook', {
      method: 'POST',
      body: JSON.stringify(payload)
    }),
  submitWhatsappHomework: (payload: { traineeId: string; homeworkText: string }) =>
    request<{ success: boolean; grade: number; pointsAwarded: number; feedback: string }>('/ai/whatsapp-homework', {
      method: 'POST',
      body: JSON.stringify(payload)
    }),
  summarizeLecture: (payload: { lectureTitle: string; transcript: string; language: string }) =>
    request<{ success: boolean; summary: string }>('/ai/trainer-lecture-summary', {
      method: 'POST',
      body: JSON.stringify(payload)
    }),
  publishSocial: (payload: { groupName: string; channel: 'whatsapp' | 'facebook'; content: string; imageUrl?: string }) =>
    request<{ success: boolean; message: string }>('/ai/publish-social', {
      method: 'POST',
      body: JSON.stringify(payload)
    }),

  // AI Homework & Exam Camera Scanner and Auto-Grader
  gradeHomeworkScan: (payload: {
    imageBase64: string;
    mimeType?: string;
    answerKey?: string;
    examOrHomeworkTitle?: string;
    maxScore?: number;
    courseId?: string;
    courseName?: string;
  }) =>
    request<{
      success: boolean;
      data: {
        detectedStudentCode?: string;
        detectedStudentName?: string;
        detectedTitle?: string;
        detectedSubject?: string;
        score: number;
        maxScore: number;
        percentage: number;
        rating: string;
        status: 'passed' | 'failed';
        suggestedPoints: number;
        strengths: string[];
        weaknesses: string[];
        mistakes: {
          questionNumber?: string;
          questionSummary: string;
          studentAnswer: string;
          correctAnswer: string;
          isCorrect: boolean;
          scoreAwarded: number;
          maxScore: number;
          explanation: string;
        }[];
        generalFeedback: string;
        confidence: number;
      };
      matchedTrainee: {
        id: string;
        code: string;
        fullName: string;
        phone: string;
        parentPhone?: string;
        courseId?: string;
        groupId?: string;
        totalPoints: number;
        photoUrl?: string;
      } | null;
    }>('/ai/grade-scan', {
      method: 'POST',
      body: JSON.stringify(payload)
    }),

  confirmGradeScan: (payload: {
    traineeId: string;
    examId?: string;
    title: string;
    score: number;
    maxScore: number;
    percentage: number;
    rating: string;
    awardedPoints: number;
    feedback: string;
    mistakes?: any[];
    scannedImage?: string;
    courseId?: string;
  }) =>
    request<{
      success: boolean;
      message: string;
      examResult: ExamResult;
      updatedTrainee: any;
      pointTransaction?: PointTransaction;
    }>('/ai/grade-scan/confirm', {
      method: 'POST',
      body: JSON.stringify(payload)
    }),

  // Secure Switching
  secureSwitchRole: (currentRole: string, targetRole: string) =>
    request<{ allowed: boolean; error?: string }>('/auth/secure-switch-role', {
      method: 'POST',
      body: JSON.stringify({ currentRole, targetRole })
    }),

  // Student Profiles & Password Updates
  updateStudentProfile: (id: string, payload: { portalPassword?: string; currentPassword?: string; socialLinks?: any }) =>
    request<{ success: boolean; student?: Trainee; trainee?: Trainee; alertNotice?: string; whatsappNotifyUrl?: string }>('/student/update-profile', {
      method: 'POST',
      body: JSON.stringify({ traineeId: id, ...payload })
    }),

  generatePortalResetOtp: (traineeId: string, portalType: 'student' | 'parent') =>
    request<{ success: boolean; otp: string; expiresInMinutes: number; portalType: 'student' | 'parent'; whatsappUrl: string; message: string }>('/portal/generate-reset-otp', {
      method: 'POST',
      body: JSON.stringify({ traineeId, portalType })
    }),

  // Student Community Hub (Facebook-like)
  getStudentPosts: () => request<any[]>('/student/posts'),
  createStudentPost: (payload: {
    traineeId: string;
    traineeName: string;
    traineePhoto?: string;
    content: string;
    branchId?: string;
    tags?: string[];
  }) =>
    request<{ success: boolean; post: any }>('/student/posts', {
      method: 'POST',
      body: JSON.stringify(payload)
    }),
  likeStudentPost: (postId: string, traineeId: string) =>
    request<{ success: boolean; likesCount: number; isLiked: boolean }>(`/student/posts/${postId}/like`, {
      method: 'POST',
      body: JSON.stringify({ traineeId })
    }),
  commentStudentPost: (postId: string, payload: {
    traineeId: string;
    traineeName: string;
    traineePhoto?: string;
    content: string;
  }) =>
    request<{ success: boolean; comment: any }>(`/student/posts/${postId}/comment`, {
      method: 'POST',
      body: JSON.stringify(payload)
    }),

  // Storage Diagnostics
  getStorageInfo: () => request<{
    local: {
      dbSizeBytes: number;
      dbSizeMB: number;
      photosSizeMB: number;
      homeworksSizeMB: number;
      totalDeviceMB: number;
      totalLimitMB: number;
      formattedUsed: string;
    };
    cloud: {
      connected: boolean;
      accountEmail: string;
      usedMB: number;
      totalMB: number;
      remainingMB: number;
      formattedUsed: string;
      formattedTotal: string;
      syncStatus: string;
    };
  }>('/system/storage-info'),

  // Parent Portal APIs
  updateParentFullProfile: (payload: {
    traineeId?: string;
    parentPhone?: string;
    parentName?: string;
    parentNationalId?: string;
    parentEmail?: string;
    address?: string;
    parentPortalPassword?: string;
    parentPhotoUrl?: string;
  }) =>
    request<{ success: boolean; updatedCount: number; message: string }>('/parent/update-full-profile', {
      method: 'POST',
      body: JSON.stringify(payload)
    }),

  sendParentPortalMessage: (payload: {
    traineeId: string;
    senderName?: string;
    recipientType?: 'admin' | 'trainer';
    recipientId?: string;
    trainerName?: string;
    message: string;
    messageType?: 'message' | 'greeting';
  }) =>
    request<{ success: boolean; message: any; aiReply?: any }>('/parent/send-message', {
      method: 'POST',
      body: JSON.stringify(payload)
    }),

  getParentMessages: (traineeId?: string) =>
    request<any[]>(traineeId ? `/parent/messages/${encodeURIComponent(traineeId)}` : '/parent/messages'),

  // Payment Proof & Verification APIs
  submitParentPaymentProof: (payload: {
    traineeId: string;
    amount: number;
    paymentMethod: string;
    targetMonth?: string;
    notes?: string;
    proofImageUrl?: string;
    submittedByParentName?: string;
  }) => {
    const parentToken =
      typeof window !== 'undefined'
        ? sessionStorage.getItem('nagah_parent_portal_token') ||
          localStorage.getItem('nagah_parent_portal_token') ||
          sessionStorage.getItem('success_v7_token') ||
          localStorage.getItem('success_v7_token')
        : null;
    return request<{ success: boolean; payment: Payment }>('/parent/submit-payment-proof', {
      method: 'POST',
      headers: parentToken ? { Authorization: `Bearer ${parentToken}` } : undefined,
      body: JSON.stringify(payload)
    });
  },

  getPendingPaymentProofs: () =>
    request<Payment[]>('/finance/pending-proofs'),

  approvePaymentProof: (payload: {
    paymentId: string;
    approvedByUserId?: string;
    approvedByUserName?: string;
    notes?: string;
  }) =>
    request<{ success: boolean; payment: Payment; trainee: Trainee }>('/finance/approve-proof', {
      method: 'POST',
      body: JSON.stringify(payload)
    }),

  rejectPaymentProof: (payload: {
    paymentId: string;
    rejectionReason: string;
    rejectedByUserId?: string;
    rejectedByUserName?: string;
  }) =>
    request<{ success: boolean; payment: Payment }>('/finance/reject-proof', {
      method: 'POST',
      body: JSON.stringify(payload)
    }),

  // ==========================================
  // AI LANGUAGE LAB CORE ENDPOINTS
  // ==========================================
  languageLabChatTurn: (data: {
    scenarioId?: string;
    systemPersona?: string;
    userMessage: string;
    conversationHistory?: any[];
    cefrLevel?: string;
    studentName?: string;
  }) =>
    request<{
      success: boolean;
      reply: string;
      feedback: {
        score: number;
        praise: string;
        corrections: { original: string; improved: string; explanation: string }[];
        pronunciationTips: string[];
        suggestedFollowUpPhrases: string[];
      };
      modelUsed?: string;
    }>('/language-lab/chat-turn', {
      method: 'POST',
      body: JSON.stringify(data)
    }),

  languageLabAnalyzeSpeaking: (data: {
    targetPrompt: string;
    spokenText: string;
    cefrLevel?: string;
    mode?: string;
  }) =>
    request<{
      success: boolean;
      score: number;
      accuracyScore: number;
      fluencyScore: number;
      pronunciationScore: number;
      summaryAr: string;
      strengths: string[];
      improvements: string[];
      correctedErrors: { original: string; corrected: string; explanation: string }[];
      improvedVersion: string;
      modelUsed?: string;
    }>('/language-lab/analyze-speaking', {
      method: 'POST',
      body: JSON.stringify(data)
    }),

  languageLabAnalyzeWriting: (data: {
    topic: string;
    studentText: string;
    cefrLevel?: string;
    instructions?: string;
  }) =>
    request<{
      success: boolean;
      score: number;
      cefrEstimated: string;
      summaryAr: string;
      wordCount: number;
      strengths: string[];
      improvements: string[];
      correctedErrors: { original: string; corrected: string; rule: string; explanation: string }[];
      vocabularyEnhancements: { wordUsed: string; suggestedAlternatives: string[] }[];
      improvedParagraph: string;
      modelUsed?: string;
    }>('/language-lab/analyze-writing', {
      method: 'POST',
      body: JSON.stringify(data)
    }),

  languageLabGetCoachAdvice: (profile: any) =>
    request<{
      success: boolean;
      coach: {
        greetingAr: string;
        statusSummaryAr: string;
        todayFocusSkill: string;
        todayReasonAr: string;
        recommendedAction: { title: string; description: string; targetPillar: string };
        reviewWordsNotice: string;
        nextGoalAr: string;
      };
      modelUsed?: string;
    }>('/language-lab/ai-coach', {
      method: 'POST',
      body: JSON.stringify({ profile })
    }),

  languageLabGenerateActivity: (data: {
    prompt: string;
    skill?: string;
    level?: string;
    duration?: number;
    maxGrade?: number;
  }) =>
    request<{
      success: boolean;
      activity: any;
      modelUsed?: string;
    }>('/language-lab/generate-activity', {
      method: 'POST',
      body: JSON.stringify(data)
    }),

  languageLabAnalyzeGroup: (data: { groupName: string; trainees: any[] }) =>
    request<{
      success: boolean;
      analysis: {
        groupOverviewAr: string;
        averageLevel: string;
        tiers: {
          needsSupport: { studentNames: string[]; diagnosisAr: string; recommendedActionAr: string };
          developing: { studentNames: string[]; diagnosisAr: string; recommendedActionAr: string };
          good: { studentNames: string[]; diagnosisAr: string; recommendedActionAr: string };
          advanced: { studentNames: string[]; diagnosisAr: string; recommendedActionAr: string };
        };
      };
      modelUsed?: string;
    }>('/language-lab/analyze-group', {
      method: 'POST',
      body: JSON.stringify(data)
    }),

  languageLabGetLessonAssistant: (data: { topic: string; level?: string; skill?: string }) =>
    request<{
      success: boolean;
      assistant: {
        lessonTitleAr: string;
        targetObjectives: string[];
        lessonProgression: { phase: string; activity: string }[];
        commonStudentMistakes: { mistake: string; correctionGuide: string }[];
        remedialSuggestion: string;
        enrichmentSuggestion: string;
      };
      modelUsed?: string;
    }>('/language-lab/lesson-assistant', {
      method: 'POST',
      body: JSON.stringify(data)
    }),

  languageLabGetStudentProfile: (studentId: string) =>
    request<{ success: boolean; profile: any }>(`/language-lab/student/${studentId}`),

  languageLabSaveStudentProfile: (studentId: string, profile: any) =>
    request<{ success: boolean; profile: any }>(`/language-lab/student/${studentId}/save`, {
      method: 'POST',
      body: JSON.stringify(profile)
    }),

  languageLabGetTrainerActivities: (trainerId: string) =>
    request<{ success: boolean; activities: any[] }>(`/language-lab/trainer/${trainerId}/activities`),

  languageLabSaveActivity: (activity: any) =>
    request<{ success: boolean; activity: any }>('/language-lab/trainer/activity', {
      method: 'POST',
      body: JSON.stringify(activity)
    }),

  languageLabSubmitActivity: (submission: any) =>
    request<{ success: boolean; submission: any }>('/language-lab/student/submit-activity', {
      method: 'POST',
      body: JSON.stringify(submission)
    }),

  languageLabGradeSubmission: (data: {
    submissionId: string;
    grade: number;
    textNotes?: string;
    voiceCommentUrl?: string;
    trainerId: string;
    trainerName: string;
  }) =>
    request<{ success: boolean; message: string }>('/language-lab/trainer/grade-submission', {
      method: 'POST',
      body: JSON.stringify(data)
    }),

  languageLabGetParentInsights: (studentId: string) =>
    request<{ success: boolean; insights: any }>(`/language-lab/parent/${studentId}`),

  getClassPointCode: () =>
    request<{ success: boolean; classPointCode: string }>('/classpoint-code'),

  setClassPointCode: (code: string) =>
    request<{ success: boolean; classPointCode: string; message: string }>('/classpoint-code', {
      method: 'POST',
      body: JSON.stringify({ code })
    }),

  getSessionGrades: (params?: { groupId?: string; date?: string; traineeId?: string }) => {
    const query = new URLSearchParams();
    if (params?.groupId) query.set('groupId', params.groupId);
    if (params?.date) query.set('date', params.date);
    if (params?.traineeId) query.set('traineeId', params.traineeId);
    const qs = query.toString();
    return request<any[]>(`/sessions/grades${qs ? `?${qs}` : ''}`);
  },

  saveSessionGradesBatch: (
    data: {
      groupId: string;
      date: string;
      maxScore?: number;
      records: Array<{ traineeId: string; score: number | string; maxScore?: number; note?: string }>;
      updatedBy?: string;
      conductedByTrainerId?: string;
      conductedByTrainerName?: string;
      operationId?: string;
    },
    options?: { keepalive?: boolean }
  ) => {
    const opId = data.operationId || `ses-grd-${data.groupId}-${data.date}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    return request<{ success: boolean; count: number; grades: any[]; cloudSynced?: boolean }>('/sessions/grades/batch', {
      method: 'POST',
      headers: { 'X-Idempotency-Key': opId },
      body: JSON.stringify({ ...data, operationId: opId }),
      ...(options?.keepalive ? { keepalive: true } : {})
    });
  },

  flushPendingSync: async (keepalive = false) => {
    if (typeof window !== 'undefined') {
      const staffToken =
        sessionStorage.getItem('success_v7_token') ||
        localStorage.getItem('success_v7_token') ||
        localStorage.getItem('token');
      if (!staffToken) {
        return { success: false, flushed: [], failed: [], totalWrites: 0 };
      }
    }
    try {
      return await request<{ success: boolean; flushed: string[]; failed: string[]; totalWrites: number }>('/system/flush-pending-sync', {
        method: 'POST',
        body: '{}',
        ...(keepalive ? { keepalive: true } : {})
      });
    } catch {
      return { success: false, flushed: [], failed: [], totalWrites: 0 };
    }
  },

  syncAllStudentPhotos: () =>
    request<{
      success: boolean;
      totalTrainees: number;
      withValidPhoto: number;
      extractedBase64: number;
      recoveredCount: number;
      restoredFromCloud: number;
      mirroredToCloud: number;
      syncedDevices: number;
      diskMediaCount: number;
      missingMediaStudents: Array<{ id: string; code: string; fullName: string; brokenUrl: string }>;
      message: string;
    }>('/system/sync-all-photos', {
      method: 'POST',
      body: '{}'
    }),

  recoverBrowserStudentPhotos: (items: Array<{ traineeId?: string; code?: string; photoData: string }>) =>
    request<{ success: boolean; recovered: number; message?: string }>('/trainees/recover-browser-photos', {
      method: 'POST',
      body: JSON.stringify({ items })
    }),

  // Persistent Live Lectures & Term Rollover Archives
  getLiveLecture: (groupId: string) =>
    request<{ success: boolean; liveLecture: any }>(`/live-lectures/${encodeURIComponent(groupId)}`),

  updateLiveLecture: (groupId: string, data: { isLive?: boolean; title?: string; trainerName?: string; groupName?: string; meetingUrl?: string; whiteboardNotes?: string }) =>
    request<{ success: boolean; liveLecture: any }>(`/live-lectures/${encodeURIComponent(groupId)}`, {
      method: 'POST',
      body: JSON.stringify(data)
    }),

  sendLiveLectureChat: (groupId: string, data: { sender: string; text: string; isTrainer?: boolean }) =>
    request<{ success: boolean; liveLecture: any }>(`/live-lectures/${encodeURIComponent(groupId)}/chat`, {
      method: 'POST',
      body: JSON.stringify(data)
    }),

  getTermArchives: () =>
    request<{ success: boolean; archives: any[] }>('/system/term-archives'),

  archiveTerm: (data: { termTitle: string; clearExams?: boolean; clearExamResults?: boolean; clearAttendance?: boolean; clearHomeworkSubmissions?: boolean }) =>
    request<{ success: boolean; archive: any; message: string }>('/system/archive-term', {
      method: 'POST',
      body: JSON.stringify(data)
    }),

  getNetworkContext: () =>
    request<{
      success: boolean;
      isCenterLan: boolean;
      mode: 'lan' | 'remote';
      isVercel: boolean;
      clientIp: string;
      host: string;
      serverLanIps: string[];
      primaryCenterIp?: string;
    }>('/system/network-context'),

  savePrimaryCenterIp: (data: { ip?: string; useCurrent?: boolean }) =>
    request<{ success: boolean; primaryCenterIp: string; serverLanIps: string[] }>('/system/primary-ip', {
      method: 'POST',
      body: JSON.stringify(data)
    }),

  getGroupBundle: (groupId: string, since = 0) =>
    request<{ success: boolean; bundle: any }>(
      `/sync/group-bundle/${encodeURIComponent(groupId)}${since > 0 ? `?since=${since}` : ''}`
    ),

  checkRemoteSync: (since = 0) =>
    request<{
      success: boolean;
      versions: Record<string, number>;
      serverTime: number;
      lastMetaUpdate: number;
      totalActiveGroups: number;
      hasChangesSince: boolean;
    }>(`/sync/remote-check${since > 0 ? `?since=${since}` : ''}`),

  syncSessionOutbox: (
    data: {
      operations: Array<{ opId: string; kind: string; groupId?: string; payload: any }>;
      flushNow?: boolean;
      token?: string;
    },
    options?: { keepalive?: boolean }
  ) =>
    request<{
      success: boolean;
      processedCount: number;
      processedOpIds: string[];
      skippedOpIds: string[];
      touchedCollections: string[];
      flushedToCloud: boolean;
    }>('/sync/session-outbox', {
      method: 'POST',
      body: JSON.stringify(data),
      ...(options?.keepalive ? { keepalive: true } : {})
    }),

  /**
   * 4-Layer Cross-Device Read & Fallback Chain (Local store -> Lab LAN server -> Firebase -> Google Drive archive)
   * Keyed strictly by canonical entity code + `(version, updatedAt)` freshness.
   */
  resolveEntityMultiLayer: async <T = any>(params: {
    collection: string;
    code: string;
    localStorageKey?: string;
    lanServerUrl?: string;
    checkFreshness?: boolean;
  }): Promise<{ found: boolean; source?: string; record?: T }> => {
    const cleanCode = String(params.code || '').trim().toUpperCase();
    if (!cleanCode || !params.collection) return { found: false };

    // Layer 1 (Browser/Client Local Store fast-path when offline or cached)
    let clientLocalCandidate: any = null;
    if (typeof localStorage !== 'undefined') {
      const storageKey = params.localStorageKey || `nagah_${params.collection}`;
      try {
        const raw = localStorage.getItem(storageKey);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            clientLocalCandidate = parsed.find(
              (item: any) =>
                item &&
                (String(item.code || item.serialNumber || item.receiptNumber || item.id || '')
                  .trim()
                  .toUpperCase() === cleanCode)
            );
          }
        }
      } catch {}
    }

    // Layers 1 -> 2 -> 3 -> 4 via server multi-layer resolver (Local Disk DB -> Lab LAN -> Firebase -> Google Drive Archive)
    try {
      const qs = new URLSearchParams({
        collection: params.collection,
        code: params.code,
        ...(params.lanServerUrl ? { lanUrl: params.lanServerUrl } : {}),
        ...(params.checkFreshness ? { checkFreshness: 'true' } : {})
      });
      const res = await request<{
        success: boolean;
        found: boolean;
        source?: string;
        record?: T;
      }>(`/sync/resolve-entity?${qs.toString()}`);

      if (res?.found && res.record) {
        if (clientLocalCandidate) {
          const localTs = Date.parse(String(clientLocalCandidate.updatedAt || '')) || 0;
          const remoteTs = Date.parse(String((res.record as any).updatedAt || '')) || 0;
          if (localTs > remoteTs) {
            return { found: true, source: 'client_local_store', record: clientLocalCandidate as T };
          }
        }
        return { found: true, source: res.source, record: res.record };
      }
    } catch {
      // Fall back to client local store if offline
    }

    if (clientLocalCandidate) {
      return { found: true, source: 'client_local_store', record: clientLocalCandidate as T };
    }
    return { found: false };
  }
};


