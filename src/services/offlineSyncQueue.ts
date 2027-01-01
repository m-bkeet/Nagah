// Idempotent Offline Outbox Sync Queue for Nagah M-S Training & Consulting
// Event-driven only (window 'online' + manual flush). ZERO background polling timers
// to prevent any Firestore quota spikes or Rate Exceeded errors.

export type OutboxStatus = 'local_only' | 'pending' | 'syncing' | 'uploading' | 'synced' | 'failed' | 'conflict';
export type SyncOrigin = 'LOCAL' | 'CLOUD' | 'HOME' | 'LAB';

export interface OutboxItem {
  id: string;
  operationId: string;
  idempotencyKey: string;
  userId?: string;
  deviceId?: string;
  branchId?: string;
  entityType: string;
  origin: SyncOrigin;
  endpoint: string;
  method: string;
  body: any;
  entity?: string;
  status: OutboxStatus;
  syncStatus: OutboxStatus;
  attempts: number;
  retryCount: number;
  maxAttempts: number;
  nextRetryAt: number;
  lastError?: string;
  errorDetails?: string;
  createdAt: string;
  updatedAt: string;
}

export interface OutboxSummary {
  pending: number;
  syncing: number;
  failed: number;
  conflicts: number;
  totalActive: number;
  lastFlushedAt: string | null;
}

const QUEUE_KEY = 'nagah_offline_sync_queue';
const LAST_FLUSH_KEY = 'nagah_offline_sync_last_flush';
const DEFAULT_MAX_ATTEMPTS = 8;
const MAX_BACKOFF_MS = 10 * 60 * 1000; // 10 minutes cap

type OutboxListener = (summary: OutboxSummary, items: OutboxItem[]) => void;

const listeners = new Set<OutboxListener>();
let isFlushing = false;
let onlineListenerAttached = false;
let autoFlushTimer: ReturnType<typeof setTimeout> | null = null;
const STALE_FAILED_MS = 48 * 60 * 60 * 1000;

function getStoredAuthToken(): string {
  try {
    if (typeof sessionStorage !== 'undefined') {
      const sTok = sessionStorage.getItem('success_v7_token') || sessionStorage.getItem('token') || '';
      if (sTok) return sTok;
    }
    if (typeof localStorage !== 'undefined') {
      return (
        localStorage.getItem('success_v7_token') ||
        localStorage.getItem('nagah_auth_token') ||
        localStorage.getItem('token') ||
        ''
      );
    }
  } catch {}
  return '';
}

function isUnrecoverableStaleItem(item: OutboxItem, nowMs = Date.now()): boolean {
  if (item.status !== 'failed') return false;
  const err = String(item.lastError || '').toLowerCase();
  if (/\b(404|410)\b/.test(err) || err.includes('not found')) return true;
  const updatedMs = Date.parse(item.updatedAt || item.createdAt || '');
  if (Number.isFinite(updatedMs) && nowMs - updatedMs > STALE_FAILED_MS) return true;
  return false;
}

function scheduleAutoFlush(delayMs = 1200) {
  if (typeof window === 'undefined') return;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
  if (autoFlushTimer) clearTimeout(autoFlushTimer);
  autoFlushTimer = setTimeout(() => {
    autoFlushTimer = null;
    offlineSyncQueue.flushOutbox().catch(() => {});
  }, delayMs);
}

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function stableHash(input: string): string {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
}

export function buildIdempotencyKey(endpoint: string, method: string, body: any): string {
  if (body && typeof body === 'object') {
    const explicit = body.operationId || body.idempotencyKey || body.clientRequestId || body.receiptNumber;
    if (explicit) {
      return `${method.toUpperCase()}:${endpoint}:${String(explicit)}`;
    }
  }
  const serialized = (() => {
    try {
      return JSON.stringify(body ?? {});
    } catch {
      return String(Date.now());
    }
  })();
  return `${method.toUpperCase()}:${endpoint}:${stableHash(serialized)}`;
}

function inferEntity(endpoint: string): string {
  const clean = String(endpoint || '').toLowerCase();
  if (clean.includes('/payments') || clean.includes('/finance')) return 'payment';
  if (clean.includes('/expenses')) return 'expense';
  if (clean.includes('/trainees')) return 'trainee';
  if (clean.includes('/attendance')) return 'attendance';
  if (clean.includes('/grades') || clean.includes('/exam')) return 'grade';
  if (clean.includes('/points')) return 'points';
  if (clean.includes('/homework')) return 'homework';
  return 'operation';
}

function normalizeQueue(rawList: any[]): OutboxItem[] {
  if (!Array.isArray(rawList)) return [];
  const nowIso = new Date().toISOString();
  const validStatuses: OutboxStatus[] = ['local_only', 'pending', 'syncing', 'uploading', 'synced', 'failed', 'conflict'];
  return rawList
    .filter((item) => item && typeof item === 'object' && item.endpoint)
    .map((item) => {
      const id = String(item.id || item.operationId || `op-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`);
      const status = (validStatuses.includes(item.status) ? item.status : 'pending') as OutboxStatus;
      const attempts = Number.isFinite(Number(item.attempts ?? item.retryCount)) ? Number(item.attempts ?? item.retryCount) : 0;
      const entityType = String(item.entityType || item.entity || inferEntity(item.endpoint));
      return {
        id,
        operationId: String(item.operationId || id),
        idempotencyKey: String(
          item.idempotencyKey || buildIdempotencyKey(item.endpoint, item.method || 'POST', item.body)
        ),
        userId: item.userId ? String(item.userId) : undefined,
        deviceId: item.deviceId ? String(item.deviceId) : undefined,
        branchId: item.branchId ? String(item.branchId) : undefined,
        entityType,
        origin: (['LOCAL', 'CLOUD', 'HOME', 'LAB'].includes(item.origin) ? item.origin : 'CLOUD') as SyncOrigin,
        endpoint: String(item.endpoint),
        method: String(item.method || 'POST').toUpperCase(),
        body: item.body ?? {},
        entity: entityType,
        status,
        syncStatus: status,
        attempts,
        retryCount: attempts,
        maxAttempts: Number.isFinite(Number(item.maxAttempts))
          ? Number(item.maxAttempts)
          : DEFAULT_MAX_ATTEMPTS,
        nextRetryAt: Number.isFinite(Number(item.nextRetryAt)) ? Number(item.nextRetryAt) : 0,
        lastError: item.lastError ? String(item.lastError) : undefined,
        errorDetails: item.errorDetails ? String(item.errorDetails) : (item.lastError ? String(item.lastError) : undefined),
        createdAt: String(item.createdAt || nowIso),
        updatedAt: String(item.updatedAt || item.createdAt || nowIso)
      };
    });
}

function saveQueue(items: OutboxItem[]) {
  if (typeof localStorage === 'undefined') return;
  try {
    // Keep only non-synced items in persistent storage to avoid unbounded growth
    const active = items.filter((item) => item.status !== 'synced');
    localStorage.setItem(QUEUE_KEY, JSON.stringify(active));
  } catch {}
  notifyListeners();
}

function computeSummary(items: OutboxItem[]): OutboxSummary {
  let pending = 0;
  let syncing = 0;
  let failed = 0;
  let conflicts = 0;
  for (const item of items) {
    if (item.status === 'pending' || item.status === 'local_only') pending++;
    else if (item.status === 'syncing' || item.status === 'uploading') syncing++;
    else if (item.status === 'failed') failed++;
    else if (item.status === 'conflict') conflicts++;
  }
  const lastFlushedAt =
    typeof localStorage !== 'undefined' ? localStorage.getItem(LAST_FLUSH_KEY) : null;
  return {
    pending,
    syncing,
    failed,
    conflicts,
    totalActive: pending + syncing + failed + conflicts,
    lastFlushedAt
  };
}

function notifyListeners() {
  if (listeners.size === 0) return;
  const items = offlineSyncQueue.getQueue();
  const summary = computeSummary(items);
  listeners.forEach((fn) => {
    try {
      fn(summary, items);
    } catch {}
  });
}

function computeBackoffMs(attempts: number): number {
  const base = 5000 * Math.pow(2, Math.max(0, attempts - 1));
  const jitter = Math.floor(Math.random() * 1000);
  return Math.min(MAX_BACKOFF_MS, base + jitter);
}

function attachOnlineFlushListener() {
  if (onlineListenerAttached || typeof window === 'undefined') return;
  onlineListenerAttached = true;
  window.addEventListener('online', () => {
    offlineSyncQueue.flushOutbox().catch(() => {});
  });
}

// Auto-attach on browser startup: prune unrecoverable stale failures and flush queued items automatically
if (typeof window !== 'undefined') {
  attachOnlineFlushListener();
  setTimeout(() => {
    try {
      offlineSyncQueue.pruneStaleFailed();
      if (navigator.onLine) {
        const hasAuthToken = Boolean(getStoredAuthToken());
        const q = offlineSyncQueue.getQueue();
        const shouldFlush = q.some(
          (i) => i.status === 'pending' || (hasAuthToken && i.status === 'failed' && /401|unauthor|token|auth/i.test(String(i.lastError || '')))
        );
        if (shouldFlush) {
          offlineSyncQueue.flushOutbox(undefined, { forceRetryAuthFailed: hasAuthToken }).catch(() => {});
        }
      }
    } catch {}
  }, 2000);
}

export const offlineSyncQueue = {
  getQueue(): OutboxItem[] {
    attachOnlineFlushListener();
    if (typeof localStorage === 'undefined') return [];
    const parsed = safeParse<any[]>(localStorage.getItem(QUEUE_KEY), []);
    return normalizeQueue(parsed);
  },

  getSummary(): OutboxSummary {
    return computeSummary(this.getQueue());
  },

  subscribe(listener: OutboxListener): () => void {
    attachOnlineFlushListener();
    listeners.add(listener);
    const items = this.getQueue();
    listener(computeSummary(items), items);
    return () => {
      listeners.delete(listener);
    };
  },

  enqueue(
    endpoint: string,
    method: string,
    body: any,
    options?: {
      idempotencyKey?: string;
      entity?: string;
      entityType?: string;
      maxAttempts?: number;
      userId?: string;
      deviceId?: string;
      branchId?: string;
      origin?: SyncOrigin;
    }
  ): OutboxItem {
    attachOnlineFlushListener();
    const queue = this.getQueue();
    const upperMethod = String(method || 'POST').toUpperCase();
    const idempotencyKey =
      options?.idempotencyKey || buildIdempotencyKey(endpoint, upperMethod, body);
    const nowIso = new Date().toISOString();
    const entityType = options?.entityType || options?.entity || inferEntity(endpoint);

    // Deduplicate: if an active item with the same idempotencyKey already exists, update it
    const existingIdx = queue.findIndex(
      (item) => item.idempotencyKey === idempotencyKey && item.status !== 'synced'
    );
    if (existingIdx >= 0) {
      const updated: OutboxItem = {
        ...queue[existingIdx],
        body,
        status: 'pending',
        syncStatus: 'pending',
        nextRetryAt: 0,
        updatedAt: nowIso
      };
      queue[existingIdx] = updated;
      saveQueue(queue);
      return updated;
    }

    const opId = `op-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const created: OutboxItem = {
      id: opId,
      operationId: opId,
      idempotencyKey,
      userId: options?.userId,
      deviceId: options?.deviceId,
      branchId: options?.branchId,
      entityType,
      origin: options?.origin || 'CLOUD',
      endpoint,
      method: upperMethod,
      body: body ?? {},
      entity: entityType,
      status: 'pending',
      syncStatus: 'pending',
      attempts: 0,
      retryCount: 0,
      maxAttempts: options?.maxAttempts || DEFAULT_MAX_ATTEMPTS,
      nextRetryAt: 0,
      createdAt: nowIso,
      updatedAt: nowIso
    };
    queue.push(created);
    saveQueue(queue);
    scheduleAutoFlush(1200);
    return created;
  },

  removeItem(id: string) {
    const queue = this.getQueue().filter((item) => item.id !== id);
    saveQueue(queue);
  },

  retryFailed() {
    const nowIso = new Date().toISOString();
    const queue = this.getQueue().map((item) =>
      item.status === 'failed'
        ? {
            ...item,
            status: 'pending' as OutboxStatus,
            attempts: 0,
            nextRetryAt: 0,
            lastError: undefined,
            updatedAt: nowIso
          }
        : item
    );
    saveQueue(queue);
  },

  pruneStaleFailed(): number {
    const queue = this.getQueue();
    const nowMs = Date.now();
    const kept = queue.filter((item) => !isUnrecoverableStaleItem(item, nowMs));
    const removed = queue.length - kept.length;
    if (removed > 0) saveQueue(kept);
    return removed;
  },

  clearFailed(): number {
    const queue = this.getQueue();
    const kept = queue.filter((item) => item.status !== 'failed' && item.status !== 'conflict');
    const removed = queue.length - kept.length;
    if (removed > 0) saveQueue(kept);
    return removed;
  },

  clearQueue() {
    if (typeof localStorage === 'undefined') return;
    try {
      localStorage.removeItem(QUEUE_KEY);
    } catch {}
    notifyListeners();
  },

  async flushOutbox(
    customFetcher?: (endpoint: string, init: RequestInit) => Promise<{ ok: boolean; status: number; statusText?: string; errorText?: string }>,
    options?: { forceRetryAll?: boolean; forceRetryAuthFailed?: boolean; apiBase?: string }
  ): Promise<{ synced: number; failed: number; remaining: number }> {
    if (isFlushing) {
      const current = this.getQueue();
      return { synced: 0, failed: 0, remaining: current.length };
    }
    if (typeof navigator !== 'undefined' && navigator.onLine === false && !customFetcher) {
      const current = this.getQueue();
      return { synced: 0, failed: 0, remaining: current.length };
    }

    isFlushing = true;
    let syncedCount = 0;
    let failedCount = 0;

    try {
      const rawQueue = this.getQueue();
      const now = Date.now();
      // Drop permanently unrecoverable 404/410 or >48h stale failures before retrying
      const queue = rawQueue.filter((item) => !isUnrecoverableStaleItem(item, now));
      const apiBase = options?.apiBase ?? '/api';
      const token = getStoredAuthToken();

      for (let i = 0; i < queue.length; i++) {
        const item = queue[i];
        if (item.status === 'synced' || item.status === 'conflict') continue;
        const isAuthFailure =
          item.status === 'failed' && /401|unauthor|token|auth/i.test(String(item.lastError || ''));
        const forceThis = Boolean(options?.forceRetryAll || (options?.forceRetryAuthFailed && isAuthFailure && token));
        if (!forceThis && item.nextRetryAt > now) continue;
        if (item.attempts >= item.maxAttempts && !forceThis) {
          item.status = 'failed';
          item.syncStatus = 'failed';
          continue;
        }
        if (isAuthFailure && !token && !customFetcher) {
          // Wait until user signs in rather than hammering 401 failures
          item.status = 'pending';
          item.syncStatus = 'pending';
          continue;
        }

        item.status = item.entityType === 'submission' ? 'uploading' : 'syncing';
        item.syncStatus = item.status;
        item.updatedAt = new Date().toISOString();
        saveQueue(queue);

        const targetUrl = item.endpoint.startsWith('http') || item.endpoint.startsWith('/api')
          ? item.endpoint
          : `${apiBase}${item.endpoint.startsWith('/') ? '' : '/'}${item.endpoint}`;

        const headers: Record<string, string> = {
          'Content-Type': 'application/json',
          'X-Idempotency-Key': item.idempotencyKey
        };
        if (token) {
          headers['Authorization'] = `Bearer ${token}`;
        }

        const init: RequestInit = {
          method: item.method,
          headers,
          body: item.method === 'GET' || item.method === 'HEAD' ? undefined : JSON.stringify(item.body ?? {})
        };

        try {
          const res = customFetcher
            ? await customFetcher(targetUrl, init)
            : await fetch(targetUrl, init).then(async (r) => ({
                ok: r.ok,
                status: r.status,
                statusText: r.statusText,
                errorText: r.ok ? '' : await r.text().catch(() => r.statusText)
              }));

          const isRealConflict = res.status === 409 && (res.errorText || '').includes('conflict');
          if (isRealConflict) {
            item.status = 'conflict';
            item.syncStatus = 'conflict';
            item.lastError = res.errorText || 'تعارض بيانات يتطلب مراجعة يدوية';
            item.errorDetails = item.lastError;
            item.updatedAt = new Date().toISOString();
            failedCount++;
          } else if (res.ok || res.status === 409) {
            // 409 without real data conflict means idempotencyKey already applied cleanly
            item.status = 'synced';
            item.syncStatus = 'synced';
            item.lastError = undefined;
            item.errorDetails = undefined;
            item.updatedAt = new Date().toISOString();
            syncedCount++;
          } else {
            // Auto-drop dead 404/410 targets since retrying can never succeed
            if (res.status === 404 || res.status === 410) {
              item.status = 'synced';
              item.syncStatus = 'synced';
              item.lastError = undefined;
              item.errorDetails = undefined;
              continue;
            }
            // If 401 and no token is present, keep pending until authenticated
            if (res.status === 401 && !token) {
              item.status = 'pending';
              item.syncStatus = 'pending';
              item.lastError = 'بانتظار تسجيل الدخول';
              item.errorDetails = item.lastError;
              continue;
            }
            item.attempts += 1;
            item.retryCount = item.attempts;
            const permanentClientError = res.status >= 400 && res.status < 500 && res.status !== 408 && res.status !== 429;
            item.status = permanentClientError || item.attempts >= item.maxAttempts ? 'failed' : 'pending';
            item.syncStatus = item.status;
            item.nextRetryAt = Date.now() + computeBackoffMs(item.attempts);
            item.lastError = res.errorText || `HTTP ${res.status} ${res.statusText || ''}`.trim();
            item.errorDetails = item.lastError;
            item.updatedAt = new Date().toISOString();
            failedCount++;
            if (res.status === 429) {
              break;
            }
          }
        } catch (err: any) {
          item.attempts += 1;
          item.retryCount = item.attempts;
          item.status = item.attempts >= item.maxAttempts ? 'failed' : 'pending';
          item.syncStatus = item.status;
          item.nextRetryAt = Date.now() + computeBackoffMs(item.attempts);
          item.lastError = err?.message || 'تعذر الاتصال بالخادم';
          item.errorDetails = item.lastError;
          item.updatedAt = new Date().toISOString();
          failedCount++;
          break;
        }
      }

      if (typeof localStorage !== 'undefined') {
        try {
          localStorage.setItem(LAST_FLUSH_KEY, new Date().toISOString());
        } catch {}
      }
      saveQueue(queue);
      const remaining = this.getQueue().length;
      return { synced: syncedCount, failed: failedCount, remaining };
    } finally {
      isFlushing = false;
      notifyListeners();
    }
  }
};
