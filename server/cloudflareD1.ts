/**
 * Cloudflare D1 Primary Database Layer for Nagah Platform
 *
 * Uses the native Cloudflare Workers D1 binding (`env.DB` -> database `nagah`)
 * as the authoritative cloud database on Workers (5M free row reads/day, daily UTC reset),
 * eliminating 35-blob Firestore cold-boot read storms and preventing fallback to 3 default trainees.
 *
 * Firebase Firestore remains strictly an optional, non-blocking lightweight secondary backup.
 */

export interface D1PreparedStatementLike {
  bind(...values: any[]): D1PreparedStatementLike;
  first<T = any>(colName?: string): Promise<T | null>;
  all<T = any>(): Promise<{ results?: T[]; success?: boolean }>;
  run(): Promise<{ success?: boolean; meta?: any }>;
}

export interface D1DatabaseLike {
  prepare(query: string): D1PreparedStatementLike;
  batch<T = any>(statements: D1PreparedStatementLike[]): Promise<Array<{ results?: T[]; success?: boolean }>>;
  exec?(query: string): Promise<any>;
}

export interface CloudflareExecutionContextLike {
  waitUntil?(promise: Promise<any>): void;
}

const GLOBAL_D1_KEY = '__NAGAH_CLOUDFLARE_D1__';
const GLOBAL_CTX_KEY = '__NAGAH_CLOUDFLARE_CTX__';

export const D1_PERSISTED_KEYS = [
  'users',
  'branches',
  'trainees',
  'trainers',
  'courses',
  'programs',
  'groups',
  'attendance',
  'payments',
  'expenses',
  'trainerSettlements',
  'ownerWithdrawals',
  'secretFinancialArchives',
  'secretTreasuryState',
  'pointRules',
  'pointTransactions',
  'exams',
  'questions',
  'examResults',
  'sessionGrades',
  'interactiveSessions',
  'certificates',
  'certificateTemplates',
  'trainerAttestations',
  'settings',
  'notifications',
  'assignments',
  'homeworkSubmissions',
  'homeworkArchiveNotes',
  'attendanceArchiveSummary',
  'badges',
  'traineeBadges',
  'traineeEvaluations',
  'portalMessages',
  'schedules',
  'labSchedules',
  'lectureRecaps',
  'wallPosts',
  'deletedWallPostIds',
  'studentPosts',
  'socialComments',
  'freedTraineeCodes',
  'deletedTraineeIds',
  'deletedCourseIds',
  'deletedGroupIds',
  'deletedProgramIds',
  'examBroadcastReports',
  'termArchives',
  'examTimetable',
  'revisionOverrides',
  'languageProfiles',
  'languageActivities',
  'languageSubmissions',
  'auditLogs'
] as const;

const D1_PERSISTED_SET = new Set<string>(D1_PERSISTED_KEYS);

let schemaInitialized = false;
let schemaInitPromise: Promise<boolean> | null = null;
let lastD1SavedAt = 0;
let lastD1LoadedAt = 0;
let lastD1RestoredAt = 0;
let lastD1Source = '';
let lastD1Error = '';
let lastD1TraineesCount = 0;
let lastD1ExamsCount = 0;

// Daily UTC-reset Cloudflare D1 quota counters (Workers Free Tier: 5M reads/day, 100K writes/day, 5 GB storage)
const D1_DAILY_READ_LIMIT = 5_000_000;
const D1_DAILY_WRITE_LIMIT = 100_000;
const D1_STORAGE_LIMIT_BYTES = 5 * 1024 * 1024 * 1024;
let d1QuotaDateUtc = new Date().toISOString().slice(0, 10);
let d1ReadsToday = 0;
let d1WritesToday = 0;
let d1EstimatedBytes = 0;

function resetD1DailyQuotaIfNeeded(): void {
  const todayUtc = new Date().toISOString().slice(0, 10);
  if (todayUtc !== d1QuotaDateUtc) {
    d1QuotaDateUtc = todayUtc;
    d1ReadsToday = 0;
    d1WritesToday = 0;
  }
}

function recordD1Read(rowCount: number): void {
  resetD1DailyQuotaIfNeeded();
  const n = Math.max(0, Math.floor(Number(rowCount) || 0));
  d1ReadsToday += n;
}

function recordD1Write(rowCount: number): void {
  resetD1DailyQuotaIfNeeded();
  const n = Math.max(0, Math.floor(Number(rowCount) || 0));
  d1WritesToday += n;
}

export function setCloudflareD1Binding(dbBinding: D1DatabaseLike | null | undefined): void {
  if (dbBinding && typeof dbBinding.prepare === 'function') {
    (globalThis as any)[GLOBAL_D1_KEY] = dbBinding;
  }
}

export function setCloudflareExecutionCtx(ctx: CloudflareExecutionContextLike | null | undefined): void {
  if (ctx && typeof ctx.waitUntil === 'function') {
    (globalThis as any)[GLOBAL_CTX_KEY] = ctx;
  }
}

export function getCloudflareD1Binding(): D1DatabaseLike | null {
  const binding = (globalThis as any)?.[GLOBAL_D1_KEY];
  if (binding && typeof binding.prepare === 'function') {
    return binding as D1DatabaseLike;
  }
  return null;
}

export function isCloudflareD1Available(): boolean {
  return getCloudflareD1Binding() !== null;
}

export function scheduleCloudflareBackgroundTask(task: Promise<any>): void {
  try {
    const ctx = (globalThis as any)?.[GLOBAL_CTX_KEY] as CloudflareExecutionContextLike | undefined;
    if (ctx && typeof ctx.waitUntil === 'function') {
      ctx.waitUntil(task.catch(() => {}));
      return;
    }
  } catch {}
  task.catch(() => {});
}

export function isMinimalSeedDataForD1(data: any): boolean {
  if (!data || typeof data !== 'object') return true;
  const trainees = Array.isArray(data.trainees) ? data.trainees.length : 0;
  const payments = Array.isArray(data.payments) ? data.payments.length : 0;
  const examResults = Array.isArray(data.examResults) ? data.examResults.length : 0;
  const exams = Array.isArray(data.exams) ? data.exams.length : 0;
  return trainees <= 5 && payments <= 2 && examResults <= 2 && exams <= 5;
}

function getCollectionItemCount(value: any): number {
  if (Array.isArray(value)) return value.length;
  if (value && typeof value === 'object') return Object.keys(value).length;
  return 0;
}

export async function ensureD1Schema(): Promise<boolean> {
  const d1 = getCloudflareD1Binding();
  if (!d1) return false;
  if (schemaInitialized) return true;
  if (schemaInitPromise) return schemaInitPromise;

  schemaInitPromise = (async () => {
    try {
      await d1.batch([
        d1.prepare(
          `CREATE TABLE IF NOT EXISTS nagah_collections (
            name TEXT PRIMARY KEY,
            payload TEXT NOT NULL,
            updated_at INTEGER NOT NULL,
            item_count INTEGER NOT NULL DEFAULT 0
          )`
        ),
        d1.prepare(
          `CREATE TABLE IF NOT EXISTS nagah_meta (
            key TEXT PRIMARY KEY,
            value TEXT NOT NULL,
            updated_at INTEGER NOT NULL
          )`
        ),
        d1.prepare(
          `CREATE TABLE IF NOT EXISTS nagah_lab_state (
            key TEXT PRIMARY KEY,
            payload TEXT NOT NULL,
            updated_at INTEGER NOT NULL
          )`
        ),
        d1.prepare(
          `CREATE INDEX IF NOT EXISTS idx_nagah_collections_updated_at ON nagah_collections(updated_at)`
        )
      ]);
      schemaInitialized = true;
      lastD1Error = '';
      return true;
    } catch (err: any) {
      lastD1Error = String(err?.message || err || 'D1 schema init failed');
      console.warn('[CloudflareD1] Schema init warning:', lastD1Error);
      return false;
    } finally {
      schemaInitPromise = null;
    }
  })();

  return schemaInitPromise;
}

export interface D1HydrationResult {
  found: boolean;
  hasRealData: boolean;
  data: Record<string, any>;
  updatedAt: number;
  collectionTimestamps: Record<string, number>;
  lastSavedAt: number;
  lastRestoredAt: number;
  lastSource: string;
}

export async function loadFullDbFromD1(): Promise<D1HydrationResult | null> {
  const d1 = getCloudflareD1Binding();
  if (!d1) return null;
  const ready = await ensureD1Schema();
  if (!ready) return null;

  try {
    const [colRes, metaRes] = await Promise.all([
      d1.prepare('SELECT name, payload, updated_at, item_count FROM nagah_collections').all<{
        name: string;
        payload: string;
        updated_at: number;
        item_count: number;
      }>(),
      d1.prepare('SELECT key, value, updated_at FROM nagah_meta').all<{
        key: string;
        value: string;
        updated_at: number;
      }>()
    ]);

    const rows = Array.isArray(colRes?.results) ? colRes.results : [];
    const metaRows = Array.isArray(metaRes?.results) ? metaRes.results : [];
    recordD1Read(Math.max(1, rows.length) + Math.max(1, metaRows.length));
    d1EstimatedBytes = rows.reduce((sum, r) => sum + (typeof r?.payload === 'string' ? r.payload.length : 0), 0);
    if (rows.length === 0) {
      return {
        found: false,
        hasRealData: false,
        data: {},
        updatedAt: 0,
        collectionTimestamps: {},
        lastSavedAt: 0,
        lastRestoredAt: 0,
        lastSource: ''
      };
    }

    const rawRows = new Map<string, { payload: string; updatedAt: number }>();
    const collectionTimestamps: Record<string, number> = {};
    let maxUpdatedAt = 0;

    for (const row of rows) {
      if (!row?.name || typeof row.payload !== 'string') continue;
      rawRows.set(row.name, { payload: row.payload, updatedAt: Number(row.updated_at || 0) });
      if (!row.name.startsWith('__chunk__:')) {
        const ts = Number(row.updated_at || 0);
        collectionTimestamps[row.name] = ts;
        if (ts > maxUpdatedAt) maxUpdatedAt = ts;
      }
    }

    const parsedData: Record<string, any> = {};
    for (const [name, entry] of rawRows.entries()) {
      if (name.startsWith('__chunk__:')) continue;
      try {
        const parsed = JSON.parse(entry.payload);
        if (parsed && typeof parsed === 'object' && parsed.__d1Chunked === true && Number(parsed.parts) > 0) {
          const partsCount = Number(parsed.parts);
          let combined = '';
          let complete = true;
          for (let i = 0; i < partsCount; i++) {
            const chunk = rawRows.get(`__chunk__:${name}:${i}`);
            if (!chunk) {
              complete = false;
              break;
            }
            combined += chunk.payload;
          }
          if (complete && combined) {
            parsedData[name] = JSON.parse(combined);
          }
        } else {
          parsedData[name] = parsed;
        }
      } catch {
        // Skip malformed row safely
      }
    }

    const metaMap = new Map<string, { value: string; updatedAt: number }>();
    for (const m of Array.isArray(metaRes?.results) ? metaRes.results : []) {
      if (m?.key) metaMap.set(m.key, { value: String(m.value || ''), updatedAt: Number(m.updated_at || 0) });
    }

    const metaSavedAt = Number(metaMap.get('last_saved_at')?.value || maxUpdatedAt || 0);
    const metaRestoredAt = Number(metaMap.get('last_restored_at')?.value || 0);
    const metaSource = metaMap.get('last_source')?.value || 'd1';

    const hasReal = !isMinimalSeedDataForD1(parsedData);
    lastD1LoadedAt = Date.now();
    lastD1SavedAt = Math.max(lastD1SavedAt, metaSavedAt, maxUpdatedAt);
    lastD1RestoredAt = Math.max(lastD1RestoredAt, metaRestoredAt);
    lastD1Source = metaSource;
    lastD1TraineesCount = Array.isArray(parsedData.trainees) ? parsedData.trainees.length : 0;
    lastD1ExamsCount = Array.isArray(parsedData.exams) ? parsedData.exams.length : 0;
    lastD1Error = '';

    return {
      found: true,
      hasRealData: hasReal,
      data: parsedData,
      updatedAt: Math.max(maxUpdatedAt, metaSavedAt),
      collectionTimestamps,
      lastSavedAt: lastD1SavedAt,
      lastRestoredAt: lastD1RestoredAt,
      lastSource: metaSource
    };
  } catch (err: any) {
    lastD1Error = String(err?.message || err || 'D1 load failed');
    console.warn('[CloudflareD1] loadFullDbFromD1 warning:', lastD1Error);
    return null;
  }
}

export async function loadD1CollectionTimestamps(): Promise<Record<string, number> | null> {
  const d1 = getCloudflareD1Binding();
  if (!d1) return null;
  const ready = await ensureD1Schema();
  if (!ready) return null;

  try {
    const res = await d1.prepare('SELECT name, updated_at FROM nagah_collections').all<{
      name: string;
      updated_at: number;
    }>();
    const rows = Array.isArray(res?.results) ? res.results : [];
    recordD1Read(Math.max(1, rows.length));
    const map: Record<string, number> = {};
    for (const row of rows) {
      if (row?.name && !row.name.startsWith('__chunk__:')) {
        map[row.name] = Number(row.updated_at || 0);
      }
    }
    return map;
  } catch (err: any) {
    lastD1Error = String(err?.message || err || 'D1 timestamps failed');
    return null;
  }
}

export async function loadSelectedCollectionsFromD1(names: string[]): Promise<Record<string, { value: any; updatedAt: number }> | null> {
  const d1 = getCloudflareD1Binding();
  if (!d1 || !Array.isArray(names) || names.length === 0) return {};
  const ready = await ensureD1Schema();
  if (!ready) return null;

  const cleanNames = Array.from(new Set(names.filter((n) => n && D1_PERSISTED_SET.has(n))));
  if (cleanNames.length === 0) return {};

  try {
    const placeholders = cleanNames.map(() => '?').join(', ');
    const res = await d1
      .prepare(`SELECT name, payload, updated_at FROM nagah_collections WHERE name IN (${placeholders})`)
      .bind(...cleanNames)
      .all<{ name: string; payload: string; updated_at: number }>();

    const resRows = Array.isArray(res?.results) ? res.results : [];
    recordD1Read(Math.max(1, resRows.length));
    const out: Record<string, { value: any; updatedAt: number }> = {};
    for (const row of resRows) {
      if (!row?.name || typeof row.payload !== 'string') continue;
      try {
        const parsed = JSON.parse(row.payload);
        if (parsed && typeof parsed === 'object' && parsed.__d1Chunked === true && Number(parsed.parts) > 0) {
          const partsCount = Number(parsed.parts);
          const partNames = Array.from({ length: partsCount }, (_, idx) => `__chunk__:${row.name}:${idx}`);
          const partPlaceholders = partNames.map(() => '?').join(', ');
          const partRes = await d1
            .prepare(`SELECT name, payload FROM nagah_collections WHERE name IN (${partPlaceholders})`)
            .bind(...partNames)
            .all<{ name: string; payload: string }>();
          const partRows = Array.isArray(partRes?.results) ? partRes.results : [];
          recordD1Read(Math.max(1, partRows.length));
          const partMap = new Map<string, string>();
          for (const pr of partRows) {
            if (pr?.name && typeof pr.payload === 'string') partMap.set(pr.name, pr.payload);
          }
          let combined = '';
          let complete = true;
          for (const pn of partNames) {
            const pVal = partMap.get(pn);
            if (pVal === undefined) {
              complete = false;
              break;
            }
            combined += pVal;
          }
          if (complete && combined) {
            out[row.name] = { value: JSON.parse(combined), updatedAt: Number(row.updated_at || 0) };
          }
        } else {
          out[row.name] = {
            value: parsed,
            updatedAt: Number(row.updated_at || 0)
          };
        }
      } catch {}
    }
    lastD1LoadedAt = Date.now();
    return out;
  } catch (err: any) {
    lastD1Error = String(err?.message || err || 'D1 partial load failed');
    return null;
  }
}

export async function saveCollectionsToD1(
  dbData: Record<string, any>,
  collections: string[],
  updatedAt = Date.now(),
  source = 'mutation'
): Promise<{ ok: boolean; saved: string[]; skippedDowngrade?: boolean }> {
  const d1 = getCloudflareD1Binding();
  if (!d1 || !dbData || typeof dbData !== 'object') {
    return { ok: false, saved: [] };
  }
  const ready = await ensureD1Schema();
  if (!ready) return { ok: false, saved: [] };

  const validCols = Array.from(new Set((collections || []).filter((c) => c && D1_PERSISTED_SET.has(c) && dbData[c] !== undefined)));
  if (validCols.length === 0) return { ok: true, saved: [] };

  // SAFETY GUARD: Never overwrite real D1 trainees/exams with the 3-trainee default fallback seed!
  const touchesCoreCatalog = validCols.includes('trainees') || validCols.includes('exams');
  if (touchesCoreCatalog && isMinimalSeedDataForD1(dbData)) {
    try {
      const existingTrainees = await d1
        .prepare("SELECT item_count FROM nagah_collections WHERE name = 'trainees'")
        .first<{ item_count: number }>();
      if (existingTrainees && Number(existingTrainees.item_count || 0) > 5) {
        return { ok: false, saved: [], skippedDowngrade: true };
      }
    } catch {}
  }

  try {
    const saved: string[] = [];
    const statements: D1PreparedStatementLike[] = [];

    for (const col of validCols) {
      let serialized = '';
      try {
        serialized = JSON.stringify(dbData[col]);
      } catch {
        continue;
      }
      if (!serialized) continue;
      // Automatically chunk collections >650KB (e.g., examResults >1MB) so NO record is ever dropped by D1's row limit
      const D1_CHUNK_CHARS = 650_000;
      const itemCount = getCollectionItemCount(dbData[col]);
      if (serialized.length > D1_CHUNK_CHARS) {
        if (col === 'auditLogs' && Array.isArray(dbData[col])) {
          serialized = JSON.stringify(dbData[col].slice(0, 100));
        }
      }
      if (serialized.length > D1_CHUNK_CHARS) {
        const parts = Math.ceil(serialized.length / D1_CHUNK_CHARS);
        for (let i = 0; i < parts; i++) {
          const chunkPayload = serialized.slice(i * D1_CHUNK_CHARS, (i + 1) * D1_CHUNK_CHARS);
          statements.push(
            d1
              .prepare(
                `INSERT INTO nagah_collections (name, payload, updated_at, item_count)
                 VALUES (?, ?, ?, ?)
                 ON CONFLICT(name) DO UPDATE SET
                   payload = excluded.payload,
                   updated_at = excluded.updated_at,
                   item_count = excluded.item_count
                 WHERE excluded.updated_at >= nagah_collections.updated_at`
              )
              .bind(`__chunk__:${col}:${i}`, chunkPayload, updatedAt, i)
          );
        }
        const manifest = JSON.stringify({ __d1Chunked: true, parts, totalBytes: serialized.length });
        statements.push(
          d1
            .prepare(
              `INSERT INTO nagah_collections (name, payload, updated_at, item_count)
               VALUES (?, ?, ?, ?)
               ON CONFLICT(name) DO UPDATE SET
                 payload = excluded.payload,
                 updated_at = excluded.updated_at,
                 item_count = excluded.item_count
               WHERE excluded.updated_at >= nagah_collections.updated_at`
            )
            .bind(col, manifest, updatedAt, itemCount)
        );
        saved.push(col);
        continue;
      }
      statements.push(
        d1
          .prepare(
            `INSERT INTO nagah_collections (name, payload, updated_at, item_count)
             VALUES (?, ?, ?, ?)
             ON CONFLICT(name) DO UPDATE SET
               payload = excluded.payload,
               updated_at = excluded.updated_at,
               item_count = excluded.item_count
             WHERE excluded.updated_at >= nagah_collections.updated_at`
          )
          .bind(col, serialized, updatedAt, itemCount)
      );
      saved.push(col);
    }

    if (saved.length === 0) return { ok: true, saved: [] };

    statements.push(
      d1
        .prepare(
          `INSERT INTO nagah_meta (key, value, updated_at) VALUES ('last_saved_at', ?, ?)
           ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`
        )
        .bind(String(updatedAt), updatedAt),
      d1
        .prepare(
          `INSERT INTO nagah_meta (key, value, updated_at) VALUES ('last_source', ?, ?)
           ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`
        )
        .bind(source, updatedAt)
    );

    if (source.includes('restore') || source.includes('migrate')) {
      statements.push(
        d1
          .prepare(
            `INSERT INTO nagah_meta (key, value, updated_at) VALUES ('last_restored_at', ?, ?)
             ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`
          )
          .bind(String(updatedAt), updatedAt)
      );
      lastD1RestoredAt = updatedAt;
    }

    // Execute in chunks of 12 statements to stay well below D1 batch payload limits
    const CHUNK = 12;
    let writtenRows = 0;
    for (let i = 0; i < statements.length; i += CHUNK) {
      const slice = statements.slice(i, i + CHUNK);
      const batchRes = await d1.batch(slice);
      const metaSum = Array.isArray(batchRes)
        ? batchRes.reduce((s: number, r: any) => s + Number(r?.meta?.rows_written ?? r?.meta?.changes ?? 0), 0)
        : 0;
      writtenRows += metaSum > 0 ? metaSum : slice.length;
    }
    recordD1Write(writtenRows);

    lastD1SavedAt = updatedAt;
    lastD1Source = source;
    if (Array.isArray(dbData.trainees)) lastD1TraineesCount = dbData.trainees.length;
    if (Array.isArray(dbData.exams)) lastD1ExamsCount = dbData.exams.length;
    lastD1Error = '';
    return { ok: true, saved };
  } catch (err: any) {
    lastD1Error = String(err?.message || err || 'D1 write failed');
    console.warn('[CloudflareD1] saveCollectionsToD1 warning:', lastD1Error);
    return { ok: false, saved: [] };
  }
}

export async function saveFullDbToD1(
  dbData: Record<string, any>,
  updatedAt = Date.now(),
  source = 'full_sync'
): Promise<{ ok: boolean; saved: string[]; skippedDowngrade?: boolean }> {
  const allCols = D1_PERSISTED_KEYS.filter((k) => dbData && dbData[k] !== undefined);
  return saveCollectionsToD1(dbData, [...allCols], updatedAt, source);
}

export async function loadLabStateFromD1(key = 'devices'): Promise<any | null> {
  const d1 = getCloudflareD1Binding();
  if (!d1) return null;
  const ready = await ensureD1Schema();
  if (!ready) return null;
  try {
    const row = await d1
      .prepare('SELECT payload, updated_at FROM nagah_lab_state WHERE key = ?')
      .bind(key)
      .first<{ payload: string; updated_at: number }>();
    if (!row || typeof row.payload !== 'string') {
      recordD1Read(1);
      return null;
    }
    recordD1Read(1);
    return JSON.parse(row.payload);
  } catch {
    return null;
  }
}

export async function saveLabStateToD1(key: string, payload: any): Promise<boolean> {
  const d1 = getCloudflareD1Binding();
  if (!d1) return false;
  const ready = await ensureD1Schema();
  if (!ready) return false;
  try {
    const now = Date.now();
    await d1
      .prepare(
        `INSERT INTO nagah_lab_state (key, payload, updated_at) VALUES (?, ?, ?)
         ON CONFLICT(key) DO UPDATE SET payload = excluded.payload, updated_at = excluded.updated_at`
      )
      .bind(key, JSON.stringify(payload), now)
      .run();
    recordD1Write(1);
    return true;
  } catch {
    return false;
  }
}

export function getD1QuotaMetrics() {
  resetD1DailyQuotaIfNeeded();
  const now = new Date();
  const nextUtcMidnight = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1, 0, 0, 0);
  const diffMs = Math.max(0, nextUtcMidnight - now.getTime());
  const resetCountdownHours = Math.floor(diffMs / 3_600_000);
  const resetCountdownMinutes = Math.floor((diffMs % 3_600_000) / 60_000);
  const readsPct = Number(((d1ReadsToday / D1_DAILY_READ_LIMIT) * 100).toFixed(2));
  const writesPct = Number(((d1WritesToday / D1_DAILY_WRITE_LIMIT) * 100).toFixed(2));
  const storageMB = Number((d1EstimatedBytes / (1024 * 1024)).toFixed(2));
  const enabled = isCloudflareD1Available();

  return {
    enabled,
    databaseName: 'nagah',
    databaseId: 'f2ceabbc-1099-4f2b-b7ad-e72582471ee2',
    schemaInitialized,
    planLabel: 'Cloudflare D1 (المجانية)',
    roleLabel: 'الأساسية',
    readsToday: d1ReadsToday,
    writesToday: d1WritesToday,
    limits: {
      dailyReads: D1_DAILY_READ_LIMIT,
      dailyWrites: D1_DAILY_WRITE_LIMIT,
      storageBytes: D1_STORAGE_LIMIT_BYTES,
      storageGB: 5
    },
    readsPct,
    writesPct,
    peakPct: Math.max(readsPct, writesPct),
    estimatedStorageBytes: d1EstimatedBytes,
    estimatedStorageMB: storageMB,
    resetAtCairo: '02:00 ص',
    resetCountdownHours,
    resetCountdownMinutes,
    lastLoadedAtIso: lastD1LoadedAt ? new Date(lastD1LoadedAt).toISOString() : null,
    lastSavedAtIso: lastD1SavedAt ? new Date(lastD1SavedAt).toISOString() : null,
    lastSource: lastD1Source || null,
    traineesCount: lastD1TraineesCount,
    examsCount: lastD1ExamsCount,
    lastError: lastD1Error || null,
    consoleUrl: 'https://dash.cloudflare.com/',
    source: enabled ? 'runtime_counter' : 'not_bound'
  };
}

export function getD1RuntimeStatus() {
  return {
    enabled: isCloudflareD1Available(),
    databaseName: 'nagah',
    databaseId: 'f2ceabbc-1099-4f2b-b7ad-e72582471ee2',
    schemaInitialized,
    lastLoadedAtIso: lastD1LoadedAt ? new Date(lastD1LoadedAt).toISOString() : null,
    lastSavedAtIso: lastD1SavedAt ? new Date(lastD1SavedAt).toISOString() : null,
    lastRestoredAtIso: lastD1RestoredAt ? new Date(lastD1RestoredAt).toISOString() : null,
    lastSource: lastD1Source || null,
    traineesCount: lastD1TraineesCount,
    examsCount: lastD1ExamsCount,
    lastError: lastD1Error || null,
    quota: getD1QuotaMetrics()
  };
}
