/**
 * Smart Quota Security Gateway
 *
 * Client/local-first outbox queue and daily cloud budget manager:
 *  - Buffers mutations & backups safely in localStorage when offline or near daily quota ceiling.
 *  - Reserves configurable headroom (default 20%) so critical live actions never stall.
 *  - Tracks per-student/service daily upload usage estimates.
 *  - Supports automatic Friday catch-up drain of queued non-urgent items.
 */

export interface QuotaGatewayConfig {
  dailyCloudBudgetPct: number;     // e.g. 80% max normal consumption
  reserveBufferPct: number;        // e.g. 20% emergency headroom
  perStudentDailyCapMB: number;    // e.g. 1 MB soft cap per student/day
  fridayCatchupEnabled: boolean;   // Drain backlog automatically on Fridays
  autoDrainEnabled: boolean;       // Drain safely when online & under budget
}

export interface QuotaOutboxItem {
  id: string;
  endpoint: string;
  method: 'POST' | 'PUT' | 'PATCH';
  payload: unknown;
  domain: 'finance' | 'exams' | 'results' | 'backup' | 'student' | 'general';
  priority: 'high' | 'normal' | 'low';
  studentCode?: string;
  bytesEstimate: number;
  createdAt: string;
  attempts: number;
  status: 'pending' | 'synced' | 'failed';
  lastError?: string;
}

export interface QuotaOutboxSummary {
  pendingCount: number;
  highPriorityPending: number;
  syncedCount: number;
  failedCount: number;
  totalPendingKB: number;
  isFridayCatchupDay: boolean;
  todayUsageBytes: number;
  lastDrainAt: string | null;
}

const CONFIG_KEY = 'nagah_quota_gateway_config_v1';
const OUTBOX_KEY = 'nagah_quota_outbox_v1';
const META_KEY = 'nagah_quota_gateway_meta_v1';

const DEFAULT_CONFIG: QuotaGatewayConfig = {
  dailyCloudBudgetPct: 85,
  reserveBufferPct: 15,
  perStudentDailyCapMB: 0.75,
  fridayCatchupEnabled: true,
  autoDrainEnabled: true
};

function todayKey(): string {
  try {
    return new Date().toISOString().slice(0, 10);
  } catch {
    return 'unknown-day';
  }
}

function isCairoCatchupWindow(): boolean {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Africa/Cairo',
      weekday: 'short',
      hour: '2-digit',
      hour12: false
    }).formatToParts(new Date());
    const weekday = parts.find((p) => p.type === 'weekday')?.value || '';
    const hour = Number(parts.find((p) => p.type === 'hour')?.value || 0) % 24;
    // Full day Friday catch-up OR End-of-Day quiet hours (11:00 PM - 07:59 AM Cairo)
    return weekday === 'Fri' || hour >= 23 || hour < 8;
  } catch {
    return new Date().getDay() === 5;
  }
}

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage limits safely
  }
}

export function getQuotaGatewayConfig(): QuotaGatewayConfig {
  const saved = readJson<Partial<QuotaGatewayConfig>>(CONFIG_KEY, {});
  const rawBudget = Number(saved.dailyCloudBudgetPct);
  const dailyCloudBudgetPct = Number.isFinite(rawBudget)
    ? Math.min(95, Math.max(30, Math.round(rawBudget)))
    : DEFAULT_CONFIG.dailyCloudBudgetPct;
  const reserveBufferPct = Math.max(5, Math.min(70, 100 - dailyCloudBudgetPct));
  const rawCap = Number(saved.perStudentDailyCapMB);
  const perStudentDailyCapMB = Number.isFinite(rawCap)
    ? Math.min(25, Math.max(0.25, rawCap))
    : DEFAULT_CONFIG.perStudentDailyCapMB;

  return {
    dailyCloudBudgetPct,
    reserveBufferPct,
    perStudentDailyCapMB,
    fridayCatchupEnabled:
      typeof saved.fridayCatchupEnabled === 'boolean'
        ? saved.fridayCatchupEnabled
        : DEFAULT_CONFIG.fridayCatchupEnabled,
    autoDrainEnabled:
      typeof saved.autoDrainEnabled === 'boolean'
        ? saved.autoDrainEnabled
        : DEFAULT_CONFIG.autoDrainEnabled
  };
}

export function saveQuotaGatewayConfig(patch: Partial<QuotaGatewayConfig>): QuotaGatewayConfig {
  const current = getQuotaGatewayConfig();
  const nextBudget =
    patch.dailyCloudBudgetPct !== undefined
      ? Math.min(95, Math.max(30, Math.round(Number(patch.dailyCloudBudgetPct) || 80)))
      : current.dailyCloudBudgetPct;
  const next: QuotaGatewayConfig = {
    ...current,
    ...patch,
    dailyCloudBudgetPct: nextBudget,
    reserveBufferPct: Math.max(5, 100 - nextBudget)
  };
  writeJson(CONFIG_KEY, next);
  return next;
}

function readOutbox(): QuotaOutboxItem[] {
  const items = readJson<QuotaOutboxItem[]>(OUTBOX_KEY, []);
  return Array.isArray(items) ? items : [];
}

function writeOutbox(items: QuotaOutboxItem[]): void {
  writeJson(OUTBOX_KEY, items.slice(-150));
}

function readMeta(): { dayKey: string; todayUsageBytes: number; perStudentBytes: Record<string, number>; lastDrainAt: string | null } {
  const today = todayKey();
  const saved = readJson<any>(META_KEY, null);
  if (!saved || saved.dayKey !== today) {
    return { dayKey: today, todayUsageBytes: 0, perStudentBytes: {}, lastDrainAt: saved?.lastDrainAt || null };
  }
  return {
    dayKey: today,
    todayUsageBytes: Number(saved.todayUsageBytes) || 0,
    perStudentBytes: saved.perStudentBytes && typeof saved.perStudentBytes === 'object' ? saved.perStudentBytes : {},
    lastDrainAt: saved.lastDrainAt || null
  };
}

export function enqueueQuotaItem(params: {
  endpoint: string;
  method?: 'POST' | 'PUT' | 'PATCH';
  payload: unknown;
  domain?: QuotaOutboxItem['domain'];
  priority?: QuotaOutboxItem['priority'];
  studentCode?: string;
}): QuotaOutboxItem {
  let bytesEstimate = 256;
  try {
    bytesEstimate = new TextEncoder().encode(JSON.stringify(params.payload || {})).byteLength;
  } catch {}
  const item: QuotaOutboxItem = {
    id: `qgw-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    endpoint: params.endpoint,
    method: params.method || 'POST',
    payload: params.payload,
    domain: params.domain || 'general',
    priority: params.priority || 'normal',
    studentCode: params.studentCode,
    bytesEstimate,
    createdAt: new Date().toISOString(),
    attempts: 0,
    status: 'pending'
  };
  const outbox = readOutbox();
  outbox.push(item);
  writeOutbox(outbox);
  return item;
}

export function getQuotaOutboxSummary(): QuotaOutboxSummary {
  const items = readOutbox();
  const meta = readMeta();
  const pending = items.filter((i) => i.status === 'pending');
  const totalBytes = pending.reduce((sum, i) => sum + (Number(i.bytesEstimate) || 0), 0);
  return {
    pendingCount: pending.length,
    highPriorityPending: pending.filter((i) => i.priority === 'high').length,
    syncedCount: items.filter((i) => i.status === 'synced').length,
    failedCount: items.filter((i) => i.status === 'failed').length,
    totalPendingKB: Math.round((totalBytes / 1024) * 10) / 10,
    isFridayCatchupDay: isCairoCatchupWindow(),
    todayUsageBytes: meta.todayUsageBytes,
    lastDrainAt: meta.lastDrainAt
  };
}

export function clearSyncedOutbox(): number {
  const items = readOutbox();
  const kept = items.filter((i) => i.status !== 'synced');
  const removed = items.length - kept.length;
  writeOutbox(kept);
  return removed;
}

/**
 * Throttled safe flush of the local outbox respecting daily budget,
 * emergency reserve headroom, per-student daily soft cap, and Friday catch-up.
 */
export async function drainQuotaOutbox(
  headers: Record<string, string>,
  options?: { force?: boolean; currentUsagePct?: number; maxBatch?: number }
): Promise<{ flushed: number; remaining: number; skippedReason?: string }> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return { flushed: 0, remaining: getQuotaOutboxSummary().pendingCount, skippedReason: 'offline' };
  }
  const config = getQuotaGatewayConfig();
  const fridayBoost = config.fridayCatchupEnabled && isCairoCatchupWindow();
  const usagePct = Number(options?.currentUsagePct ?? 0);
  const ceiling = fridayBoost ? Math.min(95, config.dailyCloudBudgetPct + 10) : config.dailyCloudBudgetPct;

  if (!options?.force && usagePct >= ceiling) {
    return {
      flushed: 0,
      remaining: getQuotaOutboxSummary().pendingCount,
      skippedReason: `reserve_protected_${config.reserveBufferPct}%`
    };
  }

  const items = readOutbox();
  const meta = readMeta();
  const maxBatch = options?.maxBatch ?? (fridayBoost ? 15 : 8);
  const perStudentCapBytes = config.perStudentDailyCapMB * 1024 * 1024;

  // Priority order: high -> normal -> low
  const priorityRank = (p: QuotaOutboxItem['priority']) => (p === 'high' ? 0 : p === 'normal' ? 1 : 2);
  const pendingSorted = items
    .filter((i) => i.status === 'pending')
    .sort((a, b) => priorityRank(a.priority) - priorityRank(b.priority));

  let flushed = 0;
  for (const item of pendingSorted.slice(0, maxBatch)) {
    // Respect per-student daily soft cap unless forced or high priority
    if (!options?.force && item.priority !== 'high' && item.studentCode) {
      const usedByStudent = meta.perStudentBytes[item.studentCode] || 0;
      if (usedByStudent + item.bytesEstimate > perStudentCapBytes) {
        continue;
      }
    }
    item.attempts += 1;
    try {
      const res = await fetch(item.endpoint, {
        method: item.method,
        headers: {
          'Content-Type': 'application/json',
          ...headers
        },
        body: JSON.stringify(item.payload)
      });
      if (res.ok) {
        item.status = 'synced';
        item.lastError = undefined;
        meta.todayUsageBytes += item.bytesEstimate;
        if (item.studentCode) {
          meta.perStudentBytes[item.studentCode] =
            (meta.perStudentBytes[item.studentCode] || 0) + item.bytesEstimate;
        }
        flushed += 1;
      } else if (res.status >= 400 && res.status < 500 && res.status !== 429) {
        item.status = 'failed';
        item.lastError = `HTTP ${res.status}`;
      } else {
        item.lastError = `HTTP ${res.status}`;
        if (res.status === 429 || res.status === 503) break;
      }
    } catch (err: any) {
      item.lastError = String(err?.message || 'network_error');
      break;
    }
  }

  meta.lastDrainAt = new Date().toISOString();
  writeJson(META_KEY, meta);
  writeOutbox(items);

  return {
    flushed,
    remaining: items.filter((i) => i.status === 'pending').length
  };
}

let quotaGatewayLifecycleAttached = false;
let quotaGatewayDrainInFlight = false;

function resolveActiveAuthHeaders(): Record<string, string> {
  if (typeof window === 'undefined') return {};
  const headers: Record<string, string> = {};
  try {
    const authToken =
      window.sessionStorage.getItem('success_v7_token') ||
      window.localStorage.getItem('success_v7_token') ||
      window.sessionStorage.getItem('token') ||
      window.localStorage.getItem('token') ||
      window.sessionStorage.getItem('nagah_trainer_portal_token') ||
      window.localStorage.getItem('nagah_trainer_portal_token');
    if (authToken) {
      headers.Authorization = `Bearer ${authToken}`;
    }
  } catch {}
  return headers;
}

/**
 * Attaches idempotent background listeners (online, visibilitychange, 2-min interval)
 * so queued offline submissions and mutations flush automatically without blocking UI.
 */
export function attachQuotaGatewayLifecycle(): void {
  if (typeof window === 'undefined' || quotaGatewayLifecycleAttached) return;
  quotaGatewayLifecycleAttached = true;

  const trySafeAutoDrain = async () => {
    if (quotaGatewayDrainInFlight) return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
    const cfg = getQuotaGatewayConfig();
    if (!cfg.autoDrainEnabled) return;
    const summary = getQuotaOutboxSummary();
    if (summary.pendingCount === 0) return;

    quotaGatewayDrainInFlight = true;
    try {
      const result = await drainQuotaOutbox(resolveActiveAuthHeaders(), { force: false });
      if (result.flushed > 0) {
        clearSyncedOutbox();
        window.dispatchEvent(new Event('nagah-local-vault-updated'));
      }
    } catch {
      // Non-fatal: pending items remain safely queued in localStorage
    } finally {
      quotaGatewayDrainInFlight = false;
    }
  };

  window.addEventListener('online', () => {
    setTimeout(() => {
      trySafeAutoDrain().catch(() => {});
    }, 1200);
  });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      trySafeAutoDrain().catch(() => {});
    }
  });

  window.setInterval(() => {
    if (document.visibilityState === 'visible') {
      trySafeAutoDrain().catch(() => {});
    }
  }, 120_000);
}

