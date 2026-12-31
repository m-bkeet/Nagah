import { api } from './api';

const DB_NAME = 'NagahCourseVaultDB';
const DB_VERSION = 1;
const STORE_NAME = 'vault_kv';

const CONSENT_KEY = 'nagah_local_vault_consent_v1';
const OUTBOX_KEY = 'nagah_session_outbox_v1';
const LAST_SYNC_TS_KEY = 'nagah_last_remote_sync_ts_v1';
const DISMISSED_SYNC_TS_KEY = 'nagah_dismissed_remote_sync_ts';
const SNOOZE_UNTIL_KEY = 'nagah_remote_sync_snooze_until';
const BUNDLE_PREFIX = 'nagah_group_bundle_';

export interface OutboxOp {
  opId: string;
  coalesceKey?: string;
  kind: 'attendance_batch' | 'session_grades_batch' | 'points_award';
  groupId?: string;
  payload: any;
  createdAt: number;
}

export interface NetworkContextState {
  isCenterLan: boolean;
  mode: 'lan' | 'remote';
  isVercel: boolean;
  clientIp?: string;
  host?: string;
  serverLanIps?: string[];
  primaryCenterIp?: string;
  checkedAt: number;
}

let idbPromise: Promise<IDBDatabase | null> | null = null;
let cachedNetworkCtx: NetworkContextState | null = null;
let lifecycleAttached = false;
let flushingInFlight: Promise<boolean> | null = null;

function openVaultDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || typeof indexedDB === 'undefined') {
    return Promise.resolve(null);
  }
  if (idbPromise) return idbPromise;

  idbPromise = new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        try {
          const db = req.result;
          if (!db.objectStoreNames.contains(STORE_NAME)) {
            db.createObjectStore(STORE_NAME);
          }
        } catch {}
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return idbPromise;
}

async function kvGet<T>(key: string, fallback: T): Promise<T> {
  const db = await openVaultDb();
  if (db) {
    try {
      const val = await new Promise<T | undefined>((resolve) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const req = store.get(key);
        req.onsuccess = () => resolve(req.result as T | undefined);
        req.onerror = () => resolve(undefined);
      });
      if (val !== undefined) return val;
    } catch {}
  }
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

async function kvSet<T>(key: string, value: T): Promise<void> {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
  const db = await openVaultDb();
  if (db) {
    try {
      await new Promise<void>((resolve) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        store.put(value, key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
    } catch {}
  }
}

function getSyncOutboxFallback(): OutboxOp[] {
  try {
    const raw = localStorage.getItem(OUTBOX_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function getActiveAuthToken(): string | null {
  if (typeof window === 'undefined') return null;
  return (
    sessionStorage.getItem('success_v7_token') ||
    localStorage.getItem('success_v7_token') ||
    localStorage.getItem('token') ||
    sessionStorage.getItem('nagah_trainer_portal_token') ||
    localStorage.getItem('nagah_trainer_portal_token') ||
    null
  );
}

function emitVaultStatusChanged() {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent('nagah_vault_status_changed'));
}

export function getVaultConsentStatus(): { accepted: boolean; decidedAt?: number } | null {
  try {
    const raw = localStorage.getItem(CONSENT_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function hasVaultConsent(): boolean {
  return Boolean(getVaultConsentStatus()?.accepted);
}

export async function saveVaultConsent(accepted: boolean): Promise<void> {
  const payload = { accepted, decidedAt: Date.now() };
  try {
    localStorage.setItem(CONSENT_KEY, JSON.stringify(payload));
  } catch {}
  try {
    if (!accepted) sessionStorage.setItem('nagah_vault_consent_later', '1');
    else sessionStorage.removeItem('nagah_vault_consent_later');
  } catch {}
  emitVaultStatusChanged();
  // Non-blocking IndexedDB mirror so UI never hangs if IDB is slow/blocked in WebView2
  kvSet(CONSENT_KEY, payload).catch(() => {});
  if (accepted && typeof navigator !== 'undefined' && navigator.storage?.persist) {
    navigator.storage.persist().catch(() => {});
  }
}

export async function detectNetworkContext(force = false): Promise<NetworkContextState> {
  const now = Date.now();
  if (!force && cachedNetworkCtx && now - cachedNetworkCtx.checkedAt < 60000) {
    return cachedNetworkCtx;
  }
  try {
    const res = await api.getNetworkContext();
    cachedNetworkCtx = {
      isCenterLan: Boolean(res?.isCenterLan),
      mode: res?.mode === 'lan' ? 'lan' : 'remote',
      isVercel: Boolean(res?.isVercel),
      clientIp: res?.clientIp,
      host: res?.host,
      serverLanIps: res?.serverLanIps || [],
      primaryCenterIp: res?.primaryCenterIp,
      checkedAt: now
    };
  } catch {
    const host = typeof window !== 'undefined' ? window.location.hostname.toLowerCase() : '';
    const isVercel = /(^|\.)Cloud\.app$/i.test(host);
    const isLocal = host === 'localhost' || host === '127.0.0.1' || /^192\.168\.|^10\./.test(host);
    cachedNetworkCtx = {
      isCenterLan: !isVercel && isLocal,
      mode: !isVercel && isLocal ? 'lan' : 'remote',
      isVercel,
      host,
      checkedAt: now
    };
  }
  return cachedNetworkCtx;
}

export async function getLocalGroupBundle(groupId: string): Promise<any | null> {
  if (!groupId) return null;
  return kvGet<any | null>(`${BUNDLE_PREFIX}${groupId}`, null);
}

export async function saveLocalGroupBundle(groupId: string, bundle: any): Promise<void> {
  if (!groupId || !bundle) return;
  await kvSet(`${BUNDLE_PREFIX}${groupId}`, bundle);
}

export async function syncGroupBundleFromServer(groupId: string): Promise<any | null> {
  if (!groupId) return null;
  const cached = await getLocalGroupBundle(groupId);
  const since = Number(cached?.version || 0) || 0;
  try {
    const res = await api.getGroupBundle(groupId, since);
    if (res?.success && res.bundle) {
      const incoming = res.bundle;
      if (!cached || !since) {
        await saveLocalGroupBundle(groupId, incoming);
        return incoming;
      }
      const mergeById = (base: any[] = [], delta: any[] = []) => {
        const map = new Map<string, any>();
        for (const item of base) if (item?.id) map.set(String(item.id), item);
        for (const item of delta) if (item?.id) map.set(String(item.id), item);
        return Array.from(map.values());
      };
      const merged = {
        ...cached,
        ...incoming,
        trainees: mergeById(cached.trainees, incoming.trainees),
        attendance: mergeById(cached.attendance, incoming.attendance),
        sessionGrades: mergeById(cached.sessionGrades, incoming.sessionGrades),
        pointTransactions: mergeById(cached.pointTransactions, incoming.pointTransactions),
        payments: mergeById(cached.payments, incoming.payments),
        certificates: mergeById(cached.certificates, incoming.certificates),
        exams: mergeById(cached.exams, incoming.exams)
      };
      await saveLocalGroupBundle(groupId, merged);
      return merged;
    }
  } catch {}
  return cached;
}

export async function getOutboxOperations(): Promise<OutboxOp[]> {
  const list = await kvGet<OutboxOp[]>(OUTBOX_KEY, []);
  return Array.isArray(list) ? list : getSyncOutboxFallback();
}

export function getPendingOutboxCountSync(): number {
  return getSyncOutboxFallback().length;
}

export async function enqueueSessionOperation(op: Omit<OutboxOp, 'opId' | 'createdAt'> & { opId?: string }): Promise<OutboxOp> {
  const current = await getOutboxOperations();
  const nextOp: OutboxOp = {
    opId: op.opId || `op_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    coalesceKey: op.coalesceKey,
    kind: op.kind,
    groupId: op.groupId,
    payload: op.payload,
    createdAt: Date.now()
  };

  let updated: OutboxOp[];
  if (nextOp.coalesceKey) {
    updated = current.filter((item) => item.coalesceKey !== nextOp.coalesceKey);
    updated.push(nextOp);
  } else {
    updated = [...current, nextOp];
  }

  await kvSet(OUTBOX_KEY, updated);
  emitVaultStatusChanged();
  return nextOp;
}

export async function flushSessionOutbox(options?: {
  useBeacon?: boolean;
  flushCloudNow?: boolean;
}): Promise<{ ok: boolean; flushedCount: number }> {
  if (flushingInFlight && !options?.useBeacon) {
    const ok = await flushingInFlight;
    return { ok, flushedCount: 0 };
  }

  const queue = options?.useBeacon ? getSyncOutboxFallback() : await getOutboxOperations();
  if (!queue.length) {
    return { ok: true, flushedCount: 0 };
  }

  const token = getActiveAuthToken();
  if (!token) {
    return { ok: false, flushedCount: 0 };
  }

  // SendBeacon path when browser tab closes or refreshes
  if (options?.useBeacon && typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
    try {
      const payload = JSON.stringify({
        operations: queue,
        flushNow: true,
        token
      });
      const blob = new Blob([payload], { type: 'application/json' });
      const sent = navigator.sendBeacon('/api/sync/session-outbox', blob);
      if (sent) {
        await kvSet(OUTBOX_KEY, []);
        emitVaultStatusChanged();
        return { ok: true, flushedCount: queue.length };
      }
    } catch {}
  }

  const runner = (async (): Promise<boolean> => {
    try {
      const net = await detectNetworkContext(false);
      const res = await api.syncSessionOutbox(
        {
          operations: queue,
          flushNow: options?.flushCloudNow ?? (net.isCenterLan || !net.isVercel),
          token
        },
        { keepalive: Boolean(options?.useBeacon) }
      );
      if (res?.success) {
        const doneSet = new Set([...(res.processedOpIds || []), ...(res.skippedOpIds || [])]);
        const latestQueue = await getOutboxOperations();
        const remaining = latestQueue.filter((item) => !doneSet.has(item.opId));
        await kvSet(OUTBOX_KEY, remaining);
        markRemoteSyncSeenNow();
        emitVaultStatusChanged();
        return true;
      }
      return false;
    } catch {
      return false;
    } finally {
      flushingInFlight = null;
    }
  })();

  flushingInFlight = runner;
  const ok = await runner;
  return { ok, flushedCount: ok ? queue.length : 0 };
}

export function markRemoteSyncSeenNow(ts = Date.now()) {
  try {
    const safeTs = Math.max(Number(ts) || Date.now(), Number(localStorage.getItem(LAST_SYNC_TS_KEY) || 0) || 0);
    localStorage.setItem(LAST_SYNC_TS_KEY, String(safeTs));
    localStorage.removeItem(SNOOZE_UNTIL_KEY);
  } catch {}
}

export function dismissRemoteUpdateForVersion(ts = Date.now()) {
  try {
    const safeTs = Math.max(Number(ts) || Date.now(), Number(localStorage.getItem(DISMISSED_SYNC_TS_KEY) || 0) || 0);
    localStorage.setItem(DISMISSED_SYNC_TS_KEY, String(safeTs));
    localStorage.setItem(SNOOZE_UNTIL_KEY, String(Date.now() + 2 * 60 * 60 * 1000));
  } catch {}
}

export async function checkRemoteDeltaPromptOnce(): Promise<{
  hasUpdates: boolean;
  lastMetaUpdate: number;
  mode: 'lan' | 'remote';
}> {
  const net = await detectNetworkContext(false);
  if (net.isCenterLan) {
    // Inside Center LAN we auto-sync cleanly without prompting
    return { hasUpdates: false, lastMetaUpdate: 0, mode: 'lan' };
  }
  const token = getActiveAuthToken();
  if (!token) {
    return { hasUpdates: false, lastMetaUpdate: 0, mode: 'remote' };
  }
  try {
    const since = Number(localStorage.getItem(LAST_SYNC_TS_KEY) || 0) || 0;
    if (since === 0) {
      // First visit on a fresh browser/origin: baseline timestamp to now instead of matching historical writes
      markRemoteSyncSeenNow(Date.now());
      return { hasUpdates: false, lastMetaUpdate: 0, mode: 'remote' };
    }
    const snoozeUntil = Number(localStorage.getItem(SNOOZE_UNTIL_KEY) || 0) || 0;
    if (Date.now() < snoozeUntil) {
      return { hasUpdates: false, lastMetaUpdate: 0, mode: 'remote' };
    }
    const dismissedTs = Number(localStorage.getItem(DISMISSED_SYNC_TS_KEY) || 0) || 0;
    const res = await api.checkRemoteSync(since);
    const lastMetaUpdate = Number(res?.lastMetaUpdate || 0);
    const hasNewer = Boolean(res?.hasChangesSince) && lastMetaUpdate > Math.max(since, dismissedTs) + 15000;
    return {
      hasUpdates: hasNewer,
      lastMetaUpdate,
      mode: 'remote'
    };
  } catch {
    return { hasUpdates: false, lastMetaUpdate: 0, mode: 'remote' };
  }
}

export function attachVaultWindowLifecycle(): () => void {
  if (typeof window === 'undefined' || lifecycleAttached) {
    return () => {};
  }
  lifecycleAttached = true;

  const onOnline = () => {
    detectNetworkContext(true)
      .then((ctx) => {
        if (ctx.isCenterLan) {
          return flushSessionOutbox({ flushCloudNow: true });
        }
        return flushSessionOutbox({ flushCloudNow: false });
      })
      .catch(() => {});
  };

  const onPageExit = () => {
    if (getPendingOutboxCountSync() > 0) {
      flushSessionOutbox({ useBeacon: true, flushCloudNow: true }).catch(() => {});
    }
  };

  const onBeforeLogout = () => {
    if (getPendingOutboxCountSync() > 0) {
      flushSessionOutbox({ useBeacon: true, flushCloudNow: true }).catch(() => {});
    }
  };

  window.addEventListener('online', onOnline);
  window.addEventListener('pagehide', onPageExit);
  window.addEventListener('beforeunload', onPageExit);
  window.addEventListener('nagah-before-logout', onBeforeLogout);

  return () => {
    lifecycleAttached = false;
    window.removeEventListener('online', onOnline);
    window.removeEventListener('pagehide', onPageExit);
    window.removeEventListener('beforeunload', onPageExit);
    window.removeEventListener('nagah-before-logout', onBeforeLogout);
  };
}
