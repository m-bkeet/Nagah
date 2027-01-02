import fs from 'fs';
import path from 'path';
import os from 'os';
import crypto from 'crypto';
import zlib from 'zlib';
import { isCloudflareD1Available, loadLabStateFromD1, saveLabStateToD1 } from './cloudflareD1.js';

let firebaseConfig: any = null;
try {
  const cfgPath = path.join(process.cwd(), 'firebase-applet-config.json');
  if (fs.existsSync(cfgPath)) {
    firebaseConfig = JSON.parse(fs.readFileSync(cfgPath, 'utf-8'));
  }
} catch (e) {
  console.warn('[FirestoreStorage] Config load error:', e);
}

// Built-in fallback config for Cloud Serverless / external environments where local JSON is unbundled
if (!firebaseConfig) {
  firebaseConfig = {
    projectId: "booming-list-379600",
    appId: "1:303545128372:web:78e42daefeec4d43df0ee1",
    apiKey: "AIzaSyBHYfOMGYzfI0YVOgjWc9O-qdgxENy0oD4",
    authDomain: "booming-list-379600.firebaseapp.com",
    storageBucket: "booming-list-379600.firebasestorage.app",
    messagingSenderId: "303545128372",
    firestoreDatabaseId: "ai-studio-nagahms-44b6deb5-5b09-4e62-a58f-790b1ca94573"
  };
}

const FIRESTORE_DATABASE_ID = 
  process.env.VITE_FIREBASE_FIRESTORE_DATABASE_ID || 
  firebaseConfig?.firestoreDatabaseId || 
  'ai-studio-nagahms-44b6deb5-5b09-4e62-a58f-790b1ca94573';

// ============================================================================
// Firebase Admin / Google Cloud IAM Service Account Authentication (Zero-SDK REST)
// Bypasses public firestore.rules safely so nagah_store/* stays locked (allow read, write: if false)
// ============================================================================
let cachedServiceAccountCreds: { clientEmail: string; privateKey: string } | null | undefined = undefined;
let cachedAdminAccessToken: string | null = null;
let cachedAdminAccessTokenExpMs = 0;
let inflightAdminTokenPromise: Promise<string | null> | null = null;
let loggedMissingServiceAccountWarning = false;

function parseDotEnvFallback(): Record<string, string> {
  const out: Record<string, string> = {};
  try {
    const envPath = path.join(process.cwd(), '.env');
    if (!fs.existsSync(envPath)) return out;
    const content = fs.readFileSync(envPath, 'utf-8');
    for (const rawLine of content.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith('#')) continue;
      const eqIdx = line.indexOf('=');
      if (eqIdx <= 0) continue;
      const key = line.slice(0, eqIdx).trim();
      let val = line.slice(eqIdx + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      out[key] = val;
    }
  } catch {}
  return out;
}

function resolveServiceAccountCredentials(): { clientEmail: string; privateKey: string } | null {
  if (cachedServiceAccountCreds) return cachedServiceAccountCreds;
  try {
    const rawJson = (process.env.FIREBASE_SERVICE_ACCOUNT_JSON || '').trim();
    if (rawJson) {
      const parsed = JSON.parse(rawJson);
      if (parsed?.client_email && parsed?.private_key) {
        cachedServiceAccountCreds = {
          clientEmail: String(parsed.client_email).trim(),
          privateKey: String(parsed.private_key).replace(/\\n/g, '\n')
        };
        return cachedServiceAccountCreds;
      }
    }
    const gacPath = (process.env.GOOGLE_APPLICATION_CREDENTIALS || '').trim();
    if (gacPath && typeof fs.existsSync === 'function' && fs.existsSync(gacPath)) {
      const parsed = JSON.parse(fs.readFileSync(gacPath, 'utf-8'));
      if (parsed?.client_email && parsed?.private_key) {
        cachedServiceAccountCreds = {
          clientEmail: String(parsed.client_email).trim(),
          privateKey: String(parsed.private_key).replace(/\\n/g, '\n')
        };
        return cachedServiceAccountCreds;
      }
    }
    let email = (process.env.FIREBASE_CLIENT_EMAIL || '').trim();
    let pkey = (process.env.FIREBASE_PRIVATE_KEY || '').trim();
    if (!email || !pkey) {
      const dotEnv = parseDotEnvFallback();
      email = email || (dotEnv.FIREBASE_CLIENT_EMAIL || '').trim();
      pkey = pkey || (dotEnv.FIREBASE_PRIVATE_KEY || '').trim();
    }
    email = email.replace(/^["']|["']$/g, '');
    pkey = pkey.replace(/^["']|["']$/g, '').replace(/\\n/g, '\n');
    if (email && pkey && pkey.includes('BEGIN PRIVATE KEY')) {
      cachedServiceAccountCreds = { clientEmail: email, privateKey: pkey };
      return cachedServiceAccountCreds;
    }
  } catch (err) {
    console.warn('[FirestoreStorage] Failed to parse service account credentials:', err);
  }
  return null;
}

export function hasFirestoreServiceAccountCredentials(): boolean {
  return Boolean(resolveServiceAccountCredentials());
}

export async function getFirestoreAdminAccessToken(customScope?: string): Promise<string | null> {
  const targetScope = customScope || 'https://www.googleapis.com/auth/datastore';
  const isDefaultScope = targetScope === 'https://www.googleapis.com/auth/datastore';
  const now = Date.now();
  if (isDefaultScope && cachedAdminAccessToken && now < cachedAdminAccessTokenExpMs - 5 * 60 * 1000) {
    return cachedAdminAccessToken;
  }
  const creds = resolveServiceAccountCredentials();
  if (!creds) {
    if (!loggedMissingServiceAccountWarning) {
      loggedMissingServiceAccountWarning = true;
      console.warn('[FirestoreStorage] FIREBASE_CLIENT_EMAIL / FIREBASE_PRIVATE_KEY not found in environment — falling back to Web API key. Configure Service Account env vars on Cloud when nagah_store rules are locked.');
    }
    return null;
  }
  if (isDefaultScope && inflightAdminTokenPromise) return inflightAdminTokenPromise;

  const mintPromise = (async () => {
    try {
      const iat = Math.floor(Date.now() / 1000);
      const exp = iat + 3600;
      const headerB64 = Buffer.from(JSON.stringify({ alg: 'RS256', typ: 'JWT' }), 'utf8').toString('base64url');
      const payloadB64 = Buffer.from(
        JSON.stringify({
          iss: creds.clientEmail,
          scope: targetScope,
          aud: 'https://oauth2.googleapis.com/token',
          iat,
          exp
        }),
        'utf8'
      ).toString('base64url');
      const unsignedJwt = `${headerB64}.${payloadB64}`;
      const signer = crypto.createSign('RSA-SHA256');
      signer.update(unsignedJwt);
      signer.end();
      const sigB64 = signer.sign(creds.privateKey).toString('base64url');
      const assertion = `${unsignedJwt}.${sigB64}`;

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5000);
      try {
        const res = await fetch('https://oauth2.googleapis.com/token', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: `grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=${encodeURIComponent(assertion)}`,
          signal: controller.signal
        });
        if (!res.ok) {
          console.warn(`[FirestoreStorage] Service Account OAuth2 token exchange HTTP ${res.status}`);
          return null;
        }
        const tokJson: any = await res.json();
        if (tokJson?.access_token) {
          const tokStr = String(tokJson.access_token);
          if (isDefaultScope) {
            cachedAdminAccessToken = tokStr;
            const expiresInSec = Number(tokJson.expires_in) || 3600;
            cachedAdminAccessTokenExpMs = Date.now() + expiresInSec * 1000;
          }
          return tokStr;
        }
      } finally {
        clearTimeout(timer);
      }
      return null;
    } catch (err: any) {
      console.warn('[FirestoreStorage] Service Account token mint error:', err?.message || err);
      return null;
    } finally {
      if (isDefaultScope) inflightAdminTokenPromise = null;
    }
  })();

  if (isDefaultScope) inflightAdminTokenPromise = mintPromise;
  return mintPromise;
}

export function getConfiguredServiceAccountEmail(): string | null {
  return resolveServiceAccountCredentials()?.clientEmail || null;
}

const collectionHashes = new Map<string, string>();
let isQuotaExceeded = false;
let isReadQuotaExceeded = false;
let isWriteQuotaExceeded = false;
let quotaExceededNoticeTime = 0;
let lastQuotaErrorMessage: string | null = null;
let networkBackoffUntil = 0;
let quotaResetUntilMs = 0;
let readQuotaResetUntilMs = 0;
let writeQuotaResetUntilMs = 0;
const QUOTA_BACKOFF_MS = 60 * 60 * 1000; // Fallback 1 hour backoff
const NETWORK_BACKOFF_MS = 10 * 1000; // 10 second cooldown on transient network/timeout blips

function computeNextPacificMidnightMs(): number {
  const now = new Date();
  // Approximate Pacific UTC offset (UTC-8 PST / UTC-7 PDT) safely using Intl
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Los_Angeles',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    }).formatToParts(now);
    const get = (type: string) => Number(parts.find(p => p.type === type)?.value || 0);
    const laHour = get('hour') % 24;
    const laMin = get('minute');
    const laSec = get('second');
    const secsUntilMidnight = ((23 - laHour) * 3600) + ((59 - laMin) * 60) + (60 - laSec) + 30;
    return now.getTime() + Math.max(60, secsUntilMidnight) * 1000;
  } catch {
    return now.getTime() + QUOTA_BACKOFF_MS;
  }
}

// In-memory Firestore Quota Tracking metrics + Per-Domain Priority Partitioning Engine (40,000 daily write ceiling)
export type QuotaDomain =
  | 'trainees'
  | 'certificates'
  | 'payments'
  | 'points'
  | 'homework_status'
  | 'grades'
  | 'wall'
  | 'media'
  | 'system'
  | 'attendance'
  | 'lab_live';

interface QuotaDomainConfig {
  labelAr: string;
  dailyWriteLimit: number;
  protected: boolean; // Protected Tiers 1-3 never lose reserve capacity to Tier 4 non-critical writes
  priority: 1 | 2 | 3 | 4;
}

// Official Firestore Free-Tier Daily Ceiling (verified via Firestore Admin API: ENTERPRISE / FIRESTORE_NATIVE freeTier=true)
// - Reads:   50,000 read units / day (4 KiB per read unit)
// - Writes:  20,000 write units / day (1 KiB per write unit)
// - Deletes: 20,000 delete units / day
const DAILY_FREE_READS = 50000;
const DAILY_FREE_WRITES = 20000;
const DAILY_FREE_DELETES = 20000;

export const QUOTA_THRESHOLDS_PCT = {
  warning: 70,          // 70%: Soft warning + defer heavy media to End-of-Day / Friday queue
  elevated: 85,         // 85%: Defer social wall posts, admin attendance & lab telemetry; keep Grades, Points, Finance, Students open
  criticalReserve: 95   // 95%: Emergency reserve strictly locked for Tier 1-2 Core Finance, Grades, Students & Certificates
} as const;

export const DOMAIN_QUOTA_CONFIG: Record<QuotaDomain, QuotaDomainConfig> = {
  // Tier 1 (30% = 6,000 units): Student registration, profiles, counts & issued certificates
  trainees:        { labelAr: 'تسجيل وبيانات الطلاب',       dailyWriteLimit: 4500, protected: true,  priority: 1 },
  certificates:    { labelAr: 'الشهادات الصادرة',           dailyWriteLimit: 1500, protected: true,  priority: 1 },
  // Tier 2 (25% = 5,000 units): Center finances & receipts (compact JSON only, zero images/PDFs)
  payments:        { labelAr: 'الماليات وسندات المركز',     dailyWriteLimit: 5000, protected: true,  priority: 2 },
  // Tier 3 (30% = 6,000 units): Exam/Session Grades (PROTECTED!), Student points (1-unit tpts) & homework completion status
  grades:          { labelAr: 'نتائج الاختبارات والدرجات',  dailyWriteLimit: 2500, protected: true,  priority: 3 },
  points:          { labelAr: 'نقاط الطلاب (tpts)',         dailyWriteLimit: 2500, protected: true,  priority: 3 },
  homework_status: { labelAr: 'حالة تسليم الواجبات فقط',    dailyWriteLimit: 1000, protected: true,  priority: 3 },
  // Tier 4 (15% = 3,000 units): Capped secondary domains — auto-deferred to End-of-Day / Friday queue at 70%/85% pressure
  wall:            { labelAr: 'النجاح بوك والمنشورات',     dailyWriteLimit: 900,  protected: false, priority: 4 },
  lab_live:        { labelAr: 'بث المعمل والاختبارات عن بُعد', dailyWriteLimit: 700, protected: false, priority: 4 },
  system:          { labelAr: 'المزامنة والإعدادات',       dailyWriteLimit: 600,  protected: false, priority: 4 },
  media:           { labelAr: 'الصور المصغرة (<512KB)',     dailyWriteLimit: 500,  protected: false, priority: 4 },
  attendance:      { labelAr: 'الحضور الإداري (المعمل LAN)', dailyWriteLimit: 300,  protected: false, priority: 4 }
};

export const STUDENT_DAILY_LIMITS = {
  wall_post: 2,        // 2 posts/day per student (keeps community active without burning 1KiB Enterprise write units)
  media_upload: 2,     // 2 light image uploads/day per student (heavy assignments go to Media Inbox -> Google Drive)
  homework_upload: 2   // 2 homework submissions/day per student
};

export const DOMAIN_HOURLY_PACING_LIMIT: Partial<Record<QuotaDomain, number>> = {
  wall: 75,
  media: 40
};

export type QuotaRolePool = 'admin' | 'trainers' | 'students' | 'lab' | 'emergency';

export const ROLE_QUOTA_SHARES: Record<QuotaRolePool, {
  labelAr: string;
  sharePct: number;
  dailyWriteLimit: number;
  canBorrow: boolean;
}> = {
  admin:     { labelAr: 'الإدارة والمنصة',             sharePct: 45, dailyWriteLimit: Math.floor(DAILY_FREE_WRITES * 0.45), canBorrow: true },
  trainers:  { labelAr: 'المدربون (حسب عدد الطلاب)',    sharePct: 35, dailyWriteLimit: Math.floor(DAILY_FREE_WRITES * 0.35), canBorrow: false },
  students:  { labelAr: 'الطلاب وأولياء الأمور',        sharePct: 15, dailyWriteLimit: Math.floor(DAILY_FREE_WRITES * 0.15), canBorrow: false },
  lab:       { labelAr: 'المعمل والجلسات (محلي LAN فقط)', sharePct: 0,  dailyWriteLimit: 0,                                    canBorrow: false },
  emergency: { labelAr: 'احتياطي الطوارئ',              sharePct: 5,  dailyWriteLimit: Math.floor(DAILY_FREE_WRITES * 0.05), canBorrow: true }
};

let rolePoolWritesToday: Record<QuotaRolePool, number> = {
  admin: 0,
  trainers: 0,
  students: 0,
  lab: 0,
  emergency: 0
};
let trainerWritesToday: Record<string, number> = {};
let groupWritesToday: Record<string, number> = {};
let studentWritesToday: Record<string, number> = {};

export function recordRoleQuotaWrite(pool: QuotaRolePool, units = 1, actorId?: string) {
  checkDateRollover();
  const safeUnits = Math.max(1, Math.round(units));
  rolePoolWritesToday[pool] = (rolePoolWritesToday[pool] || 0) + safeUnits;
  if (pool === 'trainers' && actorId) {
    const key = String(actorId).trim();
    if (key) trainerWritesToday[key] = (trainerWritesToday[key] || 0) + safeUnits;
  }
  persistQuotaStateToDisk(false);
}

export function recordEntityQuotaWrite(opts: { groupId?: string; studentIds?: string[]; units?: number }) {
  checkDateRollover();
  const safeUnits = Math.max(1, Math.round(opts.units || 1));
  if (opts.groupId) {
    const gKey = String(opts.groupId).trim();
    if (gKey) groupWritesToday[gKey] = (groupWritesToday[gKey] || 0) + safeUnits;
  }
  if (Array.isArray(opts.studentIds) && opts.studentIds.length > 0) {
    for (const sid of opts.studentIds) {
      const sKey = String(sid || '').trim();
      if (sKey) studentWritesToday[sKey] = (studentWritesToday[sKey] || 0) + 1;
    }
  }
  persistQuotaStateToDisk(false);
}

export function computeDynamicTrainerQuotas(
  trainers: any[] = [],
  groups: any[] = [],
  trainees: any[] = []
) {
  const trainerPoolBudget = ROLE_QUOTA_SHARES.trainers.dailyWriteLimit;
  const studentCounts = new Map<string, number>();

  const activeGroups = Array.isArray(groups) ? groups : [];
  const activeTrainees = Array.isArray(trainees) ? trainees : [];
  const groupTrainerMap = new Map<string, string>();
  activeGroups.forEach((g: any) => {
    if (g?.id && g?.trainerId) groupTrainerMap.set(String(g.id), String(g.trainerId));
  });

  activeTrainees.forEach((t: any) => {
    if (!t || t.status === 'archived') return;
    const tid = t.trainerId || (t.groupId ? groupTrainerMap.get(String(t.groupId)) : undefined);
    if (tid) {
      studentCounts.set(String(tid), (studentCounts.get(String(tid)) || 0) + 1);
    }
  });

  const list = Array.isArray(trainers) ? trainers : [];
  const totalWeighted = list.reduce((sum, tr: any) => sum + Math.max(5, studentCounts.get(String(tr.id)) || 0), 0) || 1;

  return list.map((tr: any) => {
    const id = String(tr.id || '');
    const activeStudents = studentCounts.get(id) || 0;
    const weight = Math.max(5, activeStudents);
    const allocatedWrites = Math.max(150, Math.round((weight / totalWeighted) * trainerPoolBudget));
    const usedWrites = trainerWritesToday[id] || 0;
    return {
      trainerId: id,
      trainerName: String(tr.name || tr.fullName || 'مدرب'),
      activeStudents,
      sharePct: Number(((weight / totalWeighted) * 100).toFixed(1)),
      allocatedWrites,
      usedWrites,
      remainingWrites: Math.max(0, allocatedWrites - usedWrites)
    };
  }).sort((a, b) => b.activeStudents - a.activeStudents);
}

export function computeDynamicGroupQuotas(
  groups: any[] = [],
  trainees: any[] = []
) {
  checkDateRollover();
  const groupPoolBudget = ROLE_QUOTA_SHARES.trainers.dailyWriteLimit;
  const studentCounts = new Map<string, number>();
  (Array.isArray(trainees) ? trainees : []).forEach((t: any) => {
    if (!t || t.status === 'archived' || !t.groupId) return;
    const gid = String(t.groupId);
    studentCounts.set(gid, (studentCounts.get(gid) || 0) + 1);
  });

  const list = Array.isArray(groups) ? groups : [];
  const totalWeighted = list.reduce((sum, g: any) => sum + Math.max(3, studentCounts.get(String(g.id)) || 0), 0) || 1;

  return list.map((g: any) => {
    const id = String(g.id || '');
    const activeStudents = studentCounts.get(id) || 0;
    const weight = Math.max(3, activeStudents);
    const allocatedWrites = Math.max(80, Math.round((weight / totalWeighted) * groupPoolBudget));
    const usedWrites = groupWritesToday[id] || 0;
    return {
      groupId: id,
      groupName: String(g.name || 'مجموعة'),
      activeStudents,
      sharePct: Number(((weight / totalWeighted) * 100).toFixed(1)),
      allocatedWrites,
      usedWrites,
      remainingWrites: Math.max(0, allocatedWrites - usedWrites)
    };
  }).sort((a, b) => b.usedWrites - a.usedWrites || b.activeStudents - a.activeStudents);
}

export function computeDynamicStudentQuotaSummary(trainees: any[] = []) {
  checkDateRollover();
  const activeCount = Math.max(1, (Array.isArray(trainees) ? trainees.filter((t: any) => t && t.status !== 'archived').length : 0));
  const studentPoolBudget = ROLE_QUOTA_SHARES.students.dailyWriteLimit;
  const perStudentDailyWrites = Math.max(5, Math.min(80, Math.floor(studentPoolBudget / activeCount)));
  const totalStudentWritesToday = Object.values(studentWritesToday).reduce((s, v) => s + (Number(v) || 0), 0);
  const topActiveStudents = Object.entries(studentWritesToday)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([studentId, usedWrites]) => ({
      studentId,
      usedWrites,
      dailyLimit: perStudentDailyWrites
    }));

  return {
    activeStudentsCount: activeCount,
    studentPoolBudget,
    perStudentDailyWrites,
    totalStudentWritesToday,
    topActiveStudents
  };
}

export function getRolePoolQuotaMetrics() {
  checkDateRollover();
  return (Object.keys(ROLE_QUOTA_SHARES) as QuotaRolePool[]).map((pool) => {
    const cfg = ROLE_QUOTA_SHARES[pool];
    const used = rolePoolWritesToday[pool] || 0;
    return {
      pool,
      labelAr: cfg.labelAr,
      sharePct: cfg.sharePct,
      dailyWriteLimit: cfg.dailyWriteLimit,
      usedWrites: used,
      remainingWrites: Math.max(0, cfg.dailyWriteLimit - used),
      canBorrow: cfg.canBorrow
    };
  });
}

function getPacificDateKey(now = new Date()): string {
  try {
    const fmt = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Los_Angeles',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    });
    return fmt.format(now);
  } catch {
    return now.toISOString().split('T')[0];
  }
}

function getPacificHourKey(now = new Date()): string {
  return `${getPacificDateKey(now)}-${String(now.getUTCHours()).padStart(2, '0')}`;
}

export function getNextCairoResetTimeLabel(): string {
  try {
    const nextReset = getNextPacificMidnightUtc();
    return nextReset.toLocaleTimeString('ar-EG', {
      timeZone: 'Africa/Cairo',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  } catch {
    return '10:00 ص';
  }
}

export function getNextPacificMidnightUtc(now = new Date()): Date {
  // Find UTC timestamp corresponding to next 00:00 in America/Los_Angeles
  const curPacificDay = getPacificDateKey(now);
  const probe = new Date(now.getTime());
  for (let i = 1; i <= 26; i++) {
    probe.setTime(now.getTime() + i * 3600000);
    if (getPacificDateKey(probe) !== curPacificDay) {
      probe.setUTCMinutes(0, 0, 0);
      return probe;
    }
  }
  return new Date(now.getTime() + 12 * 3600000);
}

const MAX_CLOUD_MEDIA_BYTES = 512 * 1024; // 512 KB max for Firestore inline media; larger files stage in E:\NagahLab media-inbox & archive to Google Drive

const isServerlessRuntime = Boolean(
  process.env.Cloud ||
  process.env.AWS_LAMBDA_FUNCTION_NAME ||
  process.env.VERCEL_ENV ||
  process.cwd().startsWith('/var/task') ||
  process.cwd() === '/'
);
const QUOTA_STATE_FILE = isServerlessRuntime
  ? path.join(os.tmpdir(), 'nagah_data', 'quota_partitions.json')
  : path.join(process.cwd(), 'data', 'quota_partitions.json');

function createEmptyDomainCounters(): Record<QuotaDomain, number> {
  return {
    trainees: 0,
    certificates: 0,
    payments: 0,
    points: 0,
    homework_status: 0,
    grades: 0,
    wall: 0,
    media: 0,
    system: 0,
    attendance: 0,
    lab_live: 0
  };
}

let readsCountToday = 0;
let writesCountToday = 0;
let deletesCountToday = 0;
let domainWritesToday: Record<QuotaDomain, number> = createEmptyDomainCounters();
let currentTrackingDate = getPacificDateKey();
let currentHourKey = getPacificHourKey();
let domainWritesThisHour: Partial<Record<QuotaDomain, number>> = {};
let studentDailyActions: Record<string, { wall_post: number; media_upload: number; homework_upload: number; lastWallAt?: number }> = {};

function loadQuotaStateFromDisk() {
  try {
    if (fs.existsSync(QUOTA_STATE_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(QUOTA_STATE_FILE, 'utf-8'));
      if (parsed && parsed.date === currentTrackingDate) {
        readsCountToday = Number(parsed.readsCountToday) || 0;
        writesCountToday = Number(parsed.writesCountToday) || 0;
        deletesCountToday = Number(parsed.deletesCountToday) || 0;
        domainWritesToday = { ...createEmptyDomainCounters(), ...(parsed.domainWritesToday || {}) };
        if (parsed.rolePoolWritesToday && typeof parsed.rolePoolWritesToday === 'object') {
          rolePoolWritesToday = { ...rolePoolWritesToday, ...parsed.rolePoolWritesToday, lab: 0 };
        }
        if (parsed.trainerWritesToday && typeof parsed.trainerWritesToday === 'object') {
          trainerWritesToday = parsed.trainerWritesToday;
        }
        if (parsed.groupWritesToday && typeof parsed.groupWritesToday === 'object') {
          groupWritesToday = parsed.groupWritesToday;
        }
        if (parsed.studentWritesToday && typeof parsed.studentWritesToday === 'object') {
          studentWritesToday = parsed.studentWritesToday;
        }
        if (parsed.studentDailyActions && typeof parsed.studentDailyActions === 'object') {
          studentDailyActions = parsed.studentDailyActions;
        }
        if (parsed.hourKey === currentHourKey && parsed.domainWritesThisHour) {
          domainWritesThisHour = parsed.domainWritesThisHour;
        }
      }
    }
  } catch {}
}

let lastQuotaPersistAt = 0;
function persistQuotaStateToDisk(force = false) {
  const now = Date.now();
  if (!force && now - lastQuotaPersistAt < 10000) return;
  lastQuotaPersistAt = now;
  try {
    const dir = path.dirname(QUOTA_STATE_FILE);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(
      QUOTA_STATE_FILE,
      JSON.stringify({
        date: currentTrackingDate,
        hourKey: currentHourKey,
        readsCountToday,
        writesCountToday,
        deletesCountToday,
        domainWritesToday,
        domainWritesThisHour,
        rolePoolWritesToday,
        trainerWritesToday,
        groupWritesToday,
        studentWritesToday,
        studentDailyActions
      }),
      'utf-8'
    );
  } catch {}
}

loadQuotaStateFromDisk();

function inferDomainFromDocId(docId: string): QuotaDomain {
  const id = String(docId || '').toLowerCase();
  if (id.includes('point') || id.startsWith('pt_') || id.startsWith('tpts_')) return 'points';
  if (id.includes('homework')) return 'homework_status';
  if (id === 'devices' || id.includes('lab_')) return 'lab_live';
  if (id.includes('attendance')) return 'attendance';
  if (id.includes('payment') || id.includes('expense') || id.includes('settlement') || id.includes('withdrawal') || id.includes('financialarchive')) return 'payments';
  if (id.includes('certificate') || id.includes('cert')) return 'certificates';
  if (id.includes('grade') || id.includes('exam')) return 'grades';
  if (id.includes('trainee') || id.includes('profile')) return 'trainees';
  if (id.includes('wall') || id.includes('notif')) return 'wall';
  if (id.startsWith('media_')) return 'media';
  return 'system';
}

function inferDomainFromCollection(collectionName: string): QuotaDomain {
  const c = String(collectionName || '').toLowerCase();
  if (c.includes('point') || c.includes('badge')) return 'points';
  if (c.includes('homework')) return 'homework_status';
  if (c.includes('attendance')) return 'attendance';
  if (c.includes('payment') || c.includes('expense') || c.includes('settlement') || c.includes('withdrawal') || c.includes('financialarchive')) return 'payments';
  if (c.includes('certificate') || c.includes('attestation')) return 'certificates';
  if (c.includes('grade') || c.includes('exam')) return 'grades';
  if (c.includes('trainee') || c.includes('trainer') || c.includes('user')) return 'trainees';
  if (c.includes('wall') || c.includes('post') || c.includes('comment') || c.includes('message')) return 'wall';
  if (c.includes('media') || c.includes('screenshot')) return 'media';
  return 'system';
}

function isEndOfDayOrFridayCatchupWindowCairo(now = new Date()): boolean {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Africa/Cairo',
      weekday: 'short',
      hour: '2-digit',
      hour12: false
    }).formatToParts(now);
    const weekday = parts.find((p) => p.type === 'weekday')?.value || '';
    const hour = Number(parts.find((p) => p.type === 'hour')?.value || 0) % 24;
    if (weekday === 'Fri') return true;
    // End-of-Day quiet window in Cairo (11:00 PM -> 07:59 AM, right before 10:00 AM Pacific reset)
    if (hour >= 23 || hour < 8) return true;
    return false;
  } catch {
    return now.getDay() === 5;
  }
}

export function getGlobalQuotaPressureSummary() {
  checkDateRollover();
  const readPct = Number(((readsCountToday / DAILY_FREE_READS) * 100).toFixed(2));
  const writePct = Number(((writesCountToday / DAILY_FREE_WRITES) * 100).toFixed(2));
  const deletePct = Number(((deletesCountToday / DAILY_FREE_DELETES) * 100).toFixed(2));
  const peakPct = Math.max(readPct, writePct, deletePct);

  let tier: 'normal' | 'warning_70' | 'elevated_85' | 'critical_95' | 'exhausted' = 'normal';
  if (isQuotaExceeded || isWriteQuotaExceeded || peakPct >= 100) tier = 'exhausted';
  else if (peakPct >= QUOTA_THRESHOLDS_PCT.criticalReserve) tier = 'critical_95';
  else if (peakPct >= QUOTA_THRESHOLDS_PCT.elevated) tier = 'elevated_85';
  else if (peakPct >= QUOTA_THRESHOLDS_PCT.warning) tier = 'warning_70';

  return {
    readPct,
    writePct,
    deletePct,
    peakPct,
    tier,
    isCatchupWindow: isEndOfDayOrFridayCatchupWindowCairo(),
    mediaDeferredToCatchup: peakPct >= QUOTA_THRESHOLDS_PCT.warning && !isEndOfDayOrFridayCatchupWindowCairo(),
    secondaryDeferredToCatchup: peakPct >= QUOTA_THRESHOLDS_PCT.elevated && !isEndOfDayOrFridayCatchupWindowCairo()
  };
}

export function canWriteDomain(domain: QuotaDomain, estimatedUnits = 1): { allowed: boolean; reason?: string; borrowed?: boolean; deferredToQueue?: boolean } {
  checkDateRollover();
  const cfg = DOMAIN_QUOTA_CONFIG[domain] || DOMAIN_QUOTA_CONFIG.system;
  const used = domainWritesToday[domain] || 0;
  const pressure = getGlobalQuotaPressureSummary();

  // Threshold 1 (70%): Defer heavy media uploads to End-of-Day / Friday queue so Finance & Grades never suffer
  if (domain === 'media' && pressure.peakPct >= QUOTA_THRESHOLDS_PCT.warning && !pressure.isCatchupWindow) {
    return {
      allowed: false,
      deferredToQueue: true,
      reason: 'threshold_70_media_deferred_to_eod_friday_queue'
    };
  }

  // Threshold 2 (85%): Defer non-protected Tier 4 domains (wall, attendance, lab_live) to End-of-Day / Friday queue
  if (!cfg.protected && domain !== 'system' && pressure.peakPct >= QUOTA_THRESHOLDS_PCT.elevated && !pressure.isCatchupWindow) {
    return {
      allowed: false,
      deferredToQueue: true,
      reason: `threshold_85_${domain}_deferred_to_eod_friday_queue`
    };
  }

  // Threshold 3 (95%): Lock remaining 5% (1,000 units) strictly for Priority 1-3 Protected Core (Students, Certs, Finance, Grades, Points)
  if (!cfg.protected && pressure.peakPct >= QUOTA_THRESHOLDS_PCT.criticalReserve) {
    return {
      allowed: false,
      deferredToQueue: true,
      reason: 'threshold_95_critical_reserve_locked_for_finance_and_grades'
    };
  }

  // Tiered safety reserves on 20,000 ceiling: Priority 1 gets down to 80 remaining, Priority 2 down to 200, Priority 3 down to 450, Tier 4 stops at 1,000 (95%)
  const safetyBuffer =
    cfg.priority === 1 ? 80 :
    cfg.priority === 2 ? 200 :
    cfg.priority === 3 ? 450 : 1000;

  if (writesCountToday + estimatedUnits >= DAILY_FREE_WRITES - safetyBuffer) {
    return { allowed: false, deferredToQueue: true, reason: `daily_tier${cfg.priority}_safety_reserve_reached` };
  }

  // Hourly pacing for Tier 4 non-critical domains so morning bursts never starve afternoon/evening classes
  const hourlyCap = DOMAIN_HOURLY_PACING_LIMIT[domain];
  if (!cfg.protected && hourlyCap && !pressure.isCatchupWindow) {
    const usedThisHour = domainWritesThisHour[domain] || 0;
    if (usedThisHour + estimatedUnits > hourlyCap) {
      return { allowed: false, deferredToQueue: true, reason: `hourly_pacing_cap:${domain}` };
    }
  }

  // 1. Within allocated domain budget
  if (used + estimatedUnits <= cfg.dailyWriteLimit) {
    return { allowed: true };
  }

  // 2. Dynamic Borrowing ONLY for Protected Tiers 1-3 (Trainees/Certs -> Finances -> Grades/Points/Homework Status)
  if (cfg.protected) {
    const totalRemainingGlobal = Math.max(0, DAILY_FREE_WRITES - writesCountToday);
    if (totalRemainingGlobal > safetyBuffer) {
      return { allowed: true, borrowed: true };
    }
  }

  // 3. Tier 4 domains strictly stop at their daily cap and defer to local outbox / End-of-Day / Friday queue
  return { allowed: false, deferredToQueue: true, reason: `domain_budget_cap:${domain}` };
}

export type StudentActionKind = 'wall_post' | 'media_upload' | 'homework_upload';

export function checkAndConsumeStudentActionQuota(
  studentKey: string,
  kind: StudentActionKind,
  options?: { isStaff?: boolean; consume?: boolean }
): {
  allowed: boolean;
  used: number;
  limit: number;
  remaining: number;
  resetAtCairo: string;
  nextWindowCairo?: string;
  message?: string;
} {
  checkDateRollover();
  const limit = STUDENT_DAILY_LIMITS[kind];
  const resetAtCairo = getNextCairoResetTimeLabel();

  if (options?.isStaff) {
    return { allowed: true, used: 0, limit: 999, remaining: 999, resetAtCairo };
  }

  const safeKey = String(studentKey || 'anonymous').trim().toLowerCase().slice(0, 64);
  if (!studentDailyActions[safeKey]) {
    studentDailyActions[safeKey] = { wall_post: 0, media_upload: 0, homework_upload: 0 };
  }
  const bucket = studentDailyActions[safeKey];
  const used = bucket[kind] || 0;

  // Check hourly domain window for non-critical student uploads so peak hours (2 PM - 11 PM) stay open
  const targetDomain: QuotaDomain = kind === 'wall_post' ? 'wall' : 'media';
  const hourlyCap = DOMAIN_HOURLY_PACING_LIMIT[targetDomain] || 60;
  const usedThisHour = domainWritesThisHour[targetDomain] || 0;
  if (usedThisHour >= hourlyCap) {
    const nextHourDate = new Date();
    nextHourDate.setUTCMinutes(0, 0, 0);
    nextHourDate.setUTCHours(nextHourDate.getUTCHours() + 1);
    const nextWindowCairo = nextHourDate.toLocaleTimeString('ar-EG', {
      timeZone: 'Africa/Cairo',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
    return {
      allowed: false,
      used,
      limit,
      remaining: Math.max(0, limit - used),
      resetAtCairo,
      nextWindowCairo,
      message: `الرفع السحابي مزدحم حالياً للحفاظ على كوتا الحصص والامتحانات. الموعد القادم للرفع: الساعة ${nextWindowCairo} بتوقيت القاهرة.`
    };
  }

  // Cooldown between consecutive wall posts (3 minutes)
  if (kind === 'wall_post' && bucket.lastWallAt && Date.now() - bucket.lastWallAt < 3 * 60 * 1000) {
    const waitMin = Math.max(1, Math.ceil((3 * 60 * 1000 - (Date.now() - bucket.lastWallAt)) / 60000));
    return {
      allowed: false,
      used,
      limit,
      remaining: Math.max(0, limit - used),
      resetAtCairo,
      message: `انتظر ${waitMin} دقيقة قبل نشر منشور جديد للحفاظ على سرعة السحابة.`
    };
  }

  if (used >= limit) {
    const kindLabel = kind === 'wall_post' ? 'المنشورات' : kind === 'homework_upload' ? 'رفع الواجبات' : 'رفع الصور والملفات';
    return {
      allowed: false,
      used,
      limit,
      remaining: 0,
      resetAtCairo,
      message: `وصلت للحد اليومي المسموح في ${kindLabel} (${limit} يومياً لكل طالب). تتجدد مساحتك الساعة ${resetAtCairo} بتوقيت القاهرة.`
    };
  }

  if (options?.consume !== false) {
    bucket[kind] = used + 1;
    if (kind === 'wall_post') bucket.lastWallAt = Date.now();
    domainWritesThisHour[targetDomain] = usedThisHour + 1;
    persistQuotaStateToDisk(true);
  }

  return {
    allowed: true,
    used: bucket[kind],
    limit,
    remaining: Math.max(0, limit - bucket[kind]),
    resetAtCairo
  };
}

function checkDateRollover() {
  const now = new Date();
  const todayPacific = getPacificDateKey(now);
  const curHour = getPacificHourKey(now);

  if (curHour !== currentHourKey) {
    currentHourKey = curHour;
    domainWritesThisHour = {};
  }

  if (todayPacific !== currentTrackingDate) {
    currentTrackingDate = todayPacific;
    readsCountToday = 0;
    writesCountToday = 0;
    deletesCountToday = 0;
    domainWritesToday = createEmptyDomainCounters();
    domainWritesThisHour = {};
    rolePoolWritesToday = { admin: 0, trainers: 0, students: 0, lab: 0, emergency: 0 };
    trainerWritesToday = {};
    groupWritesToday = {};
    studentWritesToday = {};
    studentDailyActions = {};
    persistQuotaStateToDisk(true);
    if (isQuotaExceeded || isReadQuotaExceeded || isWriteQuotaExceeded) {
      isQuotaExceeded = false;
      isReadQuotaExceeded = false;
      isWriteQuotaExceeded = false;
      quotaExceededNoticeTime = 0;
      quotaResetUntilMs = 0;
      readQuotaResetUntilMs = 0;
      writeQuotaResetUntilMs = 0;
      lastQuotaErrorMessage = null;
    }
  }
}

const CLOUD_SYNC_PAUSE_FILE = path.join(
  process.env.NAGAH_LOCAL_DATA_DIR || path.join(process.cwd(), 'data'),
  'cloud_sync_pause.json'
);
let externalCloudSyncPausedCache: boolean | null = null;

export function isExternalCloudSyncPaused(): boolean {
  if (process.env.NAGAH_PAUSE_EXTERNAL_CLOUD_SYNC === '1' || process.env.NAGAH_PAUSE_EXTERNAL_CLOUD_SYNC === 'true') {
    return true;
  }
  if (externalCloudSyncPausedCache !== null) return externalCloudSyncPausedCache;
  try {
    if (fs.existsSync(CLOUD_SYNC_PAUSE_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(CLOUD_SYNC_PAUSE_FILE, 'utf-8'));
      externalCloudSyncPausedCache = Boolean(parsed?.paused);
      return externalCloudSyncPausedCache;
    }
  } catch {}
  externalCloudSyncPausedCache = false;
  return false;
}

export function setExternalCloudSyncPaused(paused: boolean): boolean {
  externalCloudSyncPausedCache = Boolean(paused);
  try {
    fs.mkdirSync(path.dirname(CLOUD_SYNC_PAUSE_FILE), { recursive: true });
    fs.writeFileSync(
      CLOUD_SYNC_PAUSE_FILE,
      JSON.stringify({ paused: externalCloudSyncPausedCache, updatedAt: new Date().toISOString() }, null, 2),
      'utf-8'
    );
  } catch {}
  return externalCloudSyncPausedCache;
}

export function isFirestoreReadBlocked(): boolean {
  if (process.env.NAGAH_DISABLE_FIRESTORE_SYNC === 'true') return true;
  if (isExternalCloudSyncPaused()) return true;
  checkDateRollover();
  const now = Date.now();
  if (isReadQuotaExceeded) {
    const unlockAt = readQuotaResetUntilMs > 0 ? readQuotaResetUntilMs : (quotaExceededNoticeTime + QUOTA_BACKOFF_MS);
    if (now >= unlockAt) {
      isReadQuotaExceeded = false;
      readQuotaResetUntilMs = 0;
      isQuotaExceeded = isWriteQuotaExceeded;
    } else {
      return true;
    }
  }
  if (networkBackoffUntil > now) return true;
  return false;
}

export function isFirestoreWriteBlocked(): boolean {
  if (process.env.NAGAH_DISABLE_FIRESTORE_SYNC === 'true') return true;
  if (isExternalCloudSyncPaused()) return true;
  checkDateRollover();
  const now = Date.now();
  if (isWriteQuotaExceeded) {
    const unlockAt = writeQuotaResetUntilMs > 0 ? writeQuotaResetUntilMs : (quotaExceededNoticeTime + QUOTA_BACKOFF_MS);
    if (now >= unlockAt) {
      isWriteQuotaExceeded = false;
      writeQuotaResetUntilMs = 0;
      isQuotaExceeded = isReadQuotaExceeded;
    } else {
      return true;
    }
  }
  if (networkBackoffUntil > now) return true;
  return false;
}

export function getCloudQuotaStatus(): {
  readBlocked: boolean;
  writeBlocked: boolean;
  resetAtIso: string | null;
  reason: string | null;
} {
  const readBlocked = isFirestoreReadBlocked();
  const writeBlocked = isFirestoreWriteBlocked();
  const resetMs = readQuotaResetUntilMs || writeQuotaResetUntilMs || quotaResetUntilMs || 0;
  return {
    readBlocked,
    writeBlocked,
    resetAtIso: resetMs > 0 ? new Date(resetMs).toISOString() : null,
    reason: readBlocked || writeBlocked ? (lastQuotaErrorMessage || 'تم الوصول للحد اليومي المجاني لقراءة/كتابة قاعدة البيانات السحابية') : null
  };
}

export function isFirestoreBlocked(): boolean {
  checkDateRollover();
  const now = Date.now();
  // Never cancel a genuine Google-reported daily quota lockout based on per-container counters
  if (isQuotaExceeded) {
    const unlockAt = quotaResetUntilMs > 0 ? quotaResetUntilMs : (quotaExceededNoticeTime + QUOTA_BACKOFF_MS);
    if (now >= unlockAt) {
      isQuotaExceeded = false;
      isReadQuotaExceeded = false;
      isWriteQuotaExceeded = false;
      quotaExceededNoticeTime = 0;
      quotaResetUntilMs = 0;
      readQuotaResetUntilMs = 0;
      writeQuotaResetUntilMs = 0;
      lastQuotaErrorMessage = null;
    } else {
      return true;
    }
  }
  if (networkBackoffUntil > now) {
    return true;
  }
  return false;
}

export function handleQuotaExceeded(err: any): boolean {
  if (!err) return false;
  const errMsg = err?.message || String(err);
  const code = err?.code;

  const isReadMetric = errMsg.includes('Free daily read units per project');
  const isWriteMetric = errMsg.includes('Free daily write units per project');

  // Recognize real Google Firestore daily free-tier exhaustion regardless of per-container local counter
  const isGoogleDailyQuotaExhausted =
    isWriteMetric ||
    isReadMetric ||
    errMsg.includes('Free daily') ||
    errMsg.includes('free tier database');

  const isNearDailyCap = writesCountToday >= DAILY_FREE_WRITES * 0.95 || readsCountToday >= DAILY_FREE_READS * 0.95;

  const isExhausted =
    isGoogleDailyQuotaExhausted ||
    ((errMsg.includes('RESOURCE_EXHAUSTED') ||
      errMsg.includes('Quota limit exceeded') ||
      code === 8 ||
      code === 429 ||
      code === 'resource-exhausted') && isNearDailyCap);

  const isTransientBurst =
    errMsg.includes('RESOURCE_EXHAUSTED') ||
    errMsg.includes('Quota limit exceeded') ||
    code === 8 ||
    code === 429 ||
    code === 'resource-exhausted';

  const isTransientNetwork =
    code === 5 ||
    code === 'not-found' ||
    code === 'unavailable' ||
    errMsg.includes('NOT_FOUND') ||
    errMsg.includes('Could not reach Cloud Firestore backend') ||
    errMsg.includes('client is offline') ||
    errMsg.includes('unavailable') ||
    errMsg.includes('FIRESTORE_TIMEOUT') ||
    errMsg.includes('AbortError') ||
    errMsg.includes('TimeoutError');

  if (isExhausted) {
    const resetAt = computeNextPacificMidnightMs();
    const wasAlreadyExceeded = isReadMetric ? isReadQuotaExceeded : isWriteMetric ? isWriteQuotaExceeded : isQuotaExceeded;
    quotaExceededNoticeTime = Date.now();
    lastQuotaErrorMessage = errMsg;
    if (isReadMetric && !isWriteMetric) {
      // Only daily READ units exhausted: keep zero-read direct WRITES (like points/saves) open!
      isReadQuotaExceeded = true;
      readQuotaResetUntilMs = resetAt;
      isQuotaExceeded = isReadQuotaExceeded && isWriteQuotaExceeded;
      quotaResetUntilMs = resetAt;
    } else if (isWriteMetric && !isReadMetric) {
      isWriteQuotaExceeded = true;
      writeQuotaResetUntilMs = resetAt;
      isQuotaExceeded = isReadQuotaExceeded && isWriteQuotaExceeded;
      quotaResetUntilMs = resetAt;
    } else {
      isQuotaExceeded = true;
      isReadQuotaExceeded = true;
      isWriteQuotaExceeded = true;
      quotaResetUntilMs = resetAt;
      readQuotaResetUntilMs = resetAt;
      writeQuotaResetUntilMs = resetAt;
    }
    if (!wasAlreadyExceeded) {
      const resetIso = new Date(resetAt).toISOString();
      const kind = isReadMetric && !isWriteMetric ? 'READ' : isWriteMetric && !isReadMetric ? 'WRITE' : 'DAILY';
      console.warn(`[FirestoreStorage] Daily Firestore ${kind} free-tier quota reached (resets ${resetIso}); running smoothly from local disk & RAM.`);
    }
    return true;
  }

  if (isTransientBurst) {
    // Burst rate limit on a single document or momentary concurrency: cool down for only 3 seconds, do NOT disable network!
    networkBackoffUntil = Date.now() + 3000;
    console.warn('[FirestoreStorage] Momentary Firestore burst rate limit (429/Resource Exhausted). Cooling down for 3s with active auto-retry.');
    return true;
  }

  if (isTransientNetwork) {
    networkBackoffUntil = Date.now() + NETWORK_BACKOFF_MS;
    console.warn(`[FirestoreStorage] Transient Firestore network notice (${errMsg}). Cooling down for 10s without disabling Firestore.`);
    return true;
  }

  return false;
}

export function recordFirestoreRead(count = 1) {
  checkDateRollover();
  readsCountToday += count;
  persistQuotaStateToDisk();
}

export function recordFirestoreWrite(count = 1, domain: QuotaDomain = 'system') {
  checkDateRollover();
  writesCountToday += count;
  domainWritesToday[domain] = (domainWritesToday[domain] || 0) + count;
  persistQuotaStateToDisk();
}

export function recordFirestoreDelete(count = 1) {
  checkDateRollover();
  deletesCountToday += count;
  persistQuotaStateToDisk();
}

// High-frequency or local-only collections: NEVER auto-pushed unless forceManual = true
const TRANSIENT_COLLECTIONS = new Set([
  'devices',
  'deviceCommands',
  'auditLogs',
  'traineeScreenshots',
  'notifications',
  'deletedDeviceIds'
]);

// Core user-approved priority collections for lightweight auto-sync (Students, Finances JSON, Points)
const AUTO_CLOUD_SYNC_COLLECTIONS = new Set([
  'settings',
  'trainees',
  'certificates',
  'payments',
  'expenses',
  'trainerSettlements',
  'ownerWithdrawals',
  'pointTransactions'
]);

// Live Compact Delta Document IDs in `nagah_store` (each typically 1–20 KB vs 170–493 KB full blobs)
const DELTA_DOC_TRAINEE_POINTS = 'trainee_points_delta';
const DELTA_DOC_POINTS_BATCH = 'points_batch_delta';
const DELTA_DOC_POINTS_TX = 'pt_live_delta';
const DELTA_DOC_TRAINEES = 'trainees_live_delta';
const DELTA_DOC_PAYMENTS = 'payments_live_delta';
const DELTA_DOC_HOMEWORK_STATUS = 'homework_status_live_delta';
const DELTA_DOC_ATTENDANCE = 'attendance_live_delta';
const DELTA_DOC_GRADES = 'grades_live_delta';
const DELTA_DOC_WALL = 'wall_live_delta';
const DELTA_DOC_CERTIFICATES = 'certificates_live_delta';
const DELTA_DOC_PROFILES = 'profiles_live_delta';
const DELTA_DOC_NOTIFICATIONS = 'notifications_live_delta';

let cachedTraineePointsDelta: Record<string, { totalPoints: number; points: number; updatedAt: string }> | null = null;
let cachedPtDelta: any[] | null = null;
let cachedTraineesDelta: any[] | null = null;
let cachedPaymentsDelta: { items: any[]; deletedIds: string[] } | null = null;
let cachedHomeworkStatusDelta: Array<{
  id: string;
  traineeId: string;
  assignmentId?: string;
  taskTitle?: string;
  submitted: boolean;
  status: string;
  grade?: number;
  maxGrade?: number;
  submittedAt: string;
}> | null = null;
let cachedAttendanceDelta: { items: any[]; deletedIds: string[] } | null = null;
let cachedGradesDelta: { sessionGrades: any[]; examResults: any[]; deletedSessionGradeIds: string[]; deletedExamResultIds: string[] } | null = null;

export interface WallDeltaPayload {
  wallSettings?: {
    coverTheme?: string;
    coverImage?: string;
    tagline?: string;
    accentColor?: string;
    updatedAt?: string;
  };
  posts: any[];
  deletedPostIds: string[];
  updatedAt?: string;
}

export interface CertificatesDeltaPayload {
  items: any[];
  deletedIds: string[];
}

export interface ProfilesDeltaPayload {
  trainers: Record<string, { photoUrl?: string; coverImage?: string; coverTheme?: string; bio?: string; updatedAt: string }>;
  trainees: Record<string, { photoUrl?: string; coverImage?: string; coverTheme?: string; bio?: string; updatedAt: string }>;
  parents: Record<string, { photoUrl?: string; coverImage?: string; coverTheme?: string; bio?: string; updatedAt: string }>;
}

export interface NotificationsDeltaPayload {
  items: any[];
  readIds: string[];
  readAllBefore?: string;
  clearAllBefore?: string;
  deletedIds: string[];
}

let cachedWallDelta: WallDeltaPayload | null = null;
let lastWallDeltaReadAt = 0;
let cachedCertsDelta: CertificatesDeltaPayload | null = null;
let lastCertsDeltaReadAt = 0;
let cachedProfilesDelta: ProfilesDeltaPayload | null = null;
let lastProfilesDeltaReadAt = 0;
let cachedNotifsDelta: NotificationsDeltaPayload | null = null;
let lastNotifsDeltaReadAt = 0;

const IS_SERVERLESS_STORAGE = Boolean(process.env.Cloud || process.env.AWS_LAMBDA_FUNCTION_NAME || process.env.VERCEL_ENV);
const IS_CLOUD_RUN = Boolean(process.env.K_SERVICE || process.env.CLOUD_RUN_JOB);
const SOCIAL_DELTA_CACHE_TTL_MS = (IS_SERVERLESS_STORAGE || IS_CLOUD_RUN) ? 15000 : 60000;
const DELTA_PREWRITE_SKIP_MS = (IS_SERVERLESS_STORAGE || IS_CLOUD_RUN) ? 0 : 15000;
let lastGradesDeltaSyncAt = 0;
let lastAttendanceDeltaSyncAt = 0;

function stripOversizedDataUri(val: unknown): string {
  if (typeof val !== 'string') return '';
  const trimmed = val.trim();
  if (!trimmed) return '';
  // Never store base64 image blobs inside Firestore delta docs (media files live in /api/media/ or Drive)
  if (trimmed.startsWith('data:') && trimmed.length > 4000) return '';
  return trimmed;
}

function compactWallPostForDelta(post: any): any {
  if (!post || !post.id) return null;
  const compacted: any = {
    ...post,
    authorPhoto: stripOversizedDataUri(post.authorPhoto) || undefined,
    imageUrl: stripOversizedDataUri(post.imageUrl) || undefined,
    comments: Array.isArray(post.comments) ? post.comments.slice(-30) : []
  };
  if (compacted.attachment && typeof compacted.attachment === 'object') {
    const cleanAtt: any = { ...compacted.attachment };
    const cleanUrl = stripOversizedDataUri(cleanAtt.url);
    cleanAtt.url = cleanUrl || cleanAtt.url;
    if (Array.isArray(cleanAtt.slideImages)) {
      cleanAtt.slideImages = cleanAtt.slideImages
        .map((s: any) => stripOversizedDataUri(s))
        .filter(Boolean)
        .slice(0, 20);
    }
    compacted.attachment = cleanAtt;
  }
  return compacted;
}

export function mergeWallPostSmart(existingPost: any, incomingPost: any): any {
  if (!existingPost) return incomingPost;
  if (!incomingPost) return existingPost;

  const exEditTime = new Date(existingPost.editedAt || existingPost.updatedAt || existingPost.createdAt || 0).getTime();
  const inEditTime = new Date(incomingPost.editedAt || incomingPost.updatedAt || incomingPost.createdAt || 0).getTime();
  const preferIncomingBase = inEditTime >= exEditTime;

  const base = preferIncomingBase ? { ...existingPost, ...incomingPost } : { ...incomingPost, ...existingPost };

  // Merge comments by id without ever dropping either side's comments
  const commentMap = new Map<string, any>();
  const deletedCommentIds = new Set<string>([
    ...(Array.isArray(existingPost.deletedCommentIds) ? existingPost.deletedCommentIds : []),
    ...(Array.isArray(incomingPost.deletedCommentIds) ? incomingPost.deletedCommentIds : [])
  ]);
  for (const c of Array.isArray(existingPost.comments) ? existingPost.comments : []) {
    if (c && c.id && !deletedCommentIds.has(c.id)) commentMap.set(c.id, c);
  }
  for (const c of Array.isArray(incomingPost.comments) ? incomingPost.comments : []) {
    if (c && c.id && !deletedCommentIds.has(c.id)) commentMap.set(c.id, c);
  }
  const mergedComments = Array.from(commentMap.values()).sort(
    (a, b) => new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime()
  );

  // Merge reaction counters & likes cleanly
  const mergedReactions: Record<string, number> = {
    ...(existingPost.reactions && typeof existingPost.reactions === 'object' ? existingPost.reactions : {})
  };
  if (incomingPost.reactions && typeof incomingPost.reactions === 'object') {
    for (const [k, v] of Object.entries(incomingPost.reactions)) {
      mergedReactions[k] = Math.max(Number(mergedReactions[k] || 0), Number(v || 0));
    }
  }
  const maxLikes = Math.max(Number(existingPost.likesCount || 0), Number(incomingPost.likesCount || 0));

  // Preserve attachment slideImages / imageUrl if one side lacks them
  let mergedAttachment = base.attachment;
  if (existingPost.attachment || incomingPost.attachment) {
    const primaryAtt = preferIncomingBase ? (incomingPost.attachment || existingPost.attachment) : (existingPost.attachment || incomingPost.attachment);
    const secondaryAtt = preferIncomingBase ? existingPost.attachment : incomingPost.attachment;
    mergedAttachment = {
      ...secondaryAtt,
      ...primaryAtt,
      slideImages:
        Array.isArray(primaryAtt?.slideImages) && primaryAtt.slideImages.length > 0
          ? primaryAtt.slideImages
          : secondaryAtt?.slideImages
    };
  }

  return {
    ...base,
    imageUrl: base.imageUrl || existingPost.imageUrl || incomingPost.imageUrl,
    attachment: mergedAttachment,
    likesCount: maxLikes,
    ...(Object.keys(mergedReactions).length > 0 ? { reactions: mergedReactions } : {}),
    comments: mergedComments,
    commentsCount: mergedComments.length,
    ...(deletedCommentIds.size > 0 ? { deletedCommentIds: Array.from(deletedCommentIds).slice(0, 60) } : {})
  };
}

export async function readWallDeltaFromFirestore(force = false): Promise<WallDeltaPayload | null> {
  if (isFirestoreReadBlocked()) return cachedWallDelta;
  if (!force && cachedWallDelta && Date.now() - lastWallDeltaReadAt < SOCIAL_DELTA_CACHE_TTL_MS) {
    return cachedWallDelta;
  }
  const res = await readDeltaDocSafe(DELTA_DOC_WALL);
  lastWallDeltaReadAt = Date.now();
  if (res.status === 'ok' && res.data && typeof res.data === 'object') {
    cachedWallDelta = {
      wallSettings: res.data.wallSettings && typeof res.data.wallSettings === 'object' ? res.data.wallSettings : undefined,
      posts: Array.isArray(res.data.posts) ? res.data.posts : [],
      deletedPostIds: Array.isArray(res.data.deletedPostIds) ? res.data.deletedPostIds : [],
      updatedAt: res.data.updatedAt
    };
  } else if (res.status === 'not_found') {
    cachedWallDelta = cachedWallDelta || { posts: [], deletedPostIds: [] };
  }
  return cachedWallDelta;
}

export async function syncWallDeltaToFirestore(opts: {
  wallSettings?: WallDeltaPayload['wallSettings'];
  post?: any;
  editPostId?: string;
  editPatch?: any;
  likePostId?: string;
  likeCount?: number;
  reactions?: Record<string, number>;
  commentPostId?: string;
  comment?: any;
  deleteCommentPostId?: string;
  deleteCommentId?: string;
  deletedPostId?: string;
}): Promise<boolean> {
  if (isFirestoreWriteBlocked()) return false;
  try {
    const canReuseWallCache = Boolean(
      cachedWallDelta && DELTA_PREWRITE_SKIP_MS > 0 && Date.now() - lastWallDeltaReadAt < DELTA_PREWRITE_SKIP_MS
    );
    if (!canReuseWallCache) {
      const remoteRes = await readDeltaDocSafe(DELTA_DOC_WALL);
      if (remoteRes.status === 'ok' && remoteRes.data && typeof remoteRes.data === 'object') {
        cachedWallDelta = {
          wallSettings: remoteRes.data.wallSettings && typeof remoteRes.data.wallSettings === 'object' ? remoteRes.data.wallSettings : cachedWallDelta?.wallSettings,
          posts: Array.isArray(remoteRes.data.posts) ? [...remoteRes.data.posts] : [],
          deletedPostIds: Array.isArray(remoteRes.data.deletedPostIds) ? [...remoteRes.data.deletedPostIds] : []
        };
      } else {
        cachedWallDelta = cachedWallDelta || { posts: [], deletedPostIds: [] };
      }
    }
    if (!cachedWallDelta) {
      cachedWallDelta = { posts: [], deletedPostIds: [] };
    }

    if (opts.wallSettings) {
      cachedWallDelta.wallSettings = {
        ...(cachedWallDelta.wallSettings || {}),
        ...opts.wallSettings,
        ...(opts.wallSettings.coverImage !== undefined
          ? { coverImage: opts.wallSettings.coverImage === '' ? '' : stripOversizedDataUri(opts.wallSettings.coverImage) }
          : {}),
        updatedAt: new Date().toISOString()
      };
    }

    if (opts.deletedPostId) {
      cachedWallDelta.posts = cachedWallDelta.posts.filter((p: any) => p && p.id !== opts.deletedPostId);
      if (!cachedWallDelta.deletedPostIds.includes(opts.deletedPostId)) {
        cachedWallDelta.deletedPostIds.unshift(opts.deletedPostId);
        if (cachedWallDelta.deletedPostIds.length > 150) cachedWallDelta.deletedPostIds = cachedWallDelta.deletedPostIds.slice(0, 150);
      }
    }

    if (opts.post && opts.post.id) {
      const compact = compactWallPostForDelta(opts.post);
      if (compact) {
        const idx = cachedWallDelta.posts.findIndex((p: any) => p && p.id === compact.id);
        if (idx >= 0) cachedWallDelta.posts[idx] = mergeWallPostSmart(cachedWallDelta.posts[idx], compact);
        else cachedWallDelta.posts.unshift(compact);
        cachedWallDelta.deletedPostIds = cachedWallDelta.deletedPostIds.filter(id => id !== compact.id);
      }
    }

    if (opts.editPostId && opts.editPatch) {
      const idx = cachedWallDelta.posts.findIndex((p: any) => p && p.id === opts.editPostId);
      if (idx >= 0) {
        const cleanPatch = compactWallPostForDelta({ ...cachedWallDelta.posts[idx], ...opts.editPatch, id: opts.editPostId });
        if (cleanPatch) cachedWallDelta.posts[idx] = mergeWallPostSmart(cachedWallDelta.posts[idx], cleanPatch);
      } else if (opts.editPatch.id) {
        const cleanFull = compactWallPostForDelta(opts.editPatch);
        if (cleanFull) cachedWallDelta.posts.unshift(cleanFull);
      }
    }

    if (opts.likePostId) {
      const found = cachedWallDelta.posts.find((p: any) => p && p.id === opts.likePostId);
      if (found) {
        found.likesCount = typeof opts.likeCount === 'number' ? opts.likeCount : (Number(found.likesCount || 0) + 1);
        if (opts.reactions && typeof opts.reactions === 'object') {
          found.reactions = { ...(found.reactions || {}), ...opts.reactions };
        }
      }
    }

    if (opts.commentPostId && opts.comment) {
      const found = cachedWallDelta.posts.find((p: any) => p && p.id === opts.commentPostId);
      if (found) {
        if (!Array.isArray(found.comments)) found.comments = [];
        if (!found.comments.some((c: any) => c && c.id === opts.comment.id)) {
          found.comments.push(opts.comment);
        }
        found.commentsCount = found.comments.length;
      }
    }

    if (opts.deleteCommentPostId && opts.deleteCommentId) {
      const found = cachedWallDelta.posts.find((p: any) => p && p.id === opts.deleteCommentPostId);
      if (found && Array.isArray(found.comments)) {
        found.comments = found.comments.filter((c: any) => c && c.id !== opts.deleteCommentId);
        found.commentsCount = found.comments.length;
        found.deletedCommentIds = Array.from(new Set([...(found.deletedCommentIds || []), opts.deleteCommentId])).slice(0, 60);
      }
    }

    if (cachedWallDelta.posts.length > 25) {
      cachedWallDelta.posts = cachedWallDelta.posts.slice(0, 25);
    }
    // Enforce tight 60KB payload ceiling on wall_live_delta to keep Firestore Enterprise 1KB/4KB billing ultra-low
    while (cachedWallDelta.posts.length > 1 && JSON.stringify(cachedWallDelta).length > 60000) {
      cachedWallDelta.posts.pop();
    }
    cachedWallDelta.updatedAt = new Date().toISOString();
    lastWallDeltaReadAt = Date.now();
    let ok = await writeDeltaDoc(DELTA_DOC_WALL, cachedWallDelta, 'sync_deltas');
    if (!ok && !isFirestoreWriteBlocked()) {
      await new Promise((r) => setTimeout(r, 600));
      ok = await writeDeltaDoc(DELTA_DOC_WALL, cachedWallDelta, 'sync_deltas');
    }
    return ok;
  } catch (err) {
    handleQuotaExceeded(err);
    return false;
  }
}

export async function syncWallPostsBatchToFirestore(opts: {
  posts?: any[];
  deletedPostIds?: string[];
  wallSettings?: WallDeltaPayload['wallSettings'];
}): Promise<boolean> {
  if (isFirestoreWriteBlocked()) return false;
  try {
    const remoteRes = await readDeltaDocSafe(DELTA_DOC_WALL);
    if (remoteRes.status === 'ok' && remoteRes.data && typeof remoteRes.data === 'object') {
      cachedWallDelta = {
        wallSettings: remoteRes.data.wallSettings && typeof remoteRes.data.wallSettings === 'object' ? remoteRes.data.wallSettings : cachedWallDelta?.wallSettings,
        posts: Array.isArray(remoteRes.data.posts) ? [...remoteRes.data.posts] : [],
        deletedPostIds: Array.isArray(remoteRes.data.deletedPostIds) ? [...remoteRes.data.deletedPostIds] : []
      };
    } else if (remoteRes.status === 'not_found') {
      cachedWallDelta = cachedWallDelta || { posts: [], deletedPostIds: [] };
    } else if (!cachedWallDelta) {
      return false;
    }

    const delSet = new Set<string>([
      ...(cachedWallDelta.deletedPostIds || []),
      ...(Array.isArray(opts.deletedPostIds) ? opts.deletedPostIds : [])
    ]);
    cachedWallDelta.deletedPostIds = Array.from(delSet).slice(0, 150);

    const postMap = new Map<string, any>();
    for (const p of (cachedWallDelta.posts || [])) {
      if (p && p.id && !delSet.has(p.id)) postMap.set(p.id, p);
    }
    for (const lp of (Array.isArray(opts.posts) ? opts.posts.slice(0, 30) : [])) {
      const compact = compactWallPostForDelta(lp);
      if (compact && compact.id && !delSet.has(compact.id)) {
        const existing = postMap.get(compact.id);
        postMap.set(compact.id, existing ? mergeWallPostSmart(existing, compact) : compact);
      }
    }

    cachedWallDelta.posts = Array.from(postMap.values())
      .sort((a, b) => {
        const pinDiff = (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0);
        if (pinDiff !== 0) return pinDiff;
        return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
      })
      .slice(0, 25);

    if (opts.wallSettings) {
      const remTs = new Date(cachedWallDelta.wallSettings?.updatedAt || 0).getTime();
      const locTs = new Date(opts.wallSettings.updatedAt || 0).getTime();
      if (locTs >= remTs) {
        cachedWallDelta.wallSettings = {
          ...(cachedWallDelta.wallSettings || {}),
          ...opts.wallSettings,
          ...(opts.wallSettings.coverImage !== undefined
            ? { coverImage: opts.wallSettings.coverImage === '' ? '' : stripOversizedDataUri(opts.wallSettings.coverImage) }
            : {})
        };
      }
    }

    while (cachedWallDelta.posts.length > 1 && JSON.stringify(cachedWallDelta).length > 60000) {
      cachedWallDelta.posts.pop();
    }
    cachedWallDelta.updatedAt = new Date().toISOString();
    lastWallDeltaReadAt = Date.now();
    return await writeDeltaDoc(DELTA_DOC_WALL, cachedWallDelta, 'sync_deltas');
  } catch (err) {
    handleQuotaExceeded(err);
    return false;
  }
}

export async function readCertificatesDeltaFromFirestore(force = false): Promise<CertificatesDeltaPayload | null> {
  if (isFirestoreReadBlocked()) return cachedCertsDelta;
  if (!force && cachedCertsDelta && Date.now() - lastCertsDeltaReadAt < SOCIAL_DELTA_CACHE_TTL_MS) {
    return cachedCertsDelta;
  }
  const res = await readDeltaDocSafe(DELTA_DOC_CERTIFICATES);
  lastCertsDeltaReadAt = Date.now();
  if (res.status === 'ok' && res.data && typeof res.data === 'object') {
    cachedCertsDelta = {
      items: Array.isArray(res.data.items) ? res.data.items : [],
      deletedIds: Array.isArray(res.data.deletedIds) ? res.data.deletedIds : []
    };
  } else if (res.status === 'not_found') {
    cachedCertsDelta = cachedCertsDelta || { items: [], deletedIds: [] };
  }
  return cachedCertsDelta;
}

export async function syncCertificateDeltaToFirestore(cert?: any, deletedCertId?: string): Promise<boolean> {
  if (isFirestoreWriteBlocked()) return false;
  try {
    const remoteRes = await readDeltaDocSafe(DELTA_DOC_CERTIFICATES);
    if (remoteRes.status === 'ok' && remoteRes.data && typeof remoteRes.data === 'object') {
      cachedCertsDelta = {
        items: Array.isArray(remoteRes.data.items) ? [...remoteRes.data.items] : [],
        deletedIds: Array.isArray(remoteRes.data.deletedIds) ? [...remoteRes.data.deletedIds] : []
      };
    } else {
      cachedCertsDelta = cachedCertsDelta || { items: [], deletedIds: [] };
    }

    if (deletedCertId) {
      cachedCertsDelta.items = cachedCertsDelta.items.filter((c: any) => c && c.id !== deletedCertId);
      if (!cachedCertsDelta.deletedIds.includes(deletedCertId)) {
        cachedCertsDelta.deletedIds.unshift(deletedCertId);
        if (cachedCertsDelta.deletedIds.length > 150) cachedCertsDelta.deletedIds = cachedCertsDelta.deletedIds.slice(0, 150);
      }
    }

    if (cert && cert.id) {
      const compact = {
        ...cert,
        qrCode: stripOversizedDataUri(cert.qrCode) || undefined,
        traineePhoto: stripOversizedDataUri(cert.traineePhoto) || undefined
      };
      const idx = cachedCertsDelta.items.findIndex((c: any) => c && c.id === compact.id);
      if (idx >= 0) cachedCertsDelta.items[idx] = { ...cachedCertsDelta.items[idx], ...compact };
      else cachedCertsDelta.items.unshift(compact);
      cachedCertsDelta.deletedIds = cachedCertsDelta.deletedIds.filter(id => id !== compact.id);
      if (cachedCertsDelta.items.length > 100) cachedCertsDelta.items = cachedCertsDelta.items.slice(0, 100);
    }

    lastCertsDeltaReadAt = Date.now();
    return await writeDeltaDoc(DELTA_DOC_CERTIFICATES, cachedCertsDelta, 'sync_deltas');
  } catch (err) {
    handleQuotaExceeded(err);
    return false;
  }
}

export async function readProfilesDeltaFromFirestore(force = false): Promise<ProfilesDeltaPayload | null> {
  if (isFirestoreReadBlocked()) return cachedProfilesDelta;
  if (!force && cachedProfilesDelta && Date.now() - lastProfilesDeltaReadAt < SOCIAL_DELTA_CACHE_TTL_MS) {
    return cachedProfilesDelta;
  }
  const res = await readDeltaDocSafe(DELTA_DOC_PROFILES);
  lastProfilesDeltaReadAt = Date.now();
  if (res.status === 'ok' && res.data && typeof res.data === 'object') {
    cachedProfilesDelta = {
      trainers: res.data.trainers && typeof res.data.trainers === 'object' ? res.data.trainers : {},
      trainees: res.data.trainees && typeof res.data.trainees === 'object' ? res.data.trainees : {},
      parents: res.data.parents && typeof res.data.parents === 'object' ? res.data.parents : {}
    };
  } else if (res.status === 'not_found') {
    cachedProfilesDelta = cachedProfilesDelta || { trainers: {}, trainees: {}, parents: {} };
  }
  return cachedProfilesDelta;
}

export async function syncProfileDeltaToFirestore(
  bucket: 'trainers' | 'trainees' | 'parents',
  idOrKey: string,
  patch: { photoUrl?: string; coverImage?: string; coverTheme?: string; bio?: string }
): Promise<boolean> {
  if (isFirestoreWriteBlocked() || !idOrKey) return false;
  try {
    const remoteRes = await readDeltaDocSafe(DELTA_DOC_PROFILES);
    if (remoteRes.status === 'ok' && remoteRes.data && typeof remoteRes.data === 'object') {
      cachedProfilesDelta = {
        trainers: { ...(remoteRes.data.trainers || {}) },
        trainees: { ...(remoteRes.data.trainees || {}) },
        parents: { ...(remoteRes.data.parents || {}) }
      };
    } else {
      cachedProfilesDelta = cachedProfilesDelta || { trainers: {}, trainees: {}, parents: {} };
    }

    const cleanPatch: any = { ...(cachedProfilesDelta[bucket][idOrKey] || {}) };
    if (patch.photoUrl !== undefined) cleanPatch.photoUrl = patch.photoUrl === '' ? '' : stripOversizedDataUri(patch.photoUrl);
    if (patch.coverImage !== undefined) cleanPatch.coverImage = patch.coverImage === '' ? '' : stripOversizedDataUri(patch.coverImage);
    if (patch.coverTheme !== undefined) cleanPatch.coverTheme = String(patch.coverTheme).slice(0, 30);
    if (patch.bio !== undefined) cleanPatch.bio = String(patch.bio).slice(0, 180);
    cleanPatch.updatedAt = new Date().toISOString();

    cachedProfilesDelta[bucket][idOrKey] = cleanPatch;
    lastProfilesDeltaReadAt = Date.now();
    return await writeDeltaDoc(DELTA_DOC_PROFILES, cachedProfilesDelta, 'sync_deltas');
  } catch (err) {
    handleQuotaExceeded(err);
    return false;
  }
}

export async function readNotificationsDeltaFromFirestore(force = false): Promise<NotificationsDeltaPayload | null> {
  if (isFirestoreReadBlocked()) return cachedNotifsDelta;
  if (!force && cachedNotifsDelta && Date.now() - lastNotifsDeltaReadAt < SOCIAL_DELTA_CACHE_TTL_MS) {
    return cachedNotifsDelta;
  }
  const res = await readDeltaDocSafe(DELTA_DOC_NOTIFICATIONS);
  lastNotifsDeltaReadAt = Date.now();
  if (res.status === 'ok' && res.data && typeof res.data === 'object') {
    cachedNotifsDelta = {
      items: Array.isArray(res.data.items) ? res.data.items : [],
      readIds: Array.isArray(res.data.readIds) ? res.data.readIds : [],
      readAllBefore: typeof res.data.readAllBefore === 'string' ? res.data.readAllBefore : undefined,
      clearAllBefore: typeof res.data.clearAllBefore === 'string' ? res.data.clearAllBefore : undefined,
      deletedIds: Array.isArray(res.data.deletedIds) ? res.data.deletedIds : []
    };
  } else if (res.status === 'not_found') {
    cachedNotifsDelta = cachedNotifsDelta || { items: [], readIds: [], deletedIds: [] };
  }
  return cachedNotifsDelta;
}

export async function syncNotificationDeltaToFirestore(opts: {
  notification?: any;
  readId?: string;
  readAllBefore?: string;
  clearAllBefore?: string;
  deletedId?: string;
}): Promise<boolean> {
  if (isFirestoreWriteBlocked()) return false;
  try {
    const remoteRes = await readDeltaDocSafe(DELTA_DOC_NOTIFICATIONS);
    if (remoteRes.status === 'ok' && remoteRes.data && typeof remoteRes.data === 'object') {
      cachedNotifsDelta = {
        items: Array.isArray(remoteRes.data.items) ? [...remoteRes.data.items] : [],
        readIds: Array.isArray(remoteRes.data.readIds) ? [...remoteRes.data.readIds] : [],
        readAllBefore: typeof remoteRes.data.readAllBefore === 'string' ? remoteRes.data.readAllBefore : undefined,
        clearAllBefore: typeof remoteRes.data.clearAllBefore === 'string' ? remoteRes.data.clearAllBefore : undefined,
        deletedIds: Array.isArray(remoteRes.data.deletedIds) ? [...remoteRes.data.deletedIds] : []
      };
    } else {
      cachedNotifsDelta = cachedNotifsDelta || { items: [], readIds: [], deletedIds: [] };
    }

    if (opts.clearAllBefore) {
      cachedNotifsDelta.clearAllBefore = opts.clearAllBefore;
      const cutoff = new Date(opts.clearAllBefore).getTime();
      cachedNotifsDelta.items = cachedNotifsDelta.items.filter(
        (n: any) => n && new Date(n.createdAt || 0).getTime() > cutoff
      );
    }

    if (opts.notification && opts.notification.id) {
      const idx = cachedNotifsDelta.items.findIndex((n: any) => n && n.id === opts.notification.id);
      if (idx >= 0) cachedNotifsDelta.items[idx] = opts.notification;
      else cachedNotifsDelta.items.unshift(opts.notification);
      if (cachedNotifsDelta.items.length > 60) cachedNotifsDelta.items = cachedNotifsDelta.items.slice(0, 60);
    }

    if (opts.readId) {
      if (!cachedNotifsDelta.readIds.includes(opts.readId)) {
        cachedNotifsDelta.readIds.unshift(opts.readId);
        if (cachedNotifsDelta.readIds.length > 200) cachedNotifsDelta.readIds = cachedNotifsDelta.readIds.slice(0, 200);
      }
      const found = cachedNotifsDelta.items.find((n: any) => n && n.id === opts.readId);
      if (found) {
        found.read = true;
        found.isRead = true;
      }
    }

    if (opts.readAllBefore) {
      cachedNotifsDelta.readAllBefore = opts.readAllBefore;
      const cutoff = new Date(opts.readAllBefore).getTime();
      cachedNotifsDelta.items.forEach((n: any) => {
        if (n && new Date(n.createdAt || 0).getTime() <= cutoff) {
          n.read = true;
          n.isRead = true;
        }
      });
    }

    if (opts.deletedId) {
      cachedNotifsDelta.items = cachedNotifsDelta.items.filter((n: any) => n && n.id !== opts.deletedId);
      if (!cachedNotifsDelta.deletedIds.includes(opts.deletedId)) {
        cachedNotifsDelta.deletedIds.unshift(opts.deletedId);
        if (cachedNotifsDelta.deletedIds.length > 150) cachedNotifsDelta.deletedIds = cachedNotifsDelta.deletedIds.slice(0, 150);
      }
    }

    lastNotifsDeltaReadAt = Date.now();
    return await writeDeltaDoc(DELTA_DOC_NOTIFICATIONS, cachedNotifsDelta, DELTA_DOC_NOTIFICATIONS);
  } catch (err) {
    handleQuotaExceeded(err);
    return false;
  }
}

type RestReadResult =
  | { status: 'ok'; fields: Record<string, any> }
  | { status: 'not_found' }
  | { status: 'error'; error: any; httpStatus?: number };

async function restReadDoc(docId: string, timeoutMs = 5000, fieldMask?: string[]): Promise<RestReadResult> {
  if (isFirestoreReadBlocked()) {
    return { status: 'error', error: new Error('Firestore read quota backoff active') };
  }
  const projectId = process.env.FIREBASE_PROJECT_ID || firebaseConfig?.projectId || 'booming-list-379600';
  const apiKey = firebaseConfig?.apiKey || '';
  const adminToken = await getFirestoreAdminAccessToken();
  const queryParams: string[] = [];
  if (!adminToken && apiKey) {
    queryParams.push(`key=${encodeURIComponent(apiKey)}`);
  }
  if (Array.isArray(fieldMask) && fieldMask.length > 0) {
    for (const fm of fieldMask) {
      if (fm) queryParams.push(`mask.fieldPaths=${encodeURIComponent(fm)}`);
    }
  }
  const qs = queryParams.length > 0 ? `?${queryParams.join('&')}` : '';
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/${encodeURIComponent(FIRESTORE_DATABASE_ID)}/documents/nagah_store/${encodeURIComponent(docId)}${qs}`;
  const headers: Record<string, string> = {};
  if (adminToken) {
    headers.Authorization = `Bearer ${adminToken}`;
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { method: 'GET', headers, signal: controller.signal });
    if (res.status === 404) {
      recordFirestoreRead(1);
      return { status: 'not_found' };
    }
    if (!res.ok) {
      let errBody: any = null;
      try { errBody = await res.json(); } catch {}
      const msg = errBody?.error?.message || `HTTP_${res.status}`;
      const status = errBody?.error?.status || '';
      const err: any = new Error(msg);
      err.code = (res.status === 429 || status === 'RESOURCE_EXHAUSTED') ? 'resource-exhausted' : res.status;
      const handled = handleQuotaExceeded(err);
      if (!handled) {
        console.warn(`[FirestoreStorage] REST read failed for ${docId} (${res.status}): ${msg}`);
      }
      return { status: 'error', error: err, httpStatus: res.status };
    }
    const rawText = await res.text();
    const rawBytes = Buffer.byteLength(rawText, 'utf8');
    // Firestore Enterprise bills 1 read unit per 4 KiB read (minimum 1)
    const billableReadUnits = Math.max(1, Math.ceil(rawBytes / 4096));
    recordFirestoreRead(billableReadUnits);
    const body: any = rawText ? JSON.parse(rawText) : {};
    return { status: 'ok', fields: body?.fields || {} };
  } catch (err: any) {
    handleQuotaExceeded(err);
    return { status: 'error', error: err };
  } finally {
    clearTimeout(timer);
  }
}

async function readDeltaDocSafe(docId: string): Promise<{ status: 'ok'; data: any } | { status: 'not_found' } | { status: 'error' }> {
  if (isFirestoreReadBlocked()) return { status: 'error' };
  const res = await restReadDoc(docId, 5000);
  if (res.status === 'not_found') return { status: 'not_found' };
  if (res.status === 'error') return { status: 'error' };
  const rawPayload = res.fields?.payload?.stringValue;
  if (!rawPayload) return { status: 'not_found' };
  try {
    const enc = res.fields?.encoding?.stringValue || 'plain';
    const jsonStr = enc === 'gzip+base64'
      ? zlib.gunzipSync(Buffer.from(rawPayload, 'base64')).toString('utf8')
      : rawPayload;
    return { status: 'ok', data: JSON.parse(jsonStr) };
  } catch (parseErr) {
    console.warn(`[FirestoreStorage] Corrupted delta JSON in ${docId}:`, parseErr);
    return { status: 'error' };
  }
}

async function readDeltaDoc(docId: string): Promise<any | null> {
  const res = await readDeltaDocSafe(docId);
  return res.status === 'ok' ? res.data : null;
}

let cachedSyncMetaColVersions: Record<string, number> = {};
let lastSyncMetaReadAt = 0;
let lastSyncMetaWriteAt = 0;
const SYNC_META_READ_CACHE_MS = 120 * 1000;
// Coalesce sync_meta heartbeats on long-lived servers (45s) AND burst-coalesce within same serverless invocation (2.5s)
const SYNC_META_WRITE_COALESCE_MS = IS_SERVERLESS_STORAGE ? 2500 : 45 * 1000;

export async function updateSyncMetaHeartbeat(collections: string[], labelOverride?: string): Promise<void> {
  if (isFirestoreWriteBlocked()) return;
  const now = Date.now();
  const validCols = (collections || []).filter(Boolean);
  for (const c of validCols) {
    cachedSyncMetaColVersions[c] = Math.max(cachedSyncMetaColVersions[c] || 0, now);
  }
  if (SYNC_META_WRITE_COALESCE_MS > 0 && now - lastSyncMetaWriteAt < SYNC_META_WRITE_COALESCE_MS) {
    return;
  }
  // Read & merge remote colVersions ONLY on cold boot (when cachedSyncMetaColVersions has <= 2 keys) or every 10 minutes
  if (!isFirestoreReadBlocked() && (Object.keys(cachedSyncMetaColVersions).length <= 2 || now - lastSyncMetaReadAt > 10 * 60 * 1000)) {
    try {
      const remoteMeta = await restReadDoc('sync_meta', 3000);
      lastSyncMetaReadAt = now;
      if (remoteMeta.status === 'ok') {
        const rawPayload = remoteMeta.fields?.payload?.stringValue;
        if (rawPayload) {
          try {
            const parsed = JSON.parse(rawPayload);
            if (parsed && typeof parsed.colVersions === 'object') {
              for (const [k, v] of Object.entries(parsed.colVersions)) {
                const num = Number(v || 0);
                if (num > (cachedSyncMetaColVersions[k] || 0)) {
                  cachedSyncMetaColVersions[k] = num;
                }
              }
            }
          } catch {}
        }
      }
    } catch {}
  }
  const primaryLabel = labelOverride || validCols[validCols.length - 1] || 'sync_deltas';
  try {
    const metaPayloadStr = JSON.stringify({ colVersions: cachedSyncMetaColVersions });
    await restWriteDoc('sync_meta', {
      lastUpdatedCollection: { stringValue: primaryLabel.slice(0, 80) },
      lastCollection: { stringValue: primaryLabel.slice(0, 80) },
      payload: { stringValue: metaPayloadStr },
      updatedAt: { integerValue: String(now) },
      version: { integerValue: String(now) }
    }, 4500);
    lastSyncMetaWriteAt = now;
    recordFirestoreWrite(Math.max(1, Math.ceil(Buffer.byteLength(metaPayloadStr, 'utf8') / 1024)), 'system');
  } catch (metaErr: any) {
    if (!handleQuotaExceeded(metaErr)) {
      console.warn('[FirestoreStorage] sync_meta update failed:', metaErr?.message || metaErr);
    }
  }
}

async function writeDeltaDoc(docId: string, payloadObj: any, collectionLabel: string, updateSyncMeta = true): Promise<boolean> {
  if (isFirestoreWriteBlocked()) return false;
  const domain = inferDomainFromDocId(docId);
  try {
    const now = Date.now();
    const serialized = JSON.stringify(payloadObj);
    let payloadToStore = serialized;
    let encoding = 'plain';
    if (Buffer.byteLength(serialized, 'utf8') >= 2048) {
      try {
        const compressedB64 = zlib.gzipSync(Buffer.from(serialized, 'utf8'), { level: 9 }).toString('base64');
        if (compressedB64.length < serialized.length * 0.9) {
          payloadToStore = compressedB64;
          encoding = 'gzip+base64';
        }
      } catch {}
    }
    const storedBytes = Buffer.byteLength(payloadToStore, 'utf8');
    const estUnits = Math.max(1, Math.ceil(storedBytes / 1024));
    const gate = canWriteDomain(domain, estUnits);
    if (!gate.allowed) {
      console.warn(`[FirestoreQuotaPartition] Blocked ${docId} (${gate.reason}) to protect critical pools (points, attendance, payments, certificates).`);
      return false;
    }
    await restWriteDoc(docId, {
      payload: { stringValue: payloadToStore },
      encoding: { stringValue: encoding },
      isDelta: { booleanValue: true },
      updatedAt: { integerValue: String(now) }
    }, 6000);
    recordFirestoreWrite(estUnits, domain);

    if (updateSyncMeta && !isFirestoreWriteBlocked()) {
      await updateSyncMetaHeartbeat(['sync_deltas', docId], collectionLabel);
    }
    return true;
  } catch (err: any) {
    if (!handleQuotaExceeded(err)) {
      console.error(`[FirestoreStorage] Delta write failed for ${docId}:`, err?.code || '', err?.message || err);
    }
    return false;
  }
}

const DIRECT_POINTS_PREFIX = 'tpts_';
const pendingDirectPointsTimers = new Map<string, ReturnType<typeof setTimeout>>();
const pendingDirectPointsPayloads = new Map<string, { id: string; p: number; u: string; tx?: { id: string; p: number; r: string; d: string } }>();
const pendingPointsMetaDocIds = new Set<string>();
let pendingPointsMetaTimer: ReturnType<typeof setTimeout> | null = null;

function queuePointsMetaHeartbeat(docId: string, flushNow = false) {
  pendingPointsMetaDocIds.add(docId);
  if (isFirestoreWriteBlocked()) return;
  if (flushNow) {
    if (pendingPointsMetaTimer) {
      clearTimeout(pendingPointsMetaTimer);
      pendingPointsMetaTimer = null;
    }
    const batch = Array.from(pendingPointsMetaDocIds);
    pendingPointsMetaDocIds.clear();
    if (batch.length > 0) {
      updateSyncMetaHeartbeat(['sync_deltas', ...batch], 'points_direct').catch(() => {});
    }
    return;
  }
  if (!pendingPointsMetaTimer) {
    pendingPointsMetaTimer = setTimeout(() => {
      pendingPointsMetaTimer = null;
      const batch = Array.from(pendingPointsMetaDocIds);
      pendingPointsMetaDocIds.clear();
      if (batch.length > 0 && !isFirestoreWriteBlocked()) {
        updateSyncMetaHeartbeat(['sync_deltas', ...batch], 'points_direct').catch(() => {});
      }
    }, 2000);
  }
}

function toSafeStudentDocId(traineeId: string): string | null {
  const clean = String(traineeId || '').trim().replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 80);
  if (!clean) return null;
  return `${DIRECT_POINTS_PREFIX}${clean}`;
}

/**
 * Direct 1-READ-UNIT lookup for a single student's latest points (never scans the table).
 */
export async function readTraineePointsDirect(traineeId: string): Promise<{ totalPoints: number; points: number; updatedAt: string; lastTx?: any } | null> {
  if (isFirestoreReadBlocked()) return null;
  const docId = toSafeStudentDocId(traineeId);
  if (!docId) return null;
  try {
    const res = await restReadDoc(docId, 3500);
    if (res.status === 'ok' && res.fields?.payload?.stringValue) {
      const parsed = JSON.parse(res.fields.payload.stringValue);
      if (parsed && typeof parsed.p === 'number') {
        return {
          totalPoints: parsed.p,
          points: parsed.p,
          updatedAt: String(parsed.u || new Date().toISOString()),
          lastTx: parsed.tx
            ? {
                id: parsed.tx.id,
                traineeId,
                points: parsed.tx.p,
                reason: parsed.tx.r,
                date: parsed.tx.d
              }
            : undefined
        };
      }
    }
    return null;
  } catch {
    return null;
  }
}

async function flushDirectStudentPoints(docId: string, flushMetaImmediately = false): Promise<boolean> {
  const entry = pendingDirectPointsPayloads.get(docId);
  pendingDirectPointsTimers.delete(docId);
  if (!entry || isFirestoreWriteBlocked()) return false;
  pendingDirectPointsPayloads.delete(docId);

  const gate = canWriteDomain('points', 1);
  if (!gate.allowed) {
    console.warn(`[FirestoreQuotaPartition] Skipped direct points write ${docId}: ${gate.reason}`);
    return false;
  }
  try {
    const serialized = JSON.stringify(entry);
    // Keep strictly under 1KB so Firestore Enterprise charges EXACTLY 1 write unit per student slot
    await restWriteDoc(docId, {
      payload: { stringValue: serialized },
      updatedAt: { integerValue: String(Date.now()) }
    }, 5000);
    recordFirestoreWrite(Math.max(1, Math.ceil(Buffer.byteLength(serialized, 'utf8') / 1024)), 'points');

    // Keep cached local override map fresh for same-container merges without rewriting shared blob docs
    if (!cachedTraineePointsDelta) cachedTraineePointsDelta = {};
    cachedTraineePointsDelta[entry.id] = {
      totalPoints: entry.p,
      points: entry.p,
      updatedAt: entry.u
    };

    // Always record EVERY modified tpts_<id> doc in sync_meta (coalesced into 1 write) so other containers read it!
    queuePointsMetaHeartbeat(docId, flushMetaImmediately);
    return true;
  } catch (err: any) {
    if (!handleQuotaExceeded(err)) {
      console.error(`[FirestoreStorage] Direct points write failed for ${docId}:`, err?.code || '', err?.message || err);
    }
    return false;
  }
}

/**
 * Direct Per-Student 1-Unit Cloud Sync (0 READS + 1 WRITE UNIT per student, < 300 bytes!)
 * Works even when daily READ quota is exhausted because restWriteDoc performs 0 reads.
 */
export async function syncPointsDeltaToFirestore(
  affectedTrainees: Array<{ id: string; totalPoints?: number; points?: number; updatedAt?: string }>,
  newTransactions: any[] = []
): Promise<boolean> {
  if (isFirestoreWriteBlocked()) return false;
  if (!Array.isArray(affectedTrainees) || affectedTrainees.length === 0) {
    return true;
  }

  try {
    const txByTrainee = new Map<string, any>();
    if (Array.isArray(newTransactions)) {
      for (const tx of newTransactions) {
        if (tx && tx.traineeId && !txByTrainee.has(tx.traineeId)) {
          txByTrainee.set(tx.traineeId, tx);
        }
      }
    }

    const isCloudContainer = Boolean(
      process.env.NODE_ENV === 'production' ||
      process.env.K_SERVICE ||
      process.env.Cloud ||
      process.env.AWS_LAMBDA_FUNCTION_NAME
    );

    const immediateFlushIds: string[] = [];
    for (const t of affectedTrainees) {
      if (!t || !t.id) continue;
      const docId = toSafeStudentDocId(t.id);
      if (!docId) continue;
      const pts = Number(t.totalPoints !== undefined ? t.totalPoints : (t.points || 0));
      const tx = txByTrainee.get(t.id);
      const compactPayload = {
        id: t.id,
        p: pts,
        u: t.updatedAt || new Date().toISOString(),
        ...(tx
          ? {
              tx: {
                id: String(tx.id || `pt-${Date.now()}`).slice(0, 48),
                p: Number(tx.points || 0),
                r: String(tx.reason || '').slice(0, 80),
                d: String(tx.date || tx.createdAt || new Date().toISOString()).slice(0, 32)
              }
            }
          : pendingDirectPointsPayloads.get(docId)?.tx
          ? { tx: pendingDirectPointsPayloads.get(docId)?.tx }
          : {})
      };
      pendingDirectPointsPayloads.set(docId, compactPayload);

      // Update local in-memory cache immediately
      if (!cachedTraineePointsDelta) cachedTraineePointsDelta = {};
      cachedTraineePointsDelta[t.id] = { totalPoints: pts, points: pts, updatedAt: compactPayload.u };

      if (pendingDirectPointsTimers.has(docId)) {
        clearTimeout(pendingDirectPointsTimers.get(docId)!);
      }
      // On Cloud Run / production / batches: flush synchronously before response returns so logout/restart never drops points!
      if (isCloudContainer || affectedTrainees.length > 1) {
        immediateFlushIds.push(docId);
      } else {
        const timer = setTimeout(() => {
          flushDirectStudentPoints(docId, false).catch(() => {});
        }, 1000);
        pendingDirectPointsTimers.set(docId, timer);
      }
    }

    if (immediateFlushIds.length > 0) {
      const results = await Promise.all(immediateFlushIds.map((docId) => flushDirectStudentPoints(docId, false)));
      queuePointsMetaHeartbeat(immediateFlushIds[immediateFlushIds.length - 1], true);
      return results.some(Boolean);
    }

    return true;
  } catch (err) {
    handleQuotaExceeded(err);
    return false;
  }
}

/**
 * Ultra-lightweight Cloud sync for newly created or financially updated Trainee (~1–4 KB vs 170 KB!)
 * Always performs a fast read-merge-write against Firestore so Dev & Shared instances never overwrite each other.
 */
export async function syncTraineeDeltaToFirestore(trainee: any): Promise<boolean> {
  if (isFirestoreWriteBlocked() || !trainee || !trainee.id) return false;
  try {
    const remoteRes = await readDeltaDocSafe(DELTA_DOC_TRAINEES);
    let baseList: any[] = [];
    if (remoteRes.status === 'ok' && Array.isArray(remoteRes.data)) {
      baseList = [...remoteRes.data];
      // Preserve any locally cached entries not yet reflected in remote
      if (Array.isArray(cachedTraineesDelta)) {
        const remoteIds = new Set(baseList.map((x: any) => x?.id).filter(Boolean));
        for (const localItem of cachedTraineesDelta) {
          if (localItem && localItem.id && !remoteIds.has(localItem.id)) {
            baseList.push(localItem);
          }
        }
      }
    } else if (remoteRes.status === 'not_found') {
      baseList = Array.isArray(cachedTraineesDelta) ? [...cachedTraineesDelta] : [];
    } else {
      // Transient read error: only proceed if we already have a populated local cache; never wipe remote with a 1-item list
      if (!Array.isArray(cachedTraineesDelta) || cachedTraineesDelta.length === 0) {
        console.warn('[FirestoreStorage] Aborting trainee delta write because remote delta could not be read safely.');
        return false;
      }
      baseList = [...cachedTraineesDelta];
    }

    const cleanList = sanitizeForFirestore('trainees', [trainee]);
    const cleanTrainee = Array.isArray(cleanList) && cleanList[0] ? cleanList[0] : trainee;
    const stampedTrainee = { ...cleanTrainee, updatedAt: cleanTrainee.updatedAt || new Date().toISOString() };
    const idx = baseList.findIndex((t: any) => t && t.id === stampedTrainee.id);
    if (idx >= 0) {
      baseList[idx] = { ...baseList[idx], ...stampedTrainee };
    } else {
      baseList.unshift(stampedTrainee);
    }
    if (baseList.length > 45) {
      baseList = baseList.slice(0, 45);
    }
    cachedTraineesDelta = baseList;
    return await writeDeltaDoc(DELTA_DOC_TRAINEES, cachedTraineesDelta, 'sync_deltas');
  } catch (err) {
    handleQuotaExceeded(err);
    return false;
  }
}

/**
 * Remove an intentionally deleted trainee from the live delta document so it does not resurface.
 */
export async function removeTraineeDeltaFromFirestore(traineeId: string): Promise<boolean> {
  if (isFirestoreWriteBlocked() || !traineeId) return false;
  try {
    const remoteRes = await readDeltaDocSafe(DELTA_DOC_TRAINEES);
    if (remoteRes.status !== 'ok' || !Array.isArray(remoteRes.data)) {
      if (Array.isArray(cachedTraineesDelta)) {
        cachedTraineesDelta = cachedTraineesDelta.filter((t: any) => t && t.id !== traineeId);
      }
      return true;
    }
    const filtered = remoteRes.data.filter((t: any) => t && t.id !== traineeId);
    if (filtered.length === remoteRes.data.length) {
      cachedTraineesDelta = filtered;
      return true;
    }
    cachedTraineesDelta = filtered;
    return await writeDeltaDoc(DELTA_DOC_TRAINEES, cachedTraineesDelta, 'sync_deltas');
  } catch (err) {
    handleQuotaExceeded(err);
    return false;
  }
}

/**
 * Ultra-lightweight Cloud sync for Payments (create/update/delete, ~0.5–3 KB!)
 */
export async function syncPaymentDeltaToFirestore(payment?: any, deletedPaymentId?: string): Promise<boolean> {
  if (isFirestoreWriteBlocked()) return false;
  try {
    const remoteRes = await readDeltaDocSafe(DELTA_DOC_PAYMENTS);
    if (remoteRes.status === 'ok' && remoteRes.data && typeof remoteRes.data === 'object') {
      cachedPaymentsDelta = {
        items: Array.isArray(remoteRes.data.items) ? [...remoteRes.data.items] : [],
        deletedIds: Array.isArray(remoteRes.data.deletedIds) ? [...remoteRes.data.deletedIds] : []
      };
    } else if (remoteRes.status === 'not_found') {
      cachedPaymentsDelta = cachedPaymentsDelta || { items: [], deletedIds: [] };
    } else if (!cachedPaymentsDelta) {
      return false;
    }

    if (payment && payment.id) {
      const idx = cachedPaymentsDelta.items.findIndex((p: any) => p && p.id === payment.id);
      if (idx >= 0) {
        cachedPaymentsDelta.items[idx] = payment;
      } else {
        cachedPaymentsDelta.items.unshift(payment);
      }
      cachedPaymentsDelta.deletedIds = cachedPaymentsDelta.deletedIds.filter(id => id !== payment.id);
      if (cachedPaymentsDelta.items.length > 200) {
        cachedPaymentsDelta.items = cachedPaymentsDelta.items.slice(0, 200);
      }
    }

    if (deletedPaymentId) {
      cachedPaymentsDelta.items = cachedPaymentsDelta.items.filter((p: any) => p && p.id !== deletedPaymentId);
      if (!cachedPaymentsDelta.deletedIds.includes(deletedPaymentId)) {
        cachedPaymentsDelta.deletedIds.unshift(deletedPaymentId);
        if (cachedPaymentsDelta.deletedIds.length > 250) {
          cachedPaymentsDelta.deletedIds = cachedPaymentsDelta.deletedIds.slice(0, 250);
        }
      }
    }

    return await writeDeltaDoc(DELTA_DOC_PAYMENTS, cachedPaymentsDelta, 'sync_deltas');
  } catch (err) {
    handleQuotaExceeded(err);
    return false;
  }
}

/**
 * Atomic Batch Cloud sync for multiple Payments at once (1 read + 1 write, zero race conditions!).
 */
export async function syncPaymentsBatchDeltaToFirestore(
  payments: any[] = [],
  deletedPaymentIds: string[] = []
): Promise<boolean> {
  if (isFirestoreWriteBlocked()) return false;
  const validPayments = (payments || []).filter((p) => p && p.id);
  const validDeleted = (deletedPaymentIds || []).filter(Boolean);
  if (validPayments.length === 0 && validDeleted.length === 0) return true;
  try {
    const remoteRes = await readDeltaDocSafe(DELTA_DOC_PAYMENTS);
    if (remoteRes.status === 'ok' && remoteRes.data && typeof remoteRes.data === 'object') {
      cachedPaymentsDelta = {
        items: Array.isArray(remoteRes.data.items) ? [...remoteRes.data.items] : [],
        deletedIds: Array.isArray(remoteRes.data.deletedIds) ? [...remoteRes.data.deletedIds] : []
      };
    } else if (remoteRes.status === 'not_found') {
      cachedPaymentsDelta = cachedPaymentsDelta || { items: [], deletedIds: [] };
    } else if (!cachedPaymentsDelta) {
      cachedPaymentsDelta = { items: [], deletedIds: [] };
    }

    const delSet = new Set(validDeleted);
    if (delSet.size > 0) {
      cachedPaymentsDelta.items = cachedPaymentsDelta.items.filter((p: any) => p && !delSet.has(p.id));
      for (const delId of validDeleted) {
        if (!cachedPaymentsDelta.deletedIds.includes(delId)) {
          cachedPaymentsDelta.deletedIds.unshift(delId);
        }
      }
      if (cachedPaymentsDelta.deletedIds.length > 250) {
        cachedPaymentsDelta.deletedIds = cachedPaymentsDelta.deletedIds.slice(0, 250);
      }
    }

    for (const payment of validPayments) {
      const idx = cachedPaymentsDelta.items.findIndex((p: any) => p && p.id === payment.id);
      if (idx >= 0) {
        cachedPaymentsDelta.items[idx] = payment;
      } else {
        cachedPaymentsDelta.items.unshift(payment);
      }
      cachedPaymentsDelta.deletedIds = cachedPaymentsDelta.deletedIds.filter((id) => id !== payment.id);
    }

    if (cachedPaymentsDelta.items.length > 250) {
      cachedPaymentsDelta.items = cachedPaymentsDelta.items.slice(0, 250);
    }

    return await writeDeltaDoc(DELTA_DOC_PAYMENTS, cachedPaymentsDelta, 'payments', true);
  } catch (err) {
    handleQuotaExceeded(err);
    return false;
  }
}

/**
 * Atomic Batch Cloud sync for multiple Trainees at once (1 read + 1 write, zero race conditions!).
 */
export async function syncTraineesBatchDeltaToFirestore(trainees: any[] = []): Promise<boolean> {
  if (isFirestoreWriteBlocked()) return false;
  const validTrainees = (trainees || []).filter((t) => t && t.id);
  if (validTrainees.length === 0) return true;
  try {
    const remoteRes = await readDeltaDocSafe(DELTA_DOC_TRAINEES);
    let baseList: any[] = [];
    if (remoteRes.status === 'ok') {
      if (Array.isArray(remoteRes.data)) {
        baseList = [...remoteRes.data];
      } else if (remoteRes.data && typeof remoteRes.data === 'object') {
        baseList = Object.values(remoteRes.data).filter((x: any) => x && x.id);
      }
    } else if (remoteRes.status === 'not_found') {
      baseList = Array.isArray(cachedTraineesDelta) ? [...cachedTraineesDelta] : [];
    } else if (Array.isArray(cachedTraineesDelta) && cachedTraineesDelta.length > 0) {
      baseList = [...cachedTraineesDelta];
    }

    const sanitizedList = sanitizeForFirestore('trainees', validTrainees);
    const nowIso = new Date().toISOString();
    for (const rawT of (Array.isArray(sanitizedList) ? sanitizedList : validTrainees)) {
      if (!rawT || !rawT.id) continue;
      const stamped = { ...rawT, updatedAt: rawT.updatedAt || nowIso };
      const idx = baseList.findIndex((t: any) => t && t.id === stamped.id);
      if (idx >= 0) {
        baseList[idx] = { ...baseList[idx], ...stamped };
      } else {
        baseList.unshift(stamped);
      }
    }

    if (baseList.length > 80) {
      baseList = baseList.slice(0, 80);
    }
    cachedTraineesDelta = baseList;
    return await writeDeltaDoc(DELTA_DOC_TRAINEES, cachedTraineesDelta, 'trainees', true);
  } catch (err) {
    handleQuotaExceeded(err);
    return false;
  }
}

/**
 * Tier 3 Ultra-lightweight Homework Completion Status sync (~200-400 bytes per entry).
 * Syncs ONLY submitted=true/status/grade — heavy images/audio stay strictly local or on Google Drive.
 */
export async function syncHomeworkStatusDeltaToFirestore(entry: {
  id: string;
  traineeId: string;
  assignmentId?: string;
  taskTitle?: string;
  submitted?: boolean;
  status?: string;
  grade?: number;
  maxGrade?: number;
  submittedAt?: string;
}): Promise<boolean> {
  if (isFirestoreWriteBlocked() || !entry || !entry.id || !entry.traineeId) return false;
  try {
    const remoteRes = await readDeltaDocSafe(DELTA_DOC_HOMEWORK_STATUS);
    let baseList: any[] = [];
    if (remoteRes.status === 'ok' && Array.isArray(remoteRes.data)) {
      baseList = [...remoteRes.data];
    } else if (remoteRes.status === 'not_found') {
      baseList = Array.isArray(cachedHomeworkStatusDelta) ? [...cachedHomeworkStatusDelta] : [];
    } else if (Array.isArray(cachedHomeworkStatusDelta)) {
      baseList = [...cachedHomeworkStatusDelta];
    } else {
      baseList = [];
    }

    const compactItem = {
      id: String(entry.id),
      traineeId: String(entry.traineeId),
      assignmentId: entry.assignmentId ? String(entry.assignmentId) : undefined,
      taskTitle: entry.taskTitle ? String(entry.taskTitle).slice(0, 80) : undefined,
      submitted: entry.submitted !== false,
      status: String(entry.status || 'graded'),
      grade: typeof entry.grade === 'number' ? entry.grade : undefined,
      maxGrade: typeof entry.maxGrade === 'number' ? entry.maxGrade : undefined,
      submittedAt: entry.submittedAt || new Date().toISOString()
    };

    const idx = baseList.findIndex((x: any) => x && x.id === compactItem.id);
    if (idx >= 0) {
      baseList[idx] = { ...baseList[idx], ...compactItem };
    } else {
      baseList.unshift(compactItem);
    }
    if (baseList.length > 180) {
      baseList = baseList.slice(0, 180);
    }
    cachedHomeworkStatusDelta = baseList;
    return await writeDeltaDoc(DELTA_DOC_HOMEWORK_STATUS, cachedHomeworkStatusDelta, 'sync_deltas');
  } catch (err) {
    handleQuotaExceeded(err);
    return false;
  }
}

/**
 * Compact full trainees base snapshot on student create/delete so ALL platforms
 * (Cloud, Cloud Run, Mobile, AI Studio) always see the exact same unified trainee list.
 */
export async function syncTraineesBaseSnapshotToFirestore(allTrainees: any[]): Promise<boolean> {
  if (isFirestoreWriteBlocked() || !Array.isArray(allTrainees) || allTrainees.length === 0) return false;
  try {
    const cleanTrainees = allTrainees.filter(t => t && t.id && !/__VERIFY_TEST_/i.test(String(t.fullName || '')));
    return await saveCollectionToFirestore('trainees', cleanTrainees, true, true);
  } catch (err) {
    handleQuotaExceeded(err);
    return false;
  }
}

/**
 * Ultra-lightweight Cloud sync for Attendance records (latest 400 records, ~5-25 KB).
 */
export async function syncAttendanceDeltaToFirestore(records: any[] = [], deletedIds: string[] = []): Promise<boolean> {
  if (isFirestoreWriteBlocked()) return false;
  if ((!records || records.length === 0) && (!deletedIds || deletedIds.length === 0)) return true;
  try {
    const canReuseAttCache = Boolean(
      cachedAttendanceDelta && DELTA_PREWRITE_SKIP_MS > 0 && Date.now() - lastAttendanceDeltaSyncAt < DELTA_PREWRITE_SKIP_MS
    );
    if (!canReuseAttCache) {
      const remoteRes = await readDeltaDocSafe(DELTA_DOC_ATTENDANCE);
      if (remoteRes.status === 'ok' && remoteRes.data && typeof remoteRes.data === 'object') {
        cachedAttendanceDelta = {
          items: Array.isArray(remoteRes.data.items) ? [...remoteRes.data.items] : [],
          deletedIds: Array.isArray(remoteRes.data.deletedIds) ? [...remoteRes.data.deletedIds] : []
        };
      } else if (remoteRes.status === 'not_found') {
        cachedAttendanceDelta = cachedAttendanceDelta || { items: [], deletedIds: [] };
      } else if (!cachedAttendanceDelta) {
        return false;
      }
    }
    if (!cachedAttendanceDelta) return false;

    for (const delId of (deletedIds || [])) {
      if (!delId) continue;
      cachedAttendanceDelta.items = cachedAttendanceDelta.items.filter((a: any) => a && a.id !== delId);
      if (!cachedAttendanceDelta.deletedIds.includes(delId)) {
        cachedAttendanceDelta.deletedIds.unshift(delId);
      }
    }

    for (const rec of (records || [])) {
      if (!rec || !rec.id) continue;
      // Replace existing record for same trainee & date or same ID
      cachedAttendanceDelta.items = cachedAttendanceDelta.items.filter(
        (a: any) => a && a.id !== rec.id && !(a.traineeId === rec.traineeId && a.date === rec.date)
      );
      cachedAttendanceDelta.items.unshift(rec);
      cachedAttendanceDelta.deletedIds = cachedAttendanceDelta.deletedIds.filter(id => id !== rec.id);
    }

    if (cachedAttendanceDelta.items.length > 150) {
      cachedAttendanceDelta.items = cachedAttendanceDelta.items.slice(0, 150);
    }
    if (cachedAttendanceDelta.deletedIds.length > 150) {
      cachedAttendanceDelta.deletedIds = cachedAttendanceDelta.deletedIds.slice(0, 150);
    }

    lastAttendanceDeltaSyncAt = Date.now();
    return await writeDeltaDoc(DELTA_DOC_ATTENDANCE, cachedAttendanceDelta, 'sync_deltas');
  } catch (err) {
    handleQuotaExceeded(err);
    return false;
  }
}

function compactExamResultForDelta(er: any): any {
  if (!er || typeof er !== 'object') return er;
  const cleanEr: any = { ...er };
  // Strip heavy media blobs & redundant verbose question metadata from delta copies (keeps scores, grades, answers & feedback intact)
  if (typeof cleanEr.mediaUrl === 'string' && cleanEr.mediaUrl.startsWith('data:')) delete cleanEr.mediaUrl;
  if (typeof cleanEr.imageData === 'string') delete cleanEr.imageData;
  if (typeof cleanEr.rawSubmission === 'string' && cleanEr.rawSubmission.length > 2000) delete cleanEr.rawSubmission;
  if (Array.isArray(cleanEr.questionResults)) {
    cleanEr.questionResults = cleanEr.questionResults.map((q: any) =>
      q && typeof q === 'object'
        ? {
            questionId: q.questionId || q.id,
            isCorrect: q.isCorrect,
            pointsEarned: q.pointsEarned ?? q.earnedPoints,
            maxPoints: q.maxPoints ?? q.points,
            studentAnswer: typeof q.studentAnswer === 'string' ? q.studentAnswer.slice(0, 240) : q.studentAnswer
          }
        : q
    );
  }
  return cleanEr;
}

/**
 * Ultra-lightweight Cloud sync for Session Grades & Exam Results (~3-15 KB).
 */
export async function syncGradesDeltaToFirestore(opts: {
  sessionGrades?: any[];
  examResults?: any[];
  deletedSessionGradeIds?: string[];
  deletedExamResultIds?: string[];
}): Promise<boolean> {
  if (isFirestoreWriteBlocked()) return false;
  try {
    const canReuseGradesCache = Boolean(
      cachedGradesDelta && DELTA_PREWRITE_SKIP_MS > 0 && Date.now() - lastGradesDeltaSyncAt < DELTA_PREWRITE_SKIP_MS
    );
    if (!canReuseGradesCache) {
      const remoteRes = await readDeltaDocSafe(DELTA_DOC_GRADES);
      if (remoteRes.status === 'ok' && remoteRes.data && typeof remoteRes.data === 'object') {
        cachedGradesDelta = {
          sessionGrades: Array.isArray(remoteRes.data.sessionGrades) ? [...remoteRes.data.sessionGrades] : [],
          examResults: Array.isArray(remoteRes.data.examResults) ? [...remoteRes.data.examResults] : [],
          deletedSessionGradeIds: Array.isArray(remoteRes.data.deletedSessionGradeIds) ? [...remoteRes.data.deletedSessionGradeIds] : [],
          deletedExamResultIds: Array.isArray(remoteRes.data.deletedExamResultIds) ? [...remoteRes.data.deletedExamResultIds] : []
        };
      } else if (remoteRes.status === 'not_found') {
        cachedGradesDelta = cachedGradesDelta || { sessionGrades: [], examResults: [], deletedSessionGradeIds: [], deletedExamResultIds: [] };
      } else if (!cachedGradesDelta) {
        return false;
      }
    }
    if (!cachedGradesDelta) return false;

    for (const delId of (opts.deletedSessionGradeIds || [])) {
      if (!delId) continue;
      cachedGradesDelta.sessionGrades = cachedGradesDelta.sessionGrades.filter((g: any) => g && g.id !== delId);
      if (!cachedGradesDelta.deletedSessionGradeIds.includes(delId)) {
        cachedGradesDelta.deletedSessionGradeIds.unshift(delId);
      }
    }

    for (const sg of (opts.sessionGrades || [])) {
      if (!sg || !sg.id) continue;
      cachedGradesDelta.sessionGrades = cachedGradesDelta.sessionGrades.filter(
        (g: any) => g && g.id !== sg.id && !(g.groupId === sg.groupId && g.date === sg.date && g.traineeId === sg.traineeId)
      );
      cachedGradesDelta.sessionGrades.unshift(sg);
      cachedGradesDelta.deletedSessionGradeIds = cachedGradesDelta.deletedSessionGradeIds.filter(id => id !== sg.id);
    }

    for (const delId of (opts.deletedExamResultIds || [])) {
      if (!delId) continue;
      cachedGradesDelta.examResults = cachedGradesDelta.examResults.filter((r: any) => r && r.id !== delId);
      if (!cachedGradesDelta.deletedExamResultIds.includes(delId)) {
        cachedGradesDelta.deletedExamResultIds.unshift(delId);
      }
    }

    for (const er of (opts.examResults || [])) {
      if (!er || !er.id) continue;
      const cleanEr = compactExamResultForDelta(er);
      cachedGradesDelta.examResults = cachedGradesDelta.examResults.filter(
        (r: any) => r && r.id !== cleanEr.id && !(r.examId === cleanEr.examId && r.traineeId === cleanEr.traineeId)
      );
      cachedGradesDelta.examResults.unshift(cleanEr);
      cachedGradesDelta.deletedExamResultIds = cachedGradesDelta.deletedExamResultIds.filter(id => id !== cleanEr.id);
    }

    if (cachedGradesDelta.sessionGrades.length > 60) {
      try {
        const baseSg = await loadCollectionFromFirestore('sessionGrades');
        const sgArr = Array.isArray(baseSg) ? baseSg : [];
        const sgMap = new Map<string, any>(sgArr.filter(Boolean).map((g: any) => [g.id, g]));
        for (const item of cachedGradesDelta.sessionGrades.slice(40)) {
          if (item && item.id) sgMap.set(item.id, item);
        }
        const savedBaseSg = await saveCollectionToFirestore('sessionGrades', Array.from(sgMap.values()), false, true);
        if (savedBaseSg) {
          cachedGradesDelta.sessionGrades = cachedGradesDelta.sessionGrades.slice(0, 40);
        }
      } catch {}
    }
    if (cachedGradesDelta.examResults.length > 30) {
      try {
        const baseEr = await loadCollectionFromFirestore('examResults');
        const erArr = Array.isArray(baseEr) ? baseEr : [];
        const erMap = new Map<string, any>(erArr.filter(Boolean).map((r: any) => [r.id, r]));
        let addedAny = false;
        for (const item of cachedGradesDelta.examResults.slice(20)) {
          if (item && item.id) {
            const prev = erMap.get(item.id);
            const itemTs = new Date(item.lastModifiedAt || item.updatedAt || item.submittedAt || 0).getTime();
            const prevTs = new Date(prev?.lastModifiedAt || prev?.updatedAt || prev?.submittedAt || 0).getTime();
            if (!prev || itemTs >= prevTs) {
              erMap.set(item.id, item);
              addedAny = true;
            }
          }
        }
        const savedBaseEr = addedAny
          ? await saveCollectionToFirestore('examResults', Array.from(erMap.values()), false, true)
          : true;
        if (savedBaseEr) {
          cachedGradesDelta.examResults = cachedGradesDelta.examResults.slice(0, 20);
        }
      } catch {}
    }
    if (cachedGradesDelta.deletedSessionGradeIds.length > 80) {
      cachedGradesDelta.deletedSessionGradeIds = cachedGradesDelta.deletedSessionGradeIds.slice(0, 80);
    }
    if (cachedGradesDelta.deletedExamResultIds.length > 80) {
      cachedGradesDelta.deletedExamResultIds = cachedGradesDelta.deletedExamResultIds.slice(0, 80);
    }

    lastGradesDeltaSyncAt = Date.now();
    return await writeDeltaDoc(DELTA_DOC_GRADES, cachedGradesDelta, 'sync_deltas');
  } catch (err) {
    handleQuotaExceeded(err);
    return false;
  }
}

export async function loadLiveDeltasFromFirestore(changedDocs?: Set<string>): Promise<{
  traineePointsOverrides: Record<string, { totalPoints: number; points: number; updatedAt: string }> | null;
  ptDelta: any[] | null;
  traineesDelta: any[] | null;
  paymentsDelta: { items: any[]; deletedIds: string[] } | null;
  attendanceDelta: { items: any[]; deletedIds: string[] } | null;
  gradesDelta: { sessionGrades: any[]; examResults: any[]; deletedSessionGradeIds: string[]; deletedExamResultIds: string[] } | null;
  wallDelta: WallDeltaPayload | null;
  certificatesDelta: CertificatesDeltaPayload | null;
  profilesDelta: ProfilesDeltaPayload | null;
  notificationsDelta: NotificationsDeltaPayload | null;
}> {
  if (isFirestoreReadBlocked()) {
    return {
      traineePointsOverrides: null,
      ptDelta: null,
      traineesDelta: null,
      paymentsDelta: null,
      attendanceDelta: null,
      gradesDelta: null,
      wallDelta: null,
      certificatesDelta: null,
      profilesDelta: null,
      notificationsDelta: null
    };
  }
  const shouldLoad = (docId: string) => !changedDocs || changedDocs.has(docId);
  const changedDirectPointDocIds = changedDocs
    ? Array.from(changedDocs).filter((k) => k.startsWith(DIRECT_POINTS_PREFIX)).slice(0, 60)
    : [];

  const [tp, tpBatch, pt, tr, pay, hwStatus, att, grd, wall, certs, profs, notifs, directPointDocs] = await Promise.all([
    shouldLoad(DELTA_DOC_TRAINEE_POINTS) ? readDeltaDoc(DELTA_DOC_TRAINEE_POINTS).catch(() => null) : Promise.resolve(null),
    shouldLoad(DELTA_DOC_POINTS_BATCH) ? readDeltaDoc(DELTA_DOC_POINTS_BATCH).catch(() => null) : Promise.resolve(null),
    shouldLoad(DELTA_DOC_POINTS_TX) ? readDeltaDoc(DELTA_DOC_POINTS_TX).catch(() => null) : Promise.resolve(null),
    shouldLoad(DELTA_DOC_TRAINEES) ? readDeltaDoc(DELTA_DOC_TRAINEES).catch(() => null) : Promise.resolve(null),
    shouldLoad(DELTA_DOC_PAYMENTS) ? readDeltaDoc(DELTA_DOC_PAYMENTS).catch(() => null) : Promise.resolve(null),
    shouldLoad(DELTA_DOC_HOMEWORK_STATUS) ? readDeltaDoc(DELTA_DOC_HOMEWORK_STATUS).catch(() => null) : Promise.resolve(null),
    shouldLoad(DELTA_DOC_ATTENDANCE) ? readDeltaDoc(DELTA_DOC_ATTENDANCE).catch(() => null) : Promise.resolve(null),
    shouldLoad(DELTA_DOC_GRADES) ? readDeltaDoc(DELTA_DOC_GRADES).catch(() => null) : Promise.resolve(null),
    shouldLoad(DELTA_DOC_WALL) ? readWallDeltaFromFirestore(true).catch(() => null) : Promise.resolve(null),
    shouldLoad(DELTA_DOC_CERTIFICATES) ? readCertificatesDeltaFromFirestore(true).catch(() => null) : Promise.resolve(null),
    shouldLoad(DELTA_DOC_PROFILES) ? readProfilesDeltaFromFirestore(true).catch(() => null) : Promise.resolve(null),
    shouldLoad(DELTA_DOC_NOTIFICATIONS) ? readNotificationsDeltaFromFirestore(true).catch(() => null) : Promise.resolve(null),
    changedDirectPointDocIds.length > 0
      ? Promise.all(
          changedDirectPointDocIds.map(async (docId) => {
            try {
              const res = await restReadDoc(docId, 3500);
              if (res.status === 'ok' && res.fields?.payload?.stringValue) {
                return JSON.parse(res.fields.payload.stringValue);
              }
            } catch {}
            return null;
          })
        )
      : Promise.resolve([])
  ]);

  let mergedTp: Record<string, { totalPoints: number; points: number; updatedAt: string }> | null =
    tp && typeof tp === 'object' && !Array.isArray(tp) ? { ...tp } : null;
  let mergedPt: any[] | null = Array.isArray(pt) ? [...pt] : null;

  if (tpBatch && typeof tpBatch === 'object' && tpBatch.items && typeof tpBatch.items === 'object') {
    const batchIso = tpBatch.ts ? new Date(Number(tpBatch.ts)).toISOString() : new Date().toISOString();
    if (!mergedTp) mergedTp = {};
    for (const [tid, tuple] of Object.entries(tpBatch.items as Record<string, any>)) {
      const pts = Array.isArray(tuple) ? Number(tuple[0]) : Number(tuple?.p ?? tuple ?? 0);
      if (Number.isFinite(pts)) {
        const existingTs = mergedTp[tid]?.updatedAt ? new Date(mergedTp[tid].updatedAt).getTime() : 0;
        const nextTs = tpBatch.ts ? Number(tpBatch.ts) : Date.now();
        if (nextTs >= existingTs) {
          mergedTp[tid] = { totalPoints: pts, points: pts, updatedAt: batchIso };
        }
      }
    }
  }

  // Merge per-student 1-unit tpts_<traineeId> direct docs so point updates sync across ais-dev / ais-pre / all hosts!
  if (Array.isArray(directPointDocs) && directPointDocs.length > 0) {
    for (const dp of directPointDocs) {
      if (!dp || !dp.id || typeof dp.p !== 'number') continue;
      if (!mergedTp) mergedTp = {};
      const existingTs = mergedTp[dp.id]?.updatedAt ? new Date(mergedTp[dp.id].updatedAt).getTime() : 0;
      const nextTs = dp.u ? new Date(dp.u).getTime() : Date.now();
      if (nextTs >= existingTs) {
        mergedTp[dp.id] = {
          totalPoints: dp.p,
          points: dp.p,
          updatedAt: String(dp.u || new Date().toISOString())
        };
      }
      if (dp.tx && dp.tx.id) {
        if (!mergedPt) mergedPt = [];
        if (!mergedPt.some((x: any) => x && x.id === dp.tx.id)) {
          mergedPt.unshift({
            id: dp.tx.id,
            traineeId: dp.id,
            points: Number(dp.tx.p || 0),
            reason: dp.tx.r || 'نشاط تدريبي',
            date: dp.tx.d || dp.u || new Date().toISOString(),
            createdAt: dp.tx.d || dp.u || new Date().toISOString()
          });
        }
      }
    }
  }

  if (mergedTp) cachedTraineePointsDelta = mergedTp;
  if (Array.isArray(mergedPt)) cachedPtDelta = mergedPt;
  if (Array.isArray(tr)) cachedTraineesDelta = tr;
  if (Array.isArray(hwStatus)) cachedHomeworkStatusDelta = hwStatus;
  if (pay && typeof pay === 'object') {
    cachedPaymentsDelta = {
      items: Array.isArray(pay.items) ? pay.items : [],
      deletedIds: Array.isArray(pay.deletedIds) ? pay.deletedIds : []
    };
  }
  if (att && typeof att === 'object') {
    cachedAttendanceDelta = {
      items: Array.isArray(att.items) ? att.items : [],
      deletedIds: Array.isArray(att.deletedIds) ? att.deletedIds : []
    };
  }
  if (grd && typeof grd === 'object') {
    cachedGradesDelta = {
      sessionGrades: Array.isArray(grd.sessionGrades) ? grd.sessionGrades : [],
      examResults: Array.isArray(grd.examResults) ? grd.examResults : [],
      deletedSessionGradeIds: Array.isArray(grd.deletedSessionGradeIds) ? grd.deletedSessionGradeIds : [],
      deletedExamResultIds: Array.isArray(grd.deletedExamResultIds) ? grd.deletedExamResultIds : []
    };
  }

  const purgedTraineeDeltaIds = new Set(['st-1', 'tr-perm-1', 'trainee-1787347401956-karm']);
  const filteredTr = Array.isArray(tr)
    ? tr.filter((t: any) => t && !purgedTraineeDeltaIds.has(String(t.id || '').trim()))
    : null;
  if (filteredTr) cachedTraineesDelta = filteredTr;

  return {
    traineePointsOverrides: mergedTp,
    ptDelta: Array.isArray(mergedPt) ? mergedPt : null,
    traineesDelta: filteredTr,
    paymentsDelta: shouldLoad(DELTA_DOC_PAYMENTS) ? cachedPaymentsDelta : null,
    homeworkStatusDelta: shouldLoad(DELTA_DOC_HOMEWORK_STATUS) ? cachedHomeworkStatusDelta : null,
    attendanceDelta: shouldLoad(DELTA_DOC_ATTENDANCE) ? cachedAttendanceDelta : null,
    gradesDelta: shouldLoad(DELTA_DOC_GRADES) ? cachedGradesDelta : null,
    wallDelta: wall,
    certificatesDelta: certs,
    profilesDelta: profs,
    notificationsDelta: notifs
  };
}

function withTimeout<T>(promise: Promise<T>, ms: number = 12000): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('FIRESTORE_TIMEOUT')), ms);
    promise.then(
      res => { clearTimeout(timer); resolve(res); },
      err => { clearTimeout(timer); reject(err); }
    );
  });
}

function hashPayload(data: any): string {
  const str = typeof data === 'string' ? data : JSON.stringify(data);
  return crypto.createHash('md5').update(str).digest('hex');
}

const isServerless = Boolean(process.env.Cloud || process.env.AWS_LAMBDA_FUNCTION_NAME || process.env.VERCEL_ENV);

const PURGED_DEMO_TRAINER_IDS = new Set(['tr-1']);
const PURGED_DEMO_GROUP_IDS = new Set(['grp-1']);
const PURGED_DEMO_COURSE_IDS = new Set(['crs-1']);
const PURGED_DEMO_TRAINEE_IDS = new Set(['st-1', 'tr-perm-1', 'trainee-1787347401956-karm']);

function stripPurgedCollectionItems(collectionName: string, items: any): any {
  if (!Array.isArray(items)) return items;
  if (collectionName === 'trainers') {
    return items.filter((t: any) => t && !PURGED_DEMO_TRAINER_IDS.has(String(t.id || '').trim()));
  }
  if (collectionName === 'courses') {
    return items.filter((c: any) => c && !PURGED_DEMO_COURSE_IDS.has(String(c.id || '').trim()) && !/^python basics$/i.test(String(c.name || '').trim()));
  }
  if (collectionName === 'groups') {
    return items.filter((g: any) => g && !PURGED_DEMO_GROUP_IDS.has(String(g.id || '').trim()) && !PURGED_DEMO_COURSE_IDS.has(String(g.courseId || '').trim()));
  }
  if (collectionName === 'trainees') {
    return items.filter((t: any) => t && !PURGED_DEMO_TRAINEE_IDS.has(String(t.id || '').trim()));
  }
  return items;
}

function sanitizeForFirestore(collectionName: string, items: any): any {
  if (!items) return items;

  if (!Array.isArray(items)) {
    if (collectionName === 'settings' && typeof items === 'object') {
      const sanitized = { ...items };
      if (typeof sanitized.logoUrl === 'string' && (sanitized.logoUrl.startsWith('data:image') || sanitized.logoUrl.startsWith('data:'))) {
        delete sanitized.logoUrl;
      }
      return sanitized;
    }
    return items;
  }

  items = stripPurgedCollectionItems(collectionName, items);

  if (collectionName === 'trainees') {
    return items.map((t: any) => {
      const sanitized = { ...t };
      
      // If photoDriveFileId exists, enforce Google Drive CDN link
      if (sanitized.photoDriveFileId && typeof sanitized.photoDriveFileId === 'string' && sanitized.photoDriveFileId.trim()) {
        const cleanDriveId = sanitized.photoDriveFileId.trim();
        sanitized.photoDriveFileId = cleanDriveId;
        sanitized.photoUrl = `https://lh3.googleusercontent.com/d/${cleanDriveId}`;
        delete sanitized.photo;
      } else {
        // Keep `/api/media/...`, external URLs, or compact avatars (<= 28KB); purge oversized data URLs
        if (typeof sanitized.photoUrl === 'string' && sanitized.photoUrl.startsWith('data:') && sanitized.photoUrl.length > 28000) {
          delete sanitized.photoUrl;
        }
        if (typeof sanitized.photo === 'string' && (sanitized.photo.startsWith('data:') && sanitized.photo.length > 28000 || sanitized.photoUrl)) {
          delete sanitized.photo;
        }
      }

      if (typeof sanitized.parentPhotoUrl === 'string' && sanitized.parentPhotoUrl.startsWith('data:')) {
        delete sanitized.parentPhotoUrl;
      }

      return sanitized;
    });
  }

  if (['payments', 'expenses', 'trainerSettlements', 'ownerWithdrawals', 'secretFinancialArchives'].includes(collectionName)) {
    // Receipts print from dynamic template; strictly strip binary/image/PDF payloads so finances remain ultra-compact JSON
    return items.map((fin: any) => {
      if (!fin || typeof fin !== 'object') return fin;
      const sanitized = { ...fin };
      delete sanitized.receiptImage;
      delete sanitized.imageBase64;
      delete sanitized.pdfBase64;
      delete sanitized.fileData;
      if (typeof sanitized.attachmentUrl === 'string' && sanitized.attachmentUrl.startsWith('data:')) {
        delete sanitized.attachmentUrl;
      }
      if (typeof sanitized.receiptUrl === 'string' && sanitized.receiptUrl.startsWith('data:')) {
        delete sanitized.receiptUrl;
      }
      return sanitized;
    });
  }

  if (collectionName === 'homeworkSubmissions') {
    return items.map((sub: any) => {
      const sanitized = { ...sub };
      // Purge heavy base64 file payloads from Firestore
      delete sanitized.imageBase64;
      delete sanitized.fileData;
      delete sanitized.audioBase64;
      if (typeof sanitized.attachmentUrl === 'string' && sanitized.attachmentUrl.startsWith('data:')) {
        delete sanitized.attachmentUrl;
      }
      if (typeof sanitized.mediaUrl === 'string' && sanitized.mediaUrl.startsWith('data:')) {
        delete sanitized.mediaUrl;
      }
      if (Array.isArray(sanitized.pagesUrls)) {
        sanitized.pagesUrls = sanitized.pagesUrls.filter((p: any) => typeof p === 'string' && !p.startsWith('data:'));
      }
      return sanitized;
    });
  }

  if (collectionName === 'courses') {
    return items.map((c: any) => {
      const sanitized = { ...c };
      if (Array.isArray(sanitized.materials)) {
        sanitized.materials = sanitized.materials.map((m: any) => {
          const cleanM = { ...m };
          if (typeof cleanM.fileUrl === 'string' && cleanM.fileUrl.startsWith('data:')) {
            delete cleanM.fileUrl;
          }
          return cleanM;
        });
      }
      return sanitized;
    });
  }

  return items;
}

async function restWriteDoc(docId: string, fields: Record<string, any>, timeoutMs = 8000): Promise<void> {
  const projectId = process.env.FIREBASE_PROJECT_ID || firebaseConfig?.projectId || 'booming-list-379600';
  const apiKey = firebaseConfig?.apiKey || '';
  const adminToken = await getFirestoreAdminAccessToken();
  const fieldPaths = Object.keys(fields).map(k => `updateMask.fieldPaths=${encodeURIComponent(k)}`).join('&');
  const authQuery = !adminToken && apiKey ? `key=${encodeURIComponent(apiKey)}&` : '';
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/${encodeURIComponent(FIRESTORE_DATABASE_ID)}/documents/nagah_store/${encodeURIComponent(docId)}?${authQuery}${fieldPaths}`;
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (adminToken) {
    headers.Authorization = `Bearer ${adminToken}`;
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ fields }),
      signal: controller.signal
    });
    if (!res.ok) {
      let errBody: any = null;
      try { errBody = await res.json(); } catch {}
      const msg = errBody?.error?.message || `HTTP_${res.status}`;
      const status = errBody?.error?.status || '';
      const err: any = new Error(msg);
      err.code = (res.status === 429 || status === 'RESOURCE_EXHAUSTED') ? 'resource-exhausted' : res.status;
      throw err;
    }
  } finally {
    clearTimeout(timer);
  }
}

export async function saveCollectionToFirestore(
  collectionName: string,
  rawItems: any,
  updateSyncMeta = true,
  forceManual = false,
  bypassQuotaPartition = false
): Promise<boolean> {
  // 1. Skip transient collections completely
  if (TRANSIENT_COLLECTIONS.has(collectionName)) {
    return true;
  }

  // 1b. Strict local-first quota protection: ONLY allow the 3 user-approved collections unless forceManual is true
  if (!forceManual && !AUTO_CLOUD_SYNC_COLLECTIONS.has(collectionName)) {
    return true;
  }

  // 2. Circuit Breaker: Check write quota / brief cooldown with auto-recovery
  if (isFirestoreWriteBlocked()) {
    return false;
  }

  const items = sanitizeForFirestore(collectionName, rawItems);
  const newHash = hashPayload(items);
  if (collectionHashes.get(collectionName) === newHash) {
    return true; // No changes, skip write!
  }

  const writeAttempt = async (): Promise<boolean> => {
    const now = Date.now();
    const domain = inferDomainFromCollection(collectionName);
    const CHUNK_SIZE = 700 * 1024; // 700KB safe chunk size well below Firestore's 1MB limit
    const serialized = JSON.stringify(items ?? []);
    const rawBytes = Buffer.byteLength(serialized, 'utf8');
    let payloadToStore = serialized;
    let encoding = 'plain';
    // Compress large JSON collections (>= 4KB) with gzip+base64 to cut Firestore 4KB read/write units by ~70-85%
    if (rawBytes >= 4096) {
      try {
        const compressedB64 = zlib.gzipSync(Buffer.from(serialized, 'utf8'), { level: 9 }).toString('base64');
        if (compressedB64.length < serialized.length * 0.9) {
          payloadToStore = compressedB64;
          encoding = 'gzip+base64';
        }
      } catch {}
    }
    const storedBytes = Buffer.byteLength(payloadToStore, 'utf8');
    const estUnits = payloadToStore.length < CHUNK_SIZE
      ? Math.max(1, Math.ceil(storedBytes / 1024))
      : Math.ceil(storedBytes / 1024) + 1;
    // Always enforce per-domain daily quota partitions unless explicitly overridden by manual full backup
    if (!bypassQuotaPartition) {
      const gate = canWriteDomain(domain, estUnits);
      if (!gate.allowed) {
        console.warn(`[FirestoreQuotaPartition] Skipped collection ${collectionName} (${gate.reason}) to protect critical daily budgets.`);
        return false;
      }
    }
    
    if (payloadToStore.length < CHUNK_SIZE) {
      await restWriteDoc(collectionName, {
        payload: { stringValue: payloadToStore },
        encoding: { stringValue: encoding },
        itemCount: { integerValue: String(Array.isArray(items) ? items.length : 1) },
        isSplit: { booleanValue: false },
        totalParts: { integerValue: '1' },
        updatedAt: { integerValue: String(now) }
      }, 8000);
      recordFirestoreWrite(estUnits, domain);
    } else {
      const totalParts = Math.ceil(payloadToStore.length / CHUNK_SIZE);
      for (let i = 0; i < totalParts; i++) {
        const chunk = payloadToStore.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE);
        await restWriteDoc(`${collectionName}_p${i + 1}`, {
          payload: { stringValue: chunk },
          part: { integerValue: String(i + 1) },
          totalParts: { integerValue: String(totalParts) },
          updatedAt: { integerValue: String(now) }
        }, 8000);
      }
      await restWriteDoc(collectionName, {
        isSplit: { booleanValue: true },
        encoding: { stringValue: encoding },
        totalParts: { integerValue: String(totalParts) },
        updatedAt: { integerValue: String(now) }
      }, 8000);
      recordFirestoreWrite(estUnits + 1, domain);
    }

    // Update global sync heartbeat in Firestore so all instances (Cloud Run / Cloud) pick up changes
    if (updateSyncMeta && !isFirestoreWriteBlocked()) {
      await updateSyncMetaHeartbeat([collectionName], collectionName);
    }

    collectionHashes.set(collectionName, newHash);
    return true;
  };

  try {
    return await writeAttempt();
  } catch (err: any) {
    const errMsg = err?.message || String(err);
    const isQuota = errMsg.includes('RESOURCE_EXHAUSTED') || errMsg.includes('Quota limit exceeded') || err?.code === 8 || err?.code === 429 || err?.code === 'resource-exhausted';
    if (!isQuota) {
      // Transient error: brief retry once before entering cooldown
      try {
        await new Promise(r => setTimeout(r, 250));
        return await writeAttempt();
      } catch (retryErr: any) {
        handleQuotaExceeded(retryErr);
        console.warn(`[FirestoreStorage] Save retry failed for ${collectionName}:`, retryErr?.message || retryErr);
        return false;
      }
    }
    handleQuotaExceeded(err);
    return false;
  }
}

const collectionReadCache = new Map<string, { data: any; ts: number }>();
const COLLECTION_READ_CACHE_MS = 15 * 60 * 1000;

export async function loadCollectionFromFirestore(collectionName: string, forceFresh = false): Promise<any> {
  if (TRANSIENT_COLLECTIONS.has(collectionName)) {
    return null;
  }

  const now = Date.now();
  const cached = collectionReadCache.get(collectionName);
  if (!forceFresh && cached && now - cached.ts < COLLECTION_READ_CACHE_MS) {
    return cached.data;
  }

  if (isFirestoreReadBlocked()) {
    return cached ? cached.data : null;
  }

  try {
    const res = await restReadDoc(collectionName, 7000);
    if (res.status !== 'ok') return null;

    const f = res.fields;
    const decodePayload = (raw: string) => {
      if (!raw) return null;
      const enc = f?.encoding?.stringValue || 'plain';
      const jsonStr = enc === 'gzip+base64'
        ? zlib.gunzipSync(Buffer.from(raw, 'base64')).toString('utf8')
        : raw;
      return jsonStr ? JSON.parse(jsonStr) : null;
    };

    const isSplit = Boolean(f?.isSplit?.booleanValue);
    if (isSplit) {
      const totalParts = Number(f?.totalParts?.integerValue || f?.totalParts?.doubleValue || 2) || 2;
      const partResults = await Promise.all(
        Array.from({ length: totalParts }, (_, i) => restReadDoc(`${collectionName}_p${i + 1}`, 7000))
      );
      const fullStr = partResults.map(pr => (pr.status === 'ok' ? (pr.fields?.payload?.stringValue || '') : '')).join('');
      const parsed = stripPurgedCollectionItems(collectionName, decodePayload(fullStr));
      if (parsed !== null) {
        collectionHashes.set(collectionName, hashPayload(parsed));
        collectionReadCache.set(collectionName, { data: parsed, ts: now });
      }
      return parsed;
    }

    const rawPayload = f?.payload?.stringValue;
    if (rawPayload) {
      const parsed = stripPurgedCollectionItems(collectionName, decodePayload(rawPayload));
      if (parsed !== null) {
        collectionHashes.set(collectionName, hashPayload(parsed));
        collectionReadCache.set(collectionName, { data: parsed, ts: now });
      }
      return parsed;
    }
    return null;
  } catch (err: any) {
    handleQuotaExceeded(err);
    return null;
  }
}

let debouncedSyncTimer: NodeJS.Timeout | null = null;
let pendingDbData: any = null;

export const CORE_COLLECTIONS = [
  'users', 'branches', 'trainees', 'trainers', 'courses', 'programs', 'groups',
  'attendance', 'payments', 'expenses', 'trainerSettlements', 'ownerWithdrawals',
  'secretFinancialArchives', 'pointRules', 'pointTransactions', 'exams', 'questions',
  'examResults', 'sessionGrades', 'interactiveSessions', 'certificates', 'certificateTemplates',
  'trainerAttestations', 'settings', 'assignments', 'homeworkSubmissions', 'badges',
  'traineeBadges', 'traineeEvaluations', 'portalMessages', 'schedules', 'labSchedules',
  'lectureRecaps', 'freedTraineeCodes', 'deletedTraineeIds'
];

export const CORE_COLLECTION_SET = new Set<string>(CORE_COLLECTIONS);

export async function saveFullDbToFirestore(dbData: any, immediate = false, forceManual = false): Promise<void> {
  // Never run automatic 34-collection Firestore storms unless explicitly requested manually
  if (!forceManual || isFirestoreWriteBlocked() || !dbData) return;
  pendingDbData = dbData;

  const executeSync = async () => {
    const current = pendingDbData;
    if (!current) return;

    const actuallyWrittenCols: string[] = [];
    const tasks = CORE_COLLECTIONS
      .filter(k => current[k] !== undefined)
      .map(async (k) => {
        const prevHash = collectionHashes.get(k);
        const ok = await saveCollectionToFirestore(k, current[k], false, true, true);
        if (ok && collectionHashes.get(k) !== prevHash) {
          actuallyWrittenCols.push(k);
        }
        return ok;
      });

    const results = await Promise.all(tasks);
    const anyWritten = results.some(r => r === true);

    if (actuallyWrittenCols.length > 0 && !isFirestoreWriteBlocked()) {
      await updateSyncMetaHeartbeat(actuallyWrittenCols, actuallyWrittenCols[actuallyWrittenCols.length - 1]);
    } else if (anyWritten && !isFirestoreWriteBlocked()) {
      const existingMeta = !isFirestoreReadBlocked() ? await getSyncMeta().catch(() => null) : null;
      if (!existingMeta || !existingMeta.colVersions || Object.keys(existingMeta.colVersions).length === 0) {
        const presentCols = CORE_COLLECTIONS.filter(k => current[k] !== undefined);
        await updateSyncMetaHeartbeat(presentCols, 'full_sync');
      }
    }
  };

  if (immediate || isServerless) {
    if (debouncedSyncTimer) {
      clearTimeout(debouncedSyncTimer);
      debouncedSyncTimer = null;
    }
    try {
      await withTimeout(executeSync(), 12000);
    } catch (err) {
      // Handled gracefully
    }
    return;
  }

  if (debouncedSyncTimer) {
    clearTimeout(debouncedSyncTimer);
  }

  debouncedSyncTimer = setTimeout(async () => {
    debouncedSyncTimer = null;
    try {
      await executeSync();
    } catch (e) {
      // Handled silently
    }
  }, 500);
}

export async function allocateNextTraineeCode(
  prefix: string = 'A',
  localTrainees: any[] = [],
  groupId?: string,
  freedCodesList: Array<{ code: string; prefix?: string; groupId?: string }> = []
): Promise<string> {
  const pfx = (prefix || 'A').toUpperCase().trim().slice(0, 3);
  const regex = new RegExp(`^${pfx}-?(\\d+)$`, 'i');
  const usedCodes = new Set<string>();
  const usedNumbers = new Set<number>();

  // 1. Scan all in-memory trainees (instantly available and authoritative)
  if (Array.isArray(localTrainees)) {
    for (const t of localTrainees) {
      if (t && t.code) {
        const c = String(t.code).trim().toUpperCase();
        usedCodes.add(c);
        const m = c.match(regex);
        if (m) {
          const num = parseInt(m[1], 10);
          if (!isNaN(num)) usedNumbers.add(num);
        }
      }
    }
  }

  // Priority 1: Check freed codes recorded for this exact group/class
  if (groupId && Array.isArray(freedCodesList)) {
    const groupFreed = freedCodesList.find(f => 
      f && f.code && 
      f.groupId === groupId && 
      (f.prefix?.toUpperCase() === pfx || f.code.toUpperCase().startsWith(pfx)) &&
      !usedCodes.has(f.code.toUpperCase())
    );
    if (groupFreed) {
      const code = groupFreed.code.toUpperCase();
      console.log(`[allocateNextTraineeCode] Reusing freed code ${code} for group ${groupId}`);
      return code;
    }
  }

  // Priority 2: Check freed codes matching prefix
  if (Array.isArray(freedCodesList)) {
    const prefixFreed = freedCodesList.find(f => 
      f && f.code && 
      (f.prefix?.toUpperCase() === pfx || f.code.toUpperCase().startsWith(pfx)) &&
      !usedCodes.has(f.code.toUpperCase())
    );
    if (prefixFreed) {
      const code = prefixFreed.code.toUpperCase();
      console.log(`[allocateNextTraineeCode] Reusing freed code ${code} for prefix ${pfx}`);
      return code;
    }
  }

  // Priority 3: Numerical gap detection (find the lowest unused number starting at 1)
  let candidateNum = 1;
  while (usedNumbers.has(candidateNum)) {
    candidateNum++;
  }

  let candidate = `${pfx}${String(candidateNum).padStart(3, '0')}`;
  while (usedCodes.has(candidate.toUpperCase())) {
    candidateNum++;
    candidate = `${pfx}${String(candidateNum).padStart(3, '0')}`;
  }

  console.log(`[allocateNextTraineeCode] Allocated unique code ${candidate} (prefix: ${pfx}, num: ${candidateNum})`);
  return candidate;
}

let cachedSyncMetaResult: { lastCollection?: string; updatedAt?: number; version?: number; colVersions?: Record<string, number> } | null = null;
let cachedSyncMetaAt = 0;
const GET_SYNC_META_CACHE_MS = 60 * 1000;

export async function getSyncMeta(): Promise<{ lastCollection?: string; updatedAt?: number; version?: number; colVersions?: Record<string, number> } | null> {
  if (isFirestoreReadBlocked()) return cachedSyncMetaResult;
  const now = Date.now();
  if (cachedSyncMetaResult && now - cachedSyncMetaAt < GET_SYNC_META_CACHE_MS) {
    return cachedSyncMetaResult;
  }
  const res = await restReadDoc('sync_meta', 3500);
  if (res.status === 'ok') {
    const f = res.fields;
    let colVersions: Record<string, number> | undefined;
    const rawPayload = f.payload?.stringValue;
    if (rawPayload) {
      try {
        const parsed = JSON.parse(rawPayload);
        if (parsed && typeof parsed.colVersions === 'object') {
          colVersions = parsed.colVersions;
          // Keep local cache merged so we never erase versions written by another instance
          for (const [k, v] of Object.entries(parsed.colVersions)) {
            const num = Number(v || 0);
            if (num > (cachedSyncMetaColVersions[k] || 0)) {
              cachedSyncMetaColVersions[k] = num;
            }
          }
        }
      } catch {}
    }
    const metaObj = {
      lastCollection: f.lastCollection?.stringValue || f.lastUpdatedCollection?.stringValue,
      updatedAt: Number(f.updatedAt?.integerValue || f.updatedAt?.doubleValue || 0) || undefined,
      version: Number(f.version?.integerValue || f.version?.doubleValue || 0) || undefined,
      colVersions
    };
    cachedSyncMetaResult = metaObj;
    cachedSyncMetaAt = now;
    return metaObj;
  }
  return cachedSyncMetaResult;
}

export async function loadFullDbFromFirestore(): Promise<any> {
  if (isFirestoreReadBlocked()) return null;
  const collections = CORE_COLLECTIONS;

  const result: any = {};
  let loadedCount = 0;

  // Load collections in controlled batches of 6 to prevent socket & quota exhaustion
  const batchSize = 6;
  for (let i = 0; i < collections.length; i += batchSize) {
    const batch = collections.slice(i, i + batchSize);
    const batchTasks = await Promise.all(
      batch.map(async (col) => {
        try {
          const data = await loadCollectionFromFirestore(col);
          return { col, data };
        } catch (e) {
          return { col, data: null };
        }
      })
    );

    for (const { col, data } of batchTasks) {
      if (data !== null) {
        result[col] = data;
        collectionHashes.set(col, hashPayload(data));
        loadedCount++;
      }
    }
  }

  // Merge compact live deltas (points, new trainees, payments) on top of base blobs
  try {
    const deltas = await loadLiveDeltasFromFirestore();

    if (deltas.traineesDelta && deltas.traineesDelta.length > 0) {
      const baseTrainees = Array.isArray(result.trainees) ? [...result.trainees] : [];
      const traineeMap = new Map<string, any>(baseTrainees.map(t => [t?.id, t]).filter(([id]) => Boolean(id)));
      for (const dt of deltas.traineesDelta) {
        if (!dt || !dt.id) continue;
        const existing = traineeMap.get(dt.id);
        if (!existing) {
          traineeMap.set(dt.id, dt);
        } else {
          const existingTime = new Date(existing.updatedAt || existing.createdAt || 0).getTime();
          const deltaTime = new Date(dt.updatedAt || dt.createdAt || 0).getTime();
          if (deltaTime >= existingTime) {
            traineeMap.set(dt.id, { ...existing, ...dt });
          }
        }
      }
      result.trainees = Array.from(traineeMap.values());
      loadedCount++;
    }

    if (deltas.traineePointsOverrides && Array.isArray(result.trainees)) {
      const overrides = deltas.traineePointsOverrides;
      result.trainees = result.trainees.map((t: any) => {
        const ov = t?.id ? overrides[t.id] : undefined;
        if (!ov) return t;
        const tTime = new Date(t.updatedAt || t.createdAt || 0).getTime();
        const ovTime = new Date(ov.updatedAt || 0).getTime();
        if (ovTime >= tTime) {
          return {
            ...t,
            totalPoints: ov.totalPoints,
            points: ov.points,
            updatedAt: ov.updatedAt
          };
        }
        return t;
      });
    }

    if (deltas.ptDelta && deltas.ptDelta.length > 0) {
      const basePt = Array.isArray(result.pointTransactions) ? [...result.pointTransactions] : [];
      const ptMap = new Map<string, any>(basePt.map(p => [p?.id, p]).filter(([id]) => Boolean(id)));
      for (const ptItem of deltas.ptDelta) {
        if (ptItem && ptItem.id && !ptMap.has(ptItem.id)) {
          basePt.unshift(ptItem);
          ptMap.set(ptItem.id, ptItem);
        }
      }
      result.pointTransactions = basePt;
      loadedCount++;
    }

    if (deltas.paymentsDelta) {
      const basePays = Array.isArray(result.payments) ? [...result.payments] : [];
      const deletedSet = new Set(deltas.paymentsDelta.deletedIds || []);
      const payMap = new Map<string, any>();
      for (const p of basePays) {
        if (p && p.id && !deletedSet.has(p.id)) {
          payMap.set(p.id, p);
        }
      }
      for (const dp of (deltas.paymentsDelta.items || [])) {
        if (dp && dp.id && !deletedSet.has(dp.id)) {
          payMap.set(dp.id, dp);
        }
      }
      result.payments = Array.from(payMap.values());
      loadedCount++;
    }

    if (deltas.attendanceDelta) {
      const baseAtt = Array.isArray(result.attendance) ? [...result.attendance] : [];
      const deletedSet = new Set(deltas.attendanceDelta.deletedIds || []);
      const attMap = new Map<string, any>();
      for (const a of baseAtt) {
        if (a && a.id && !deletedSet.has(a.id)) attMap.set(a.id, a);
      }
      for (const da of (deltas.attendanceDelta.items || [])) {
        if (da && da.id && !deletedSet.has(da.id)) {
          for (const [k, v] of attMap.entries()) {
            if (v && v.traineeId === da.traineeId && v.date === da.date) attMap.delete(k);
          }
          attMap.set(da.id, da);
        }
      }
      result.attendance = Array.from(attMap.values());
      loadedCount++;
    }

    if (deltas.gradesDelta) {
      const delSg = new Set(deltas.gradesDelta.deletedSessionGradeIds || []);
      const baseSg = Array.isArray(result.sessionGrades) ? [...result.sessionGrades] : [];
      const sgMap = new Map<string, any>();
      for (const g of baseSg) {
        if (g && g.id && !delSg.has(g.id)) sgMap.set(g.id, g);
      }
      for (const dg of (deltas.gradesDelta.sessionGrades || [])) {
        if (dg && dg.id && !delSg.has(dg.id)) {
          for (const [k, v] of sgMap.entries()) {
            if (v && v.groupId === dg.groupId && v.date === dg.date && v.traineeId === dg.traineeId) sgMap.delete(k);
          }
          sgMap.set(dg.id, dg);
        }
      }
      result.sessionGrades = Array.from(sgMap.values());

      const delEr = new Set(deltas.gradesDelta.deletedExamResultIds || []);
      const baseEr = Array.isArray(result.examResults) ? [...result.examResults] : [];
      const erMap = new Map<string, any>();
      for (const r of baseEr) {
        if (r && r.id && !delEr.has(r.id)) erMap.set(r.id, r);
      }
      for (const dr of (deltas.gradesDelta.examResults || [])) {
        if (dr && dr.id && !delEr.has(dr.id)) {
          for (const [k, v] of erMap.entries()) {
            if (v && v.examId === dr.examId && v.traineeId === dr.traineeId) erMap.delete(k);
          }
          erMap.set(dr.id, dr);
        }
      }
      result.examResults = Array.from(erMap.values());
      loadedCount++;
    }

    if (deltas.wallDelta) {
      if (deltas.wallDelta.wallSettings) {
        if (!result.settings) result.settings = {};
        result.settings.wallProfile = { ...(result.settings.wallProfile || {}), ...deltas.wallDelta.wallSettings };
      }
      const hasPosts = Array.isArray(deltas.wallDelta.posts) && deltas.wallDelta.posts.length > 0;
      const hasDeletes = Array.isArray(deltas.wallDelta.deletedPostIds) && deltas.wallDelta.deletedPostIds.length > 0;
      if (hasPosts || hasDeletes) {
        const delPosts = new Set<string>([
          ...(Array.isArray(result.deletedWallPostIds) ? result.deletedWallPostIds : []),
          ...(deltas.wallDelta.deletedPostIds || [])
        ]);
        result.deletedWallPostIds = Array.from(delPosts).slice(0, 250);
        const pMap = new Map<string, any>();
        for (const p of (Array.isArray(result.wallPosts) ? result.wallPosts : [])) {
          if (p && p.id && !delPosts.has(p.id)) pMap.set(p.id, p);
        }
        for (const dp of (deltas.wallDelta.posts || [])) {
          if (dp && dp.id && !delPosts.has(dp.id)) {
            const existing = pMap.get(dp.id);
            pMap.set(dp.id, existing ? mergeWallPostSmart(existing, dp) : dp);
          }
        }
        result.wallPosts = Array.from(pMap.values()).sort(
          (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
        );
      }
      loadedCount++;
    }

    if (deltas.certificatesDelta && (deltas.certificatesDelta.items.length > 0 || deltas.certificatesDelta.deletedIds.length > 0)) {
      const delCerts = new Set(deltas.certificatesDelta.deletedIds || []);
      const cMap = new Map<string, any>();
      for (const c of (Array.isArray(result.certificates) ? result.certificates : [])) {
        if (c && c.id && !delCerts.has(c.id)) cMap.set(c.id, c);
      }
      for (const dc of deltas.certificatesDelta.items) {
        if (dc && dc.id && !delCerts.has(dc.id)) cMap.set(dc.id, dc);
      }
      result.certificates = Array.from(cMap.values());
      loadedCount++;
    }

    if (deltas.profilesDelta) {
      if (Array.isArray(result.trainers) && deltas.profilesDelta.trainers) {
        result.trainers = result.trainers.map((t: any) => {
          const pd = deltas.profilesDelta?.trainers?.[t.id];
          if (!pd) return t;
          return {
            ...t,
            ...(pd.photoUrl !== undefined ? { photoUrl: pd.photoUrl } : {}),
            ...(pd.coverImage !== undefined ? { coverImage: pd.coverImage } : {}),
            ...(pd.coverTheme !== undefined ? { coverTheme: pd.coverTheme } : {}),
            ...(pd.bio !== undefined ? { bio: pd.bio } : {})
          };
        });
      }
      if (Array.isArray(result.trainees) && deltas.profilesDelta.trainees) {
        result.trainees = result.trainees.map((t: any) => {
          const pd = deltas.profilesDelta?.trainees?.[t.id] || (t.code ? deltas.profilesDelta?.trainees?.[String(t.code).toUpperCase()] : undefined);
          if (!pd) return t;
          return {
            ...t,
            ...(pd.photoUrl !== undefined ? { photoUrl: pd.photoUrl } : {}),
            ...(pd.coverImage !== undefined ? { coverImage: pd.coverImage } : {}),
            ...(pd.coverTheme !== undefined ? { coverTheme: pd.coverTheme } : {}),
            ...(pd.bio !== undefined ? { bio: pd.bio } : {})
          };
        });
      }
      loadedCount++;
    }
  } catch (deltaMergeErr) {
    console.warn('[FirestoreStorage] Live delta merge notice:', deltaMergeErr);
  }

  return loadedCount > 0 ? result : null;
}

export function getFirestoreQuotaMetrics() {
  checkDateRollover();

  const now = Date.now();
  const unlockAt = quotaResetUntilMs > 0 ? quotaResetUntilMs : (quotaExceededNoticeTime + QUOTA_BACKOFF_MS);
  const isBackoff = isQuotaExceeded && (now < unlockAt);
  const backoffRemaining = isBackoff ? Math.ceil((unlockAt - now) / 1000) : 0;

  const partitions = (Object.keys(DOMAIN_QUOTA_CONFIG) as QuotaDomain[]).map((domain) => {
    const cfg = DOMAIN_QUOTA_CONFIG[domain];
    const used = domainWritesToday[domain] || 0;
    const remaining = Math.max(0, cfg.dailyWriteLimit - used);
    const pct = Number(((used / Math.max(1, cfg.dailyWriteLimit)) * 100).toFixed(2));
    const hourlyCap = DOMAIN_HOURLY_PACING_LIMIT[domain];
    const hourlyUsed = domainWritesThisHour[domain] || 0;
    return {
      domain,
      labelAr: cfg.labelAr,
      usedWrites: used,
      dailyWriteLimit: cfg.dailyWriteLimit,
      remainingWrites: remaining,
      percentageUsed: pct,
      protected: cfg.protected,
      priority: cfg.priority,
      blocked: !cfg.protected && (used >= cfg.dailyWriteLimit || (Boolean(hourlyCap) && hourlyUsed >= (hourlyCap || 0))),
      hourlyUsed: hourlyCap ? hourlyUsed : undefined,
      hourlyLimit: hourlyCap,
      autoBorrowingActive: cfg.protected
    };
  });

  const tierDefs: Array<{ tier: 1 | 2 | 3 | 4; labelAr: string; policyAr: string }> = [
    { tier: 1, labelAr: 'الأولوية 1: تسجيل وبيانات الطلاب والشهادات', policyAr: '30% محمية بالكامل (6,000 وحدة) — تتمدد أولاً عند الحاجة' },
    { tier: 2, labelAr: 'الأولوية 2: ماليات المركز وسنداته (JSON فقط)', policyAr: '25% محمية بالكامل (5,000 وحدة) — الإيصال من القالب بدون صور' },
    { tier: 3, labelAr: 'الأولوية 3: الدرجات ونقاط الطلاب وحالة الواجبات', policyAr: '30% محمية بالكامل (6,000 وحدة) — الدرجات محمية ضد تأجيل الوسائط' },
    { tier: 4, labelAr: 'الأولوية 4: النجاح بوك والوسائط والحضور الإداري', policyAr: '15% مرنة (3,000 وحدة) — تُؤجَّل لطابور نهاية اليوم/الجمعة عند 70%/85%' }
  ];

  const priorityTiers = tierDefs.map((td) => {
    const tierParts = partitions.filter((p) => p.priority === td.tier);
    const allocatedWrites = tierParts.reduce((s, p) => s + p.dailyWriteLimit, 0);
    const usedWrites = tierParts.reduce((s, p) => s + p.usedWrites, 0);
    return {
      tier: td.tier,
      labelAr: td.labelAr,
      policyAr: td.policyAr,
      sharePct: Math.round((allocatedWrites / DAILY_FREE_WRITES) * 100),
      allocatedWrites,
      usedWrites,
      remainingWrites: Math.max(0, allocatedWrites - usedWrites),
      domains: tierParts.map((p) => p.domain)
    };
  });

  const resetAtCairo = getNextCairoResetTimeLabel();
  const pressure = getGlobalQuotaPressureSummary();

  return {
    date: currentTrackingDate,
    readsToday: readsCountToday,
    writesToday: writesCountToday,
    deletesToday: deletesCountToday,
    isLocalContainerCounter: true,
    counterSource: 'internal_counter' as const,
    thresholdsPct: QUOTA_THRESHOLDS_PCT,
    pressure,
    resetAtCairo,
    studentLimits: STUDENT_DAILY_LIMITS,
    limits: {
      dailyReads: DAILY_FREE_READS,
      dailyWrites: DAILY_FREE_WRITES,
      dailyDeletes: DAILY_FREE_DELETES,
      maxCloudMediaBytes: MAX_CLOUD_MEDIA_BYTES
    },
    remaining: {
      reads: Math.max(0, DAILY_FREE_READS - readsCountToday),
      writes: Math.max(0, DAILY_FREE_WRITES - writesCountToday),
      deletes: Math.max(0, DAILY_FREE_DELETES - deletesCountToday)
    },
    percentageUsed: {
      reads: pressure.readPct,
      writes: pressure.writePct,
      deletes: pressure.deletePct,
      peak: pressure.peakPct
    },
    partitions,
    priorityTiers,
    circuitBreaker: {
      active: isBackoff,
      remainingSeconds: backoffRemaining,
      lastNotice: quotaExceededNoticeTime ? new Date(quotaExceededNoticeTime).toISOString() : null,
      lastError: lastQuotaErrorMessage
    },
    health: isBackoff
      ? 'quota_exhausted_backoff'
      : pressure.peakPct >= QUOTA_THRESHOLDS_PCT.criticalReserve
      ? 'critical_95'
      : pressure.peakPct >= QUOTA_THRESHOLDS_PCT.elevated
      ? 'elevated_85'
      : pressure.peakPct >= QUOTA_THRESHOLDS_PCT.warning
      ? 'warning_70'
      : 'optimal'
  };
}

const missingMediaNegCache = new Map<string, number>();
const knownCloudMediaSet = new Set<string>();

function toMediaFirestoreDocId(filename: string): string | null {
  const clean = String(filename || '').trim().toLowerCase();
  if (!/^[a-f0-9]{16,64}\.(jpg|jpeg|png|webp|gif|svg|webm|mp4|mov|mp3|ogg|wav|m4a|pdf|ppt|pptx)$/.test(clean)) {
    return null;
  }
  return `media_${clean.replace(/[^a-z0-9]/g, '_')}`;
}

const MEDIA_SPLIT_CHUNK_CHARS = 540000;
const MAX_CLOUD_MEDIA_PARTS = 48;

export async function saveMediaToFirestore(
  filename: string,
  buffer: Buffer,
  mimeType: string,
  opts?: { maxBytes?: number; bypassDailyCap?: boolean }
): Promise<boolean> {
  const docId = toMediaFirestoreDocId(filename);
  if (!docId || !buffer || buffer.length === 0) return false;
  if (knownCloudMediaSet.has(docId)) return true;
  if (isFirestoreWriteBlocked()) return false;
  // Firestore holds metadata/links only. Binary media is capped at the small-image limit; bypass flags are ignored.
  const maxAllowedBytes = MAX_CLOUD_MEDIA_BYTES;
  if (buffer.length > maxAllowedBytes) {
    console.warn(`[FirestoreQuotaPartition] Skipping cloud media upload for ${filename} (${Math.round(buffer.length / 1024)} KB > ${Math.round(maxAllowedBytes / 1024)} KB cap). Keeping locally / Google Drive.`);
    return false;
  }
  // Check 1 read unit first using fieldMask (avoids downloading full 500KB Base64 payload!)
  if (!isFirestoreReadBlocked()) {
    try {
      const existing = await restReadDoc(docId, 3500, ['updatedAt', 'isSplit']);
      if (existing.status === 'ok' && (existing.fields?.updatedAt?.integerValue || existing.fields?.isSplit?.booleanValue)) {
        knownCloudMediaSet.add(docId);
        missingMediaNegCache.delete(docId);
        return true;
      }
    } catch {}
  }
  const estUnits = Math.max(1, Math.ceil((buffer.length * 1.37) / 1024));
  const targetDomain: QuotaDomain = 'media';
  const gate = canWriteDomain(targetDomain, estUnits);
  if (!gate.allowed) {
    console.warn(`[FirestoreQuotaPartition] Media daily budget reached (${gate.reason}). Keeping ${filename} locally to protect points/attendance/payments/certificates.`);
    return false;
  }
  const resolvedMime = mimeType || 'image/jpeg';
  const cleanName = filename.toLowerCase();
  try {
    const b64 = buffer.toString('base64');
    // Fast single-doc path for small files (<= ~460 KB binary)
    if (b64.length <= MEDIA_SPLIT_CHUNK_CHARS) {
      const dataUri = `data:${resolvedMime};base64,${b64}`;
      const serialized = JSON.stringify({ filename: cleanName, mimeType: resolvedMime, dataUri });
      if (serialized.length <= 850000) {
        missingMediaNegCache.delete(docId);
        await restWriteDoc(docId, {
          payload: { stringValue: serialized },
          isDelta: { booleanValue: true },
          isSplit: { booleanValue: false },
          itemCount: { integerValue: '1' },
          updatedAt: { integerValue: String(Date.now()) }
        }, 8000);
        recordFirestoreWrite(Math.max(1, Math.ceil(serialized.length / 1024)), 'media');
        knownCloudMediaSet.add(docId);
        return true;
      }
    }

    // Multi-part chunked path for large videos, PowerPoints, and PDFs (up to ~18 MB)
    const totalParts = Math.ceil(b64.length / MEDIA_SPLIT_CHUNK_CHARS);
    if (totalParts > MAX_CLOUD_MEDIA_PARTS) {
      return false;
    }

    const partIndices = Array.from({ length: totalParts }, (_, i) => i);
    for (let i = 0; i < partIndices.length; i += 5) {
      const batch = partIndices.slice(i, i + 5);
      await Promise.all(
        batch.map(async (idx) => {
          const partNum = idx + 1;
          const chunk = b64.slice(idx * MEDIA_SPLIT_CHUNK_CHARS, (idx + 1) * MEDIA_SPLIT_CHUNK_CHARS);
          const partDocId = `${docId}_p${partNum}`;
          await restWriteDoc(partDocId, {
            payload: { stringValue: chunk },
            isDelta: { booleanValue: true },
            isSplit: { booleanValue: true },
            part: { integerValue: String(partNum) },
            totalParts: { integerValue: String(totalParts) },
            updatedAt: { integerValue: String(Date.now()) }
          }, 9000);
          recordFirestoreWrite(Math.max(1, Math.ceil(chunk.length / 1024)), 'media');
        })
      );
    }

    const manifest = JSON.stringify({
      filename: cleanName,
      mimeType: resolvedMime,
      isSplit: true,
      totalParts,
      byteLength: buffer.length
    });
    missingMediaNegCache.delete(docId);
    await restWriteDoc(docId, {
      payload: { stringValue: manifest },
      isDelta: { booleanValue: true },
      isSplit: { booleanValue: true },
      totalParts: { integerValue: String(totalParts) },
      part: { integerValue: '1' },
      itemCount: { integerValue: String(totalParts) },
      updatedAt: { integerValue: String(Date.now()) }
    }, 8000);
    recordFirestoreWrite(Math.max(1, Math.ceil(Buffer.byteLength(manifest, 'utf8') / 1024)), 'media');
    return true;
  } catch (err: any) {
    handleQuotaExceeded(err);
    return false;
  }
}

export async function saveMediaPartToFirestore(
  filename: string,
  partNumber: number,
  totalParts: number,
  chunkBase64: string
): Promise<boolean> {
  if (isFirestoreWriteBlocked()) return false;
  // Large multi-part binaries (PDF/PPTX/video) are no longer stored in Firestore — use Google Drive / local LAN cache.
  if (process.env.NAGAH_ALLOW_FIRESTORE_MEDIA_PARTS !== '1') return false;
  const docId = toMediaFirestoreDocId(filename);
  if (!docId || partNumber < 1 || partNumber > MAX_CLOUD_MEDIA_PARTS || totalParts < 1 || totalParts > MAX_CLOUD_MEDIA_PARTS) {
    return false;
  }
  if (!chunkBase64 || chunkBase64.length > 850000) return false;
  const estUnits = Math.max(1, Math.ceil(chunkBase64.length / 1024));
  const gate = canWriteDomain('media', estUnits);
  if (!gate.allowed) {
    console.warn(`[FirestoreQuotaPartition] Blocked media part ${partNumber}/${totalParts} (${gate.reason}).`);
    return false;
  }
  try {
    const partDocId = `${docId}_p${partNumber}`;
    await restWriteDoc(partDocId, {
      payload: { stringValue: chunkBase64 },
      isDelta: { booleanValue: true },
      isSplit: { booleanValue: true },
      part: { integerValue: String(partNumber) },
      totalParts: { integerValue: String(totalParts) },
      updatedAt: { integerValue: String(Date.now()) }
    }, 9000);
    recordFirestoreWrite(Math.max(1, Math.ceil(chunkBase64.length / 1024)), 'media');
    return true;
  } catch (err: any) {
    handleQuotaExceeded(err);
    return false;
  }
}

export async function finalizeSplitMediaInFirestore(
  filename: string,
  mimeType: string,
  totalParts: number,
  byteLength?: number
): Promise<boolean> {
  if (isFirestoreWriteBlocked()) return false;
  if (process.env.NAGAH_ALLOW_FIRESTORE_MEDIA_PARTS !== '1') return false;
  const docId = toMediaFirestoreDocId(filename);
  if (!docId || totalParts < 1 || totalParts > MAX_CLOUD_MEDIA_PARTS) return false;
  if (!canWriteDomain('media', 1).allowed) return false;
  try {
    const manifest = JSON.stringify({
      filename: filename.toLowerCase(),
      mimeType: mimeType || 'application/octet-stream',
      isSplit: true,
      totalParts,
      ...(typeof byteLength === 'number' ? { byteLength } : {})
    });
    missingMediaNegCache.delete(docId);
    await restWriteDoc(docId, {
      payload: { stringValue: manifest },
      isDelta: { booleanValue: true },
      isSplit: { booleanValue: true },
      totalParts: { integerValue: String(totalParts) },
      part: { integerValue: '1' },
      itemCount: { integerValue: String(totalParts) },
      updatedAt: { integerValue: String(Date.now()) }
    }, 8000);
    recordFirestoreWrite(Math.max(1, Math.ceil(Buffer.byteLength(manifest, 'utf8') / 1024)), 'media');
    knownCloudMediaSet.add(docId);
    return true;
  } catch (err: any) {
    handleQuotaExceeded(err);
    return false;
  }
}

export async function loadMediaFromFirestore(filename: string): Promise<{ buffer: Buffer; mimeType: string } | null> {
  const docId = toMediaFirestoreDocId(filename);
  if (!docId || isFirestoreReadBlocked()) return null;

  const negTs = missingMediaNegCache.get(docId);
  if (negTs && Date.now() - negTs < 2 * 60 * 1000) {
    return null;
  }

  try {
    const res = await restReadDoc(docId, 7000);
    if (res.status === 'not_found') {
      missingMediaNegCache.set(docId, Date.now());
      return null;
    }
    if (res.status !== 'ok') return null;

    const rawPayload = res.fields?.payload?.stringValue;
    if (!rawPayload) return null;
    const parsed = JSON.parse(rawPayload);

    // Multi-part split media (videos, PowerPoints, large PDFs)
    if (parsed?.isSplit && Number(parsed?.totalParts) >= 1) {
      const totalParts = Math.min(MAX_CLOUD_MEDIA_PARTS, Math.max(1, Number(parsed.totalParts)));
      const chunks: string[] = new Array(totalParts);
      const partIndices = Array.from({ length: totalParts }, (_, i) => i);
      for (let i = 0; i < partIndices.length; i += 6) {
        const batch = partIndices.slice(i, i + 6);
        const batchResults = await Promise.all(
          batch.map(async (idx) => {
            const pRes = await restReadDoc(`${docId}_p${idx + 1}`, 8000);
            if (pRes.status !== 'ok') return null;
            return pRes.fields?.payload?.stringValue || null;
          })
        );
        for (let j = 0; j < batch.length; j++) {
          const val = batchResults[j];
          if (!val) return null;
          chunks[batch[j]] = val;
        }
      }
      const buffer = Buffer.from(chunks.join(''), 'base64');
      if (buffer.length === 0) return null;
      knownCloudMediaSet.add(docId);
      return {
        buffer,
        mimeType: String(parsed?.mimeType || 'application/octet-stream')
      };
    }

    const dataUri = String(parsed?.dataUri || '');
    const m = /^data:([^;]+);base64,([A-Za-z0-9+/=\s]+)$/.exec(dataUri);
    if (!m) return null;
    const buffer = Buffer.from(m[2].replace(/\s+/g, ''), 'base64');
    if (buffer.length === 0) return null;
    knownCloudMediaSet.add(docId);
    return {
      buffer,
      mimeType: String(parsed?.mimeType || m[1] || 'image/jpeg')
    };
  } catch (err: any) {
    handleQuotaExceeded(err);
    return null;
  }
}

// ============================================================================
// Compact Serverless Lab Cloud Sync (uses already-allowlisted nagah_store/devices)
// Zero Firestore impact on stateful Node/Cloud Run servers; keeps 12-PC Lab,
// Student Kiosk, Quick Questions, Active Exams & Live Monitor working on Cloud.
// ============================================================================
export interface LabCloudState {
  __nagahLabCloud: 1;
  devices: any[];
  quickQuestion: any | null;
  quickQuestionUpdatedAt?: number;
  externalActivity: any | null;
  externalActivityUpdatedAt?: number;
  nagahHoot?: any | null;
  nagahHootUpdatedAt?: number;
  assignments?: any[];
  assignmentsUpdatedAt?: number;
  labStatus: Record<string, any>;
  activeCeremony: any | null;
  lastPointsAwarded?: {
    traineeIds: string[];
    studentCodes?: string[];
    points: number;
    reason: string;
    timestamp: number;
    traineeTotals?: Record<string, number>;
    codeTotals?: Record<string, number>;
  } | null;
  activeCeremonyUpdatedAt?: number;
  activeWheel?: {
    id: string;
    phase: 'open' | 'spinning' | 'winner' | 'closed';
    items: Array<{ id: string; label: string; color?: string }>;
    targetIndex?: number;
    winnerLabel?: string;
    winnerId?: string;
    winnerPoints?: number;
    rotationDeg?: number;
    durationMs?: number;
    title?: string;
    groupId?: string;
    groupName?: string;
    broadcastToAllLab?: boolean;
    startedAt?: number;
    updatedAt: number;
  } | null;
  activeWheelUpdatedAt?: number;
  labExamProgress: Record<string, Record<string, any>>;
  recentPulseStudents: Array<{
    studentCode: string;
    studentName: string;
    lastSeenAt: number;
    branchId?: string;
    groupId?: string;
    deviceId?: string;
  }>;
  raisedHands?: Array<{
    studentCode: string;
    studentName: string;
    reason: string;
    raisedAt: number;
    branchId?: string;
  }>;
  raisedHandsUpdatedAt?: number;
  labMessages?: Array<{
    id: string;
    fromRole: 'student' | 'trainer';
    studentCode: string;
    studentName: string;
    text: string;
    createdAt: number;
    branchId?: string;
    acked?: boolean;
  }>;
  labMessagesUpdatedAt?: number;
  pushedFile?: {
    id: string;
    fileName: string;
    fileUrl?: string;
    fileBase64?: string;
    fileType?: string;
    courseName?: string;
    openImmediately?: boolean;
    timestamp: number;
  } | null;
  pushedFileUpdatedAt?: number;
  activeUrl?: {
    url: string;
    title?: string;
    timestamp: number;
  } | null;
  activeUrlUpdatedAt?: number;
  screenState?: {
    isSharing: boolean;
    sourceType: 'screen' | 'powerpoint' | 'pdf' | null;
    title?: string;
    trainerName?: string;
    slideIndex?: number;
    totalSlides?: number;
    updatedAt: number;
  } | null;
  latestScreenFrame?: string;
  latestScreenFrameUpdatedAt?: number;
  browseControl?: {
    mode: 'student' | 'trainer';
    currentPage: number;
    totalPages: number;
    scrollRatio: number;
    zoom: number;
    updatedAt: number;
  } | null;
  studentScreens?: Record<string, {
    studentCode: string;
    studentName: string;
    frame: string;
    isLive: boolean;
    updatedAt: number;
    branchId: string;
  }>;
  pendingScreenRequests?: Record<string, {
    trainerName: string;
    requestedAt: number;
  }>;
  revisionState?: any;
  revisionStateUpdatedAt?: number;
  portalControl?: any;
  masterLease?: any;
  dailyStudentUsage?: Record<string, { date: string; firstSeenAt: number; lastSeenAt: number; minutesUsed: number; writesUsed: number }>;
  leftStudents?: Record<string, number>;
  lastResetAt: number;
  updatedAt: number;
}

const LAB_CLOUD_DOC_ID = 'devices';
const LAB_CLOUD_READ_CACHE_MS = 5000;
const LAB_CLOUD_PREWRITE_REFRESH_MS = 30000;
const LAB_CLOUD_DEVICE_STALE_MS = 12 * 60 * 60 * 1000;
const LAB_RECENT_PULSE_TTL_MS = 180 * 1000;
const LAB_LEFT_STUDENT_TTL_MS = 30 * 60 * 1000;
const LAB_INBOX_TTL_MS = 2 * 60 * 60 * 1000;
const LAB_GLOBAL_NONURGENT_WRITE_MS = 15 * 1000;

let cachedLabCloudState: LabCloudState | null = null;
let inflightLabCloudRead: Promise<LabCloudState | null> | null = null;
let lastLabCloudReadAt = 0;
let lastLabCloudWriteAt = 0;
let lastLabCloudNonUrgentWriteAt = 0;
let lastLabCloudWrittenHash = '';
const lastLabCloudWriteByKey: Record<string, number> = {};

export function isServerlessLabRuntime(): boolean {
  return Boolean(
    IS_SERVERLESS_STORAGE ||
      IS_CLOUD_RUN ||
      process.env.VERCEL ||
      (typeof globalThis !== 'undefined' && (globalThis as any).__NAGAH_CLOUDFLARE_WORKER__)
  );
}

export function shouldSyncLabToCloud(): boolean {
  // Quota protection (Firestore Enterprise bills per KiB): lab live state syncs to the cloud ONLY on
  // serverless (Cloud), Cloud Run, or when hybrid sync is explicitly enabled (NAGAH_HYBRID_SYNC=1).
  // Pure LAN / desktop servers run 100% in RAM + WebSockets (zero Firestore reads/writes).
  if (process.env.NAGAH_HYBRID_SYNC === '0' || process.env.NAGAH_DISABLE_FIRESTORE_SYNC === 'true') {
    return false;
  }
  return isServerlessLabRuntime() || process.env.NAGAH_HYBRID_SYNC === '1';
}

function createEmptyLabCloudState(): LabCloudState {
  return {
    __nagahLabCloud: 1,
    devices: [],
    quickQuestion: null,
    quickQuestionUpdatedAt: 0,
    externalActivity: null,
    externalActivityUpdatedAt: 0,
    nagahHoot: null,
    nagahHootUpdatedAt: 0,
    assignments: [],
    assignmentsUpdatedAt: 0,
    labStatus: {},
    activeCeremony: null,
    activeCeremonyUpdatedAt: 0,
    lastPointsAwarded: null,
    activeWheel: null,
    activeWheelUpdatedAt: 0,
    labExamProgress: {},
    recentPulseStudents: [],
    raisedHands: [],
    raisedHandsUpdatedAt: 0,
    labMessages: [],
    labMessagesUpdatedAt: 0,
    pushedFile: null,
    pushedFileUpdatedAt: 0,
    activeUrl: null,
    activeUrlUpdatedAt: 0,
    studentScreens: {},
    pendingScreenRequests: {},
    revisionState: undefined,
    revisionStateUpdatedAt: 0,
    portalControl: undefined,
    masterLease: undefined,
    dailyStudentUsage: {},
    leftStudents: {},
    lastResetAt: 0,
    updatedAt: 0
  };
}

function compactDeviceForLabCloud(d: any): any {
  if (!d || typeof d !== 'object') return null;
  const copy: any = {
    id: d.id || d.deviceId,
    deviceId: d.deviceId || d.id,
    name: d.name || d.deviceId || d.id,
    branchId: d.branchId || 'branch-1',
    groupId: d.groupId || '',
    ipAddress: d.ipAddress || '',
    isOnline: Boolean(d.isOnline),
    status: d.status || (d.isOnline ? 'online' : 'idle'),
    sessionLocked: Boolean(d.sessionLocked || d.status === 'locked'),
    focusLocked: Boolean(d.focusLocked),
    assignedUser: d.assignedUser || 'جهاز معمل (متاح)',
    lastHeartbeat: d.lastHeartbeat || new Date(0).toISOString(),
    loggedInAt: d.loggedInAt || null,
    leftAt: typeof d.leftAt === 'number' ? d.leftAt : undefined,
    sessionHourSlot: d.sessionHourSlot || null,
    overtimeSince: d.overtimeSince,
    overtimeExamActive: Boolean(d.overtimeExamActive),
    overtimeGraceStartedAt: d.overtimeGraceStartedAt,
    examInProgress: Boolean(d.examInProgress),
    activeExamId: d.activeExamId || null,
    currentTraineeId: d.currentTraineeId || null,
    currentTraineeCode: d.currentTraineeCode || null,
    currentTraineeName: d.currentTraineeName || null,
    ackedActivityId: d.ackedActivityId || undefined,
    ackedActivityVersion: typeof d.ackedActivityVersion === 'number' ? d.ackedActivityVersion : undefined,
    ackedAt: typeof d.ackedAt === 'number' ? d.ackedAt : undefined,
    ackedQuestionId: d.ackedQuestionId || undefined,
    ackedHootRoomId: d.ackedHootRoomId || undefined
  };
  const photo = typeof d.currentTraineePhoto === 'string' ? d.currentTraineePhoto.trim() : '';
  if (photo && !(photo.startsWith('data:') && photo.length > 1200)) {
    copy.currentTraineePhoto = photo;
  }
  return copy;
}

function compactQuestionForLabCloud(q: any): any | null {
  if (!q || typeof q !== 'object') return null;
  const compact: any = {
    id: q.id,
    version: Number(q.version || q.createdAt || 1),
    type: q.type,
    questionText: typeof q.questionText === 'string' ? q.questionText.slice(0, 1200) : '',
    correctAnswer: q.correctAnswer || '',
    correctAnswers: Array.isArray(q.correctAnswers) ? q.correctAnswers : [],
    defaultPoints: Number(q.defaultPoints ?? 10) || 10,
    revealed: Boolean(q.revealed),
    closed: Boolean(q.closed),
    options: Array.isArray(q.options) ? q.options : [],
    answers: q.answers && typeof q.answers === 'object' ? q.answers : {},
    createdAt: Number(q.createdAt || Date.now()),
    updatedAt: Number(q.updatedAt || q.createdAt || Date.now())
  };
  if (typeof q.questionImage === 'string' && q.questionImage.length > 0 && !q.questionImage.startsWith('data:') && q.questionImage.length <= 2000) {
    // Only URL references are synced; Base64 images stay in local LAN memory (Firestore Enterprise bills per KiB).
    compact.questionImage = q.questionImage;
  }
  return compact;
}

function compactExternalActivityForLabCloud(act: any): any | null {
  if (!act || typeof act !== 'object') return null;
  return {
    ...act,
    version: Number(act.version || act.updatedAt || 1),
    participants: Array.isArray(act.participants) ? act.participants.slice(0, 100) : []
  };
}

function compactNagahHootForLabCloud(nh: any): any | null {
  if (!nh || typeof nh !== 'object') return null;
  if (!nh.isActive) {
    return nh.updatedAt
      ? {
          isActive: false,
          roomId: nh.roomId || '',
          closedByHost: Boolean(nh.closedByHost),
          updatedAt: Number(nh.updatedAt || 0)
        }
      : null;
  }
  return {
    ...nh,
    closedByHost: false,
    questions: Array.isArray(nh.questions) ? nh.questions.slice(0, 60) : [],
    players: nh.players && typeof nh.players === 'object' ? nh.players : {},
    answeredThisQuestion: nh.answeredThisQuestion && typeof nh.answeredThisQuestion === 'object' ? nh.answeredThisQuestion : {}
  };
}

function sanitizeLabDevicesList(
  devicesList: any[],
  lastResetAt: number,
  leftStudents: Record<string, number>
): any[] {
  const byDevId = new Map<string, any>();
  for (const rawDev of Array.isArray(devicesList) ? devicesList : []) {
    const dev = compactDeviceForLabCloud(rawDev);
    if (!dev || !dev.deviceId) continue;
    const key = String(dev.deviceId).trim();

    const codeUpper = dev.currentTraineeCode ? String(dev.currentTraineeCode).trim().toUpperCase() : '';
    const loggedMs = dev.loggedInAt ? new Date(dev.loggedInAt).getTime() : 0;
    const hbMs = dev.lastHeartbeat ? new Date(dev.lastHeartbeat).getTime() : 0;
    const leftAtMs = Number(dev.leftAt || 0);
    const recordedLeftMs = codeUpper ? Number(leftStudents[codeUpper] || 0) : 0;

    if (
      (lastResetAt > 0 && loggedMs > 0 && loggedMs < lastResetAt) ||
      (recordedLeftMs > 0 && loggedMs > 0 && loggedMs < recordedLeftMs) ||
      (leftAtMs > 0 && leftAtMs >= hbMs && leftAtMs >= loggedMs)
    ) {
      dev.isOnline = false;
      dev.status = 'idle';
      dev.currentTraineeId = null;
      dev.currentTraineeCode = null;
      dev.currentTraineeName = null;
      dev.assignedUser = 'جهاز معمل (متاح)';
      dev.ackedActivityId = undefined;
      dev.ackedActivityVersion = undefined;
    }

    const prev = byDevId.get(key);
    if (!prev) {
      byDevId.set(key, dev);
    } else {
      const prevTs = Math.max(
        prev.lastHeartbeat ? new Date(prev.lastHeartbeat).getTime() : 0,
        Number(prev.leftAt || 0)
      );
      const curTs = Math.max(hbMs, leftAtMs);
      if (curTs >= prevTs) {
        byDevId.set(key, dev);
      }
    }
  }

  // Enforce 1 active seat per traineeId across devices (newest login/heartbeat wins)
  const bestSeatByTrainee = new Map<string, { key: string; ts: number }>();
  for (const [key, dev] of byDevId.entries()) {
    const tKey = dev.currentTraineeId ? String(dev.currentTraineeId) : (dev.currentTraineeCode ? `c:${String(dev.currentTraineeCode).toUpperCase()}` : '');
    if (!tKey) continue;
    const ts = Math.max(
      dev.loggedInAt ? new Date(dev.loggedInAt).getTime() : 0,
      dev.lastHeartbeat ? new Date(dev.lastHeartbeat).getTime() : 0
    );
    const best = bestSeatByTrainee.get(tKey);
    if (!best || ts > best.ts) {
      bestSeatByTrainee.set(tKey, { key, ts });
    }
  }

  for (const [key, dev] of byDevId.entries()) {
    const tKey = dev.currentTraineeId ? String(dev.currentTraineeId) : (dev.currentTraineeCode ? `c:${String(dev.currentTraineeCode).toUpperCase()}` : '');
    if (!tKey) continue;
    const winner = bestSeatByTrainee.get(tKey);
    if (winner && winner.key !== key) {
      dev.isOnline = false;
      dev.status = 'idle';
      dev.currentTraineeId = null;
      dev.currentTraineeCode = null;
      dev.currentTraineeName = null;
      dev.assignedUser = 'جهاز معمل (متاح)';
    }
  }

  return Array.from(byDevId.values()).slice(0, 60);
}

function normalizeLabCloudPayload(raw: any): LabCloudState {
  if (!raw) return createEmptyLabCloudState();
  if (Array.isArray(raw)) {
    return {
      ...createEmptyLabCloudState(),
      devices: sanitizeLabDevicesList(raw, 0, {})
    };
  }
  if (typeof raw === 'object') {
    const now = Date.now();
    const lastResetAt = Number(raw.lastResetAt || 0);
    const leftStudents: Record<string, number> = {};
    if (raw.leftStudents && typeof raw.leftStudents === 'object') {
      for (const [k, v] of Object.entries(raw.leftStudents)) {
        const ts = Number(v || 0);
        if (k && ts > 0 && now - ts <= LAB_LEFT_STUDENT_TTL_MS) {
          leftStudents[String(k).trim().toUpperCase()] = ts;
        }
      }
    }
    const devices = sanitizeLabDevicesList(raw.devices || [], lastResetAt, leftStudents);
    const pulses = Array.isArray(raw.recentPulseStudents)
      ? raw.recentPulseStudents
          .filter((p: any) => p && p.studentCode && Number(p.lastSeenAt || 0) >= now - LAB_RECENT_PULSE_TTL_MS)
          .slice(0, 60)
      : [];
    const assignments = Array.isArray(raw.assignments)
      ? raw.assignments.filter((a: any) => a && (!a.expiresAt || Number(a.expiresAt) > now)).slice(0, 20)
      : [];
    const raisedHands = Array.isArray(raw.raisedHands)
      ? raw.raisedHands
          .filter((h: any) => h && h.studentCode && Number(h.raisedAt || 0) >= now - LAB_INBOX_TTL_MS)
          .slice(0, 35)
      : [];
    const labMessages = Array.isArray(raw.labMessages)
      ? raw.labMessages
          .filter((m: any) => m && m.id && m.studentCode && Number(m.createdAt || 0) >= now - LAB_INBOX_TTL_MS)
          .slice(-40)
      : [];
    const pushedFile =
      raw.pushedFile && typeof raw.pushedFile === 'object' && raw.pushedFile.fileName && Number(raw.pushedFile.timestamp || 0) >= now - LAB_INBOX_TTL_MS
        ? raw.pushedFile
        : null;
    const activeUrl =
      raw.activeUrl && typeof raw.activeUrl === 'object' && raw.activeUrl.url && Number(raw.activeUrl.timestamp || 0) >= now - LAB_INBOX_TTL_MS
        ? raw.activeUrl
        : null;
    const studentScreens: Record<string, any> = {};
    if (raw.studentScreens && typeof raw.studentScreens === 'object') {
      const entries = Object.entries(raw.studentScreens)
        .filter(([, v]: [string, any]) =>
          v &&
          typeof v === 'object' &&
          typeof v.frame === 'string' &&
          v.frame.startsWith('data:image/') &&
          v.frame.length <= 200000 &&
          Number(v.updatedAt || 0) >= now - 3 * 60 * 1000
        )
        .sort((a: any, b: any) => Number(b[1]?.updatedAt || 0) - Number(a[1]?.updatedAt || 0))
        .slice(0, 8);
      for (const [k, v] of entries) {
        studentScreens[String(k).trim().toUpperCase()] = v;
      }
    }
    const screenState =
      raw.screenState && typeof raw.screenState === 'object' ? raw.screenState : null;
    const latestScreenFrame =
      typeof raw.latestScreenFrame === 'string' &&
      raw.latestScreenFrame.startsWith('data:image/') &&
      raw.latestScreenFrame.length <= 260000
        ? raw.latestScreenFrame
        : undefined;
    const latestScreenFrameUpdatedAt = Number(raw.latestScreenFrameUpdatedAt || 0) || undefined;
    const browseControl =
      raw.browseControl && typeof raw.browseControl === 'object' ? raw.browseControl : null;
    return {
      __nagahLabCloud: 1,
      devices,
      quickQuestion: raw.quickQuestion || null,
      quickQuestionUpdatedAt: Number(raw.quickQuestionUpdatedAt || raw.quickQuestion?.updatedAt || 0),
      externalActivity: raw.externalActivity || null,
      externalActivityUpdatedAt: Number(raw.externalActivityUpdatedAt || raw.externalActivity?.updatedAt || 0),
      nagahHoot: raw.nagahHoot || null,
      nagahHootUpdatedAt: Number(raw.nagahHootUpdatedAt || raw.nagahHoot?.updatedAt || 0),
      assignments,
      assignmentsUpdatedAt: Number(raw.assignmentsUpdatedAt || 0),
      labStatus: raw.labStatus && typeof raw.labStatus === 'object' ? raw.labStatus : {},
      activeCeremony: raw.activeCeremony || null,
      activeCeremonyUpdatedAt: Number(raw.activeCeremonyUpdatedAt || raw.activeCeremony?.timestamp || 0),
      lastPointsAwarded:
        raw.lastPointsAwarded &&
        typeof raw.lastPointsAwarded === 'object' &&
        now - Number(raw.lastPointsAwarded.timestamp || 0) <= 5 * 60 * 1000
          ? raw.lastPointsAwarded
          : null,
      activeWheel:
        raw.activeWheel && typeof raw.activeWheel === 'object' && raw.activeWheel.id && now - Number(raw.activeWheel.updatedAt || 0) <= 10 * 60 * 1000
          ? raw.activeWheel
          : null,
      activeWheelUpdatedAt: Number(raw.activeWheelUpdatedAt || raw.activeWheel?.updatedAt || 0),
      labExamProgress: raw.labExamProgress && typeof raw.labExamProgress === 'object' ? raw.labExamProgress : {},
      recentPulseStudents: pulses,
      raisedHands,
      raisedHandsUpdatedAt: Number(raw.raisedHandsUpdatedAt || 0),
      labMessages,
      labMessagesUpdatedAt: Number(raw.labMessagesUpdatedAt || 0),
      pushedFile,
      pushedFileUpdatedAt: Number(raw.pushedFileUpdatedAt || pushedFile?.timestamp || 0),
      activeUrl,
      activeUrlUpdatedAt: Number(raw.activeUrlUpdatedAt || activeUrl?.timestamp || 0),
      screenState,
      latestScreenFrame,
      latestScreenFrameUpdatedAt,
      browseControl,
      studentScreens,
      revisionState: raw.revisionState && typeof raw.revisionState === 'object' ? raw.revisionState : undefined,
      revisionStateUpdatedAt: Number(raw.revisionStateUpdatedAt || raw.revisionState?.updatedAt || 0),
      portalControl: raw.portalControl && typeof raw.portalControl === 'object' ? raw.portalControl : undefined,
      masterLease: raw.masterLease && typeof raw.masterLease === 'object' ? raw.masterLease : undefined,
      dailyStudentUsage: raw.dailyStudentUsage && typeof raw.dailyStudentUsage === 'object' ? raw.dailyStudentUsage : {},
      leftStudents,
      lastResetAt,
      updatedAt: Number(raw.updatedAt || 0)
    };
  }
  return createEmptyLabCloudState();
}

export async function loadLabCloudState(force = false, maxAgeMs = LAB_CLOUD_READ_CACHE_MS): Promise<LabCloudState | null> {
  if (!shouldSyncLabToCloud()) return null;
  const now = Date.now();
  if (!force && cachedLabCloudState && now - lastLabCloudReadAt < maxAgeMs) {
    return cachedLabCloudState;
  }
  const useD1 = isCloudflareD1Available();
  if (!useD1 && isFirestoreReadBlocked()) {
    return cachedLabCloudState;
  }
  if (inflightLabCloudRead) {
    return inflightLabCloudRead;
  }
  inflightLabCloudRead = (async () => {
    try {
      if (useD1) {
        try {
          const d1State = await loadLabStateFromD1(LAB_CLOUD_DOC_ID);
          lastLabCloudReadAt = Date.now();
          cachedLabCloudState = d1State ? normalizeLabCloudPayload(d1State) : createEmptyLabCloudState();
          return cachedLabCloudState;
        } catch (d1Err) {
          console.warn('[LabCloud] D1 read error, attempting Firestore failover:', d1Err);
          if (isFirestoreReadBlocked()) {
            return cachedLabCloudState || createEmptyLabCloudState();
          }
        }
      }
      let res = await readDeltaDocSafe(LAB_CLOUD_DOC_ID);
      if (res.status !== 'ok' && res.status !== 'not_found' && !cachedLabCloudState && !isFirestoreReadBlocked()) {
        res = await readDeltaDocSafe(LAB_CLOUD_DOC_ID);
      }
      lastLabCloudReadAt = Date.now();
      if (res.status === 'ok') {
        cachedLabCloudState = normalizeLabCloudPayload(res.data);
        return cachedLabCloudState;
      }
      if (res.status === 'not_found') {
        cachedLabCloudState = createEmptyLabCloudState();
        return cachedLabCloudState;
      }
      return cachedLabCloudState;
    } catch {
      return cachedLabCloudState;
    } finally {
      inflightLabCloudRead = null;
    }
  })();
  return inflightLabCloudRead;
}

export function shouldSyncLabPresenceToCloud(): boolean {
  // Mirror active lab presence cleanly across Cloud Run, AI Studio, Cloud, and LAN servers
  return shouldSyncLabToCloud();
}

let lanLabPatchChain: Promise<void> = Promise.resolve();
let lanLabPatchPendingCount = 0;

export async function patchLabCloudState(
  mutator: (state: LabCloudState) => void,
  opts?: { forceWrite?: boolean; minWriteIntervalMs?: number; throttleKey?: string; blockOnLan?: boolean }
): Promise<boolean> {
  if (!shouldSyncLabToCloud()) return false;
  // On long-lived Local LAN / Desktop servers, NEVER block HTTP responses (student logins, answers, exams)
  // waiting on slow/weak internet Firestore round-trips — mirror to Cloud asynchronously in the background!
  if (!isServerlessLabRuntime() && !opts?.blockOnLan) {
    if (lanLabPatchPendingCount >= 8) {
      return false;
    }
    lanLabPatchPendingCount += 1;
    lanLabPatchChain = lanLabPatchChain
      .then(async () => {
        try {
          await executePatchLabCloudState(mutator, opts);
        } catch {}
      })
      .finally(() => {
        lanLabPatchPendingCount = Math.max(0, lanLabPatchPendingCount - 1);
      });
    return true;
  }
  return executePatchLabCloudState(mutator, opts);
}

async function executePatchLabCloudState(
  mutator: (state: LabCloudState) => void,
  opts?: { forceWrite?: boolean; minWriteIntervalMs?: number; throttleKey?: string; blockOnLan?: boolean }
): Promise<boolean> {
  if (!shouldSyncLabToCloud()) return false;
  // Allow explicit forceWrite events AND throttled live student screen frames (screen:*),
  // live exam progress checkpoints (prog:*), throttled presence (hb:* / kiosk_hb_*), and ACKs.
  const tk = String(opts?.throttleKey || '');
  const isThrottledScreenWrite = tk.startsWith('screen:');
  const isThrottledProgressWrite = tk.startsWith('prog:');
  const isThrottledKioskAckWrite = tk.startsWith('kiosk_ack_');
  const isThrottledPresenceWrite = tk.startsWith('kiosk_hb_') || tk.startsWith('hb:');
  const isThrottledRevWrite = tk.startsWith('rev_');
  const isAllowedThrottledWrite =
    isThrottledScreenWrite ||
    isThrottledProgressWrite ||
    isThrottledKioskAckWrite ||
    isThrottledPresenceWrite ||
    isThrottledRevWrite;
  if (!opts?.forceWrite && !isAllowedThrottledWrite) {
    return false;
  }
  const useD1 = isCloudflareD1Available();
  if (!useD1 && isFirestoreWriteBlocked()) return false;

  const now = Date.now();
  const defaultMinInterval = isThrottledPresenceWrite
    ? 45000
    : isThrottledScreenWrite
    ? 2500
    : isThrottledProgressWrite
    ? 8000
    : isThrottledKioskAckWrite
    ? 3000
    : isThrottledRevWrite
    ? 800
    : 0;
  const minInterval = opts?.forceWrite
    ? 0
    : Math.max(defaultMinInterval, Number(opts?.minWriteIntervalMs || 0));
  const throttleKey = tk || '__global';
  const lastWriteForKey = tk
    ? (lastLabCloudWriteByKey[throttleKey] || 0)
    : lastLabCloudWriteAt;

  if (minInterval > 0 && now - lastWriteForKey < minInterval) {
    return false;
  }

  // SAFETY: Never overwrite nagah_store/devices with an empty doc when read quota is exhausted
  // on a cold Lambda that has no cached state — doing so would wipe active students, exams, and NagahHoot!
  if (!useD1 && isFirestoreReadBlocked() && !cachedLabCloudState) {
    return false;
  }

  // On forceWrite (logins, launches, answers, ACKs), refresh latest doc from D1/Firestore
  // so concurrent serverless invocations never overwrite each other's changes.
  const mustPullFresh =
    (useD1 || !isFirestoreReadBlocked()) &&
    (Boolean(opts?.forceWrite) ||
      !cachedLabCloudState ||
      now - lastLabCloudReadAt > LAB_CLOUD_PREWRITE_REFRESH_MS);
  const loaded = mustPullFresh
    ? await loadLabCloudState(true, opts?.forceWrite ? 0 : LAB_CLOUD_PREWRITE_REFRESH_MS)
    : cachedLabCloudState;
  if (!loaded && !useD1 && isFirestoreReadBlocked()) {
    return false;
  }
  const current = loaded || createEmptyLabCloudState();

  const draft: LabCloudState = {
    __nagahLabCloud: 1,
    devices: Array.isArray(current.devices) ? current.devices.map((d) => ({ ...d })) : [],
    quickQuestion: current.quickQuestion ? { ...current.quickQuestion, answers: { ...(current.quickQuestion.answers || {}) } } : null,
    quickQuestionUpdatedAt: Number(current.quickQuestionUpdatedAt || 0),
    externalActivity: current.externalActivity ? { ...current.externalActivity } : null,
    externalActivityUpdatedAt: Number(current.externalActivityUpdatedAt || 0),
    nagahHoot: current.nagahHoot ? JSON.parse(JSON.stringify(current.nagahHoot)) : null,
    nagahHootUpdatedAt: Number(current.nagahHootUpdatedAt || 0),
    assignments: Array.isArray(current.assignments) ? current.assignments.map((a) => ({ ...a })) : [],
    assignmentsUpdatedAt: Number(current.assignmentsUpdatedAt || 0),
    labStatus: current.labStatus && typeof current.labStatus === 'object' ? { ...current.labStatus } : {},
    activeCeremony: current.activeCeremony ? { ...current.activeCeremony } : null,
    activeCeremonyUpdatedAt: Number(current.activeCeremonyUpdatedAt || current.activeCeremony?.timestamp || 0),
    lastPointsAwarded: current.lastPointsAwarded ? JSON.parse(JSON.stringify(current.lastPointsAwarded)) : null,
    activeWheel: current.activeWheel ? JSON.parse(JSON.stringify(current.activeWheel)) : null,
    activeWheelUpdatedAt: Number(current.activeWheelUpdatedAt || current.activeWheel?.updatedAt || 0),
    labExamProgress:
      current.labExamProgress && typeof current.labExamProgress === 'object'
        ? JSON.parse(JSON.stringify(current.labExamProgress))
        : {},
    recentPulseStudents: Array.isArray(current.recentPulseStudents)
      ? current.recentPulseStudents.map((p) => ({ ...p }))
      : [],
    raisedHands: Array.isArray(current.raisedHands)
      ? current.raisedHands.map((h) => ({ ...h }))
      : [],
    raisedHandsUpdatedAt: Number(current.raisedHandsUpdatedAt || 0),
    labMessages: Array.isArray(current.labMessages)
      ? current.labMessages.map((m) => ({ ...m }))
      : [],
    labMessagesUpdatedAt: Number(current.labMessagesUpdatedAt || 0),
    pushedFile: current.pushedFile ? { ...current.pushedFile } : null,
    pushedFileUpdatedAt: Number(current.pushedFileUpdatedAt || current.pushedFile?.timestamp || 0),
    activeUrl: current.activeUrl ? { ...current.activeUrl } : null,
    activeUrlUpdatedAt: Number(current.activeUrlUpdatedAt || current.activeUrl?.timestamp || 0),
    screenState: current.screenState ? { ...current.screenState } : null,
    latestScreenFrame: current.latestScreenFrame,
    latestScreenFrameUpdatedAt: current.latestScreenFrameUpdatedAt,
    browseControl: current.browseControl ? { ...current.browseControl } : null,
    studentScreens:
      current.studentScreens && typeof current.studentScreens === 'object'
        ? { ...current.studentScreens }
        : {},
    pendingScreenRequests:
      current.pendingScreenRequests && typeof current.pendingScreenRequests === 'object'
        ? { ...current.pendingScreenRequests }
        : {},
    revisionState: current.revisionState && typeof current.revisionState === 'object' ? JSON.parse(JSON.stringify(current.revisionState)) : undefined,
    revisionStateUpdatedAt: Number(current.revisionStateUpdatedAt || current.revisionState?.updatedAt || 0),
    portalControl: current.portalControl && typeof current.portalControl === 'object' ? JSON.parse(JSON.stringify(current.portalControl)) : undefined,
    masterLease: current.masterLease && typeof current.masterLease === 'object' ? { ...current.masterLease } : undefined,
    dailyStudentUsage: current.dailyStudentUsage && typeof current.dailyStudentUsage === 'object' ? { ...current.dailyStudentUsage } : {},
    leftStudents: current.leftStudents && typeof current.leftStudents === 'object' ? { ...current.leftStudents } : {},
    lastResetAt: Number(current.lastResetAt || 0),
    updatedAt: Number(current.updatedAt || 0)
  };

  mutator(draft);

  // Sanitize & prune payload to keep nagah_store/devices ultra-compact (~3–18 KB)
  const pruneNow = Date.now();
  const cleanLeft: Record<string, number> = {};
  for (const [k, v] of Object.entries(draft.leftStudents || {})) {
    const ts = Number(v || 0);
    if (k && ts > 0 && pruneNow - ts <= LAB_LEFT_STUDENT_TTL_MS) {
      cleanLeft[String(k).trim().toUpperCase()] = ts;
    }
  }
  draft.leftStudents = cleanLeft;

  draft.devices = sanitizeLabDevicesList(draft.devices, Number(draft.lastResetAt || 0), cleanLeft).filter((d: any) => {
    const hb = d.lastHeartbeat ? new Date(d.lastHeartbeat).getTime() : 0;
    if (d.isOnline || d.currentTraineeId) return true;
    return hb === 0 || pruneNow - hb <= LAB_CLOUD_DEVICE_STALE_MS;
  });

  draft.quickQuestion = compactQuestionForLabCloud(draft.quickQuestion);
  draft.quickQuestionUpdatedAt = draft.quickQuestion ? Number(draft.quickQuestion.updatedAt || pruneNow) : Number(draft.quickQuestionUpdatedAt || pruneNow);

  draft.externalActivity = compactExternalActivityForLabCloud(draft.externalActivity);
  draft.externalActivityUpdatedAt = draft.externalActivity ? Number(draft.externalActivity.updatedAt || pruneNow) : Number(draft.externalActivityUpdatedAt || pruneNow);

  draft.nagahHoot = compactNagahHootForLabCloud(draft.nagahHoot);
  draft.nagahHootUpdatedAt = draft.nagahHoot ? Number(draft.nagahHoot.updatedAt || pruneNow) : Number(draft.nagahHootUpdatedAt || 0);

  draft.assignments = Array.isArray(draft.assignments)
    ? draft.assignments.filter((a: any) => a && (!a.expiresAt || Number(a.expiresAt) > pruneNow)).slice(0, 20)
    : [];

  draft.recentPulseStudents = draft.recentPulseStudents
    .filter((p) => p && p.studentCode && Number(p.lastSeenAt || 0) >= pruneNow - LAB_RECENT_PULSE_TTL_MS)
    .slice(0, 60);

  draft.raisedHands = Array.isArray(draft.raisedHands)
    ? draft.raisedHands
        .filter((h) => h && h.studentCode && Number(h.raisedAt || 0) >= pruneNow - LAB_INBOX_TTL_MS)
        .slice(0, 35)
    : [];

  draft.labMessages = Array.isArray(draft.labMessages)
    ? draft.labMessages
        .filter((m) => m && m.id && m.studentCode && Number(m.createdAt || 0) >= pruneNow - LAB_INBOX_TTL_MS)
        .slice(-40)
        .map((m: any) => ({
          id: String(m.id),
          fromRole: m.fromRole === 'trainer' ? 'trainer' : 'student',
          studentCode: String(m.studentCode).trim().toUpperCase(),
          studentName: String(m.studentName || m.studentCode).slice(0, 60),
          text: String(m.text || '').slice(0, 400),
          createdAt: Number(m.createdAt || pruneNow),
          branchId: m.branchId || 'global',
          acked: Boolean(m.acked)
        }))
    : [];

  if (draft.pushedFile && typeof draft.pushedFile === 'object') {
    const pf: any = {
      id: String(draft.pushedFile.id || `file-${pruneNow}`),
      fileName: String(draft.pushedFile.fileName || '').slice(0, 180),
      fileUrl: draft.pushedFile.fileUrl ? String(draft.pushedFile.fileUrl).slice(0, 1000) : undefined,
      fileType: draft.pushedFile.fileType ? String(draft.pushedFile.fileType).slice(0, 100) : undefined,
      courseId: draft.pushedFile.courseId ? String(draft.pushedFile.courseId).slice(0, 80) : undefined,
      courseName: draft.pushedFile.courseName ? String(draft.pushedFile.courseName).slice(0, 100) : undefined,
      groupId: draft.pushedFile.groupId ? String(draft.pushedFile.groupId).slice(0, 80) : undefined,
      groupName: draft.pushedFile.groupName ? String(draft.pushedFile.groupName).slice(0, 100) : undefined,
      gradeKey: draft.pushedFile.gradeKey ? String(draft.pushedFile.gradeKey).slice(0, 60) : undefined,
      openImmediately: draft.pushedFile.openImmediately !== false,
      allowUnassignedLab: draft.pushedFile.allowUnassignedLab !== undefined ? Boolean(draft.pushedFile.allowUnassignedLab) : true,
      broadcastToAllLab: draft.pushedFile.broadcastToAllLab !== undefined ? Boolean(draft.pushedFile.broadcastToAllLab) : true,
      timestamp: Number(draft.pushedFile.timestamp || pruneNow)
    };
    // NEVER inline binary (Base64) file payloads inside nagah_store/devices (Firestore Enterprise bills 1 write unit per KiB).
    // Files are served via fileUrl (local LAN cache / Google Drive / media link) — only metadata is synced.
    draft.pushedFile = pf.fileName && pruneNow - pf.timestamp <= LAB_INBOX_TTL_MS ? pf : null;
  } else {
    draft.pushedFile = null;
  }

  if (draft.activeUrl && typeof draft.activeUrl === 'object' && draft.activeUrl.url) {
    const ts = Number(draft.activeUrl.timestamp || pruneNow);
    draft.activeUrl = pruneNow - ts <= LAB_INBOX_TTL_MS
      ? {
          url: String(draft.activeUrl.url).slice(0, 1000),
          title: draft.activeUrl.title ? String(draft.activeUrl.title).slice(0, 120) : undefined,
          groupId: draft.activeUrl.groupId ? String(draft.activeUrl.groupId).slice(0, 80) : undefined,
          groupName: draft.activeUrl.groupName ? String(draft.activeUrl.groupName).slice(0, 100) : undefined,
          courseId: draft.activeUrl.courseId ? String(draft.activeUrl.courseId).slice(0, 80) : undefined,
          gradeKey: draft.activeUrl.gradeKey ? String(draft.activeUrl.gradeKey).slice(0, 60) : undefined,
          allowUnassignedLab: draft.activeUrl.allowUnassignedLab !== undefined ? Boolean(draft.activeUrl.allowUnassignedLab) : true,
          broadcastToAllLab: draft.activeUrl.broadcastToAllLab !== undefined ? Boolean(draft.activeUrl.broadcastToAllLab) : true,
          timestamp: ts
        }
      : null;
  } else {
    draft.activeUrl = null;
  }

  // Prune exam progress entries older than 6 hours, compact answersSnapshot safely, and cap per exam
  // so the trainer can always inspect each student's live question paper without exceeding Firestore 1MB cap.
  const cleanProgress: Record<string, Record<string, any>> = {};
  for (const [examId, mapObj] of Object.entries(draft.labExamProgress || {})) {
    if (!mapObj || typeof mapObj !== 'object') continue;
    const entries = Object.entries(mapObj)
      .filter(([, v]: [string, any]) => v && Number(v.updatedAt || 0) >= pruneNow - 6 * 3600 * 1000)
      .sort((a: any, b: any) => Number(b[1]?.updatedAt || 0) - Number(a[1]?.updatedAt || 0))
      .slice(0, 40)
      .map(([k, v]: [string, any]) => {
        let compactAnswers: Record<string, string> | undefined = undefined;
        if (v.answersSnapshot && typeof v.answersSnapshot === 'object') {
          const pairs = Object.entries(v.answersSnapshot).slice(0, 60);
          compactAnswers = {};
          for (const [qk, qv] of pairs) {
            if (qv === undefined || qv === null) continue;
            compactAnswers[String(qk).slice(0, 80)] = String(qv).slice(0, 260);
          }
        }
        return [
          k,
          {
            ...v,
            ...(compactAnswers ? { answersSnapshot: compactAnswers } : {})
          }
        ];
      });
    if (entries.length > 0) {
      cleanProgress[examId] = Object.fromEntries(entries);
    }
  }
  draft.labExamProgress = cleanProgress;

  if (draft.activeCeremony && pruneNow - Number(draft.activeCeremony.timestamp || 0) > 480000) {
    draft.activeCeremony = null;
  }
  if (draft.activeWheel && pruneNow - Number(draft.activeWheel.updatedAt || 0) > 10 * 60 * 1000) {
    draft.activeWheel = null;
  }

  // Prune & aggressively size-cap studentScreens so nagah_store/devices stays lightweight (saves 4KiB Firestore read units)
  // Live screen frames (Base64 JPEG) must NEVER be persisted to Firestore — they travel over LAN WebSockets only.
  draft.studentScreens = {};

  const cleanPendingScreenReqs: Record<string, { trainerName: string; requestedAt: number }> = {};
  if (draft.pendingScreenRequests && typeof draft.pendingScreenRequests === 'object') {
    for (const [k, v] of Object.entries(draft.pendingScreenRequests)) {
      if (!k || !v || typeof v !== 'object') continue;
      const reqTs = Number((v as any).requestedAt || 0);
      if (reqTs > 0 && pruneNow - reqTs <= 3 * 60 * 1000) {
        cleanPendingScreenReqs[String(k).trim().toUpperCase()] = {
          trainerName: String((v as any).trainerName || 'المدرب').slice(0, 60),
          requestedAt: reqTs
        };
      }
    }
  }
  draft.pendingScreenRequests = cleanPendingScreenReqs;

  draft.latestScreenFrame = undefined;
  draft.latestScreenFrameUpdatedAt = undefined;
  if (draft.pushedFile && draft.pushedFile.timestamp) {
    draft.pushedFileUpdatedAt = Math.max(Number(draft.pushedFileUpdatedAt || 0), Number(draft.pushedFile.timestamp));
  }

  // Prune dailyStudentUsage entries older than today (Cairo UTC+2/3 safe date match via >=24h check)
  if (draft.dailyStudentUsage && typeof draft.dailyStudentUsage === 'object') {
    const cleanUsage: Record<string, any> = {};
    for (const [k, v] of Object.entries(draft.dailyStudentUsage)) {
      if (v && Number(v.lastSeenAt || 0) >= pruneNow - 24 * 60 * 60 * 1000) {
        cleanUsage[k] = v;
      }
    }
    draft.dailyStudentUsage = cleanUsage;
  }

  draft.updatedAt = pruneNow;
  draft.__nagahLabCloud = 1;

  // Skip writing completely if structural payload (ignoring updatedAt) is identical to last cloud snapshot
  const semanticHash = hashPayload({ ...draft, updatedAt: 0 });
  if (!opts?.forceWrite && semanticHash === lastLabCloudWrittenHash) {
    cachedLabCloudState = draft;
    lastLabCloudReadAt = pruneNow;
    lastLabCloudWriteByKey[throttleKey] = pruneNow;
    return true;
  }

  let ok = false;
  if (useD1) {
    ok = await saveLabStateToD1(LAB_CLOUD_DOC_ID, draft).catch(() => false);
    // Hot failover: if Cloudflare D1 write fails during an outage, immediately persist critical exam/lab state to Firebase Firestore
    if (!ok && opts?.forceWrite && !isFirestoreWriteBlocked()) {
      console.warn('[LabCloud] Cloudflare D1 write failed — failing over to Firebase Firestore');
      ok = await writeDeltaDoc(LAB_CLOUD_DOC_ID, draft, 'devices', false);
    }
  } else {
    ok = await writeDeltaDoc(LAB_CLOUD_DOC_ID, draft, 'devices', false);
    if (!ok && opts?.forceWrite && !isFirestoreWriteBlocked()) {
      // One clean retry on transient network blip during critical broadcast/login mutations
      ok = await writeDeltaDoc(LAB_CLOUD_DOC_ID, draft, 'devices', false);
    }
  }
  if (ok) {
    cachedLabCloudState = draft;
    lastLabCloudReadAt = pruneNow;
    lastLabCloudWriteAt = pruneNow;
    if (!opts?.forceWrite) lastLabCloudNonUrgentWriteAt = pruneNow;
    lastLabCloudWrittenHash = semanticHash;
    lastLabCloudWriteByKey[throttleKey] = pruneNow;
  }
  return ok;
}

// =========================================================================
// PERMANENT REGISTERED WINDOWS LAB PCs & SIGNED COMMANDS CLOUD SYNC (nagah_store/devices_p9)
// Persists devices, pending/recent signed commands, and connection policy across
// Cloud Serverless Lambdas & Desktop server restarts while keeping pure LAN 0-quota.
// =========================================================================
export interface LabAgentsHubCloudSnapshot {
  hubSigningSecret?: string;
  devices: Record<string, any>;
  commands: any[];
  policy: any | null;
  updatedAt?: number;
}

const LAB_AGENTS_HUB_CLOUD_DOC = 'devices_p9';
let cachedLabAgentsHubCloud: LabAgentsHubCloudSnapshot | null = null;
let lastLabAgentsHubReadAt = 0;
let lastLabAgentsHubWriteAt = 0;
let lastLabAgentsHubWriteHash = '';

const COMMAND_STATUS_RANK: Record<string, number> = {
  queued: 1,
  dispatched: 2,
  executed: 3,
  failed: 3,
  rejected: 3,
  expired: 3
};

function compactLabAgentCommandsForCloud(commands: any[]): any[] {
  const cutoff = Date.now() - 2 * 60 * 60 * 1000;
  return (Array.isArray(commands) ? commands : [])
    .filter((c) => c && c.commandId && c.deviceId && (Date.parse(String(c.issuedAt || '')) || 0) >= cutoff)
    .slice(0, 120)
    .map((c) => ({
      commandId: String(c.commandId),
      idempotencyKey: c.idempotencyKey ? String(c.idempotencyKey) : undefined,
      deviceId: String(c.deviceId),
      branchId: String(c.branchId || 'branch-1'),
      labName: String(c.labName || 'المعمل الرئيسي'),
      type: String(c.type),
      payload: c.payload && typeof c.payload === 'object' ? c.payload : {},
      nonce: String(c.nonce),
      issuedAt: String(c.issuedAt),
      expiresAt: String(c.expiresAt),
      issuedById: String(c.issuedById || ''),
      issuedByName: String(c.issuedByName || ''),
      issuedByRole: String(c.issuedByRole || ''),
      signature: String(c.signature || ''),
      status: String(c.status || 'queued'),
      dispatchedAt: c.dispatchedAt || undefined,
      executedAt: c.executedAt || undefined,
      exitCode: typeof c.exitCode === 'number' ? c.exitCode : undefined,
      resultMessage: c.resultMessage ? String(c.resultMessage).slice(0, 240) : undefined
    }));
}

export async function loadLabAgentsHubCloud(force = false): Promise<LabAgentsHubCloudSnapshot | null> {
  if (!shouldSyncLabToCloud()) return null;
  const now = Date.now();
  const useD1 = isCloudflareD1Available();
  const cacheTtlMs = useD1 ? 10_000 : 60_000;
  if (!force && cachedLabAgentsHubCloud && now - lastLabAgentsHubReadAt < cacheTtlMs) {
    return cachedLabAgentsHubCloud;
  }

  // Primary Tier 1: Cloudflare D1 (5M free reads/day) -> 0 Firebase Firestore reads!
  if (useD1) {
    try {
      const d1Data = await loadLabStateFromD1(LAB_AGENTS_HUB_CLOUD_DOC);
      lastLabAgentsHubReadAt = Date.now();
      if (d1Data && typeof d1Data === 'object') {
        const snap: LabAgentsHubCloudSnapshot = {
          hubSigningSecret: undefined,
          devices: d1Data.devices && typeof d1Data.devices === 'object' ? d1Data.devices : {},
          commands: Array.isArray(d1Data.commands) ? d1Data.commands : [],
          policy: d1Data.policy && typeof d1Data.policy === 'object' ? d1Data.policy : null,
          updatedAt: Number(d1Data.updatedAt || 0)
        };
        cachedLabAgentsHubCloud = snap;
        return snap;
      }
      // Row not created yet in D1 (no outage) -> return empty snapshot with ZERO Firestore reads
      cachedLabAgentsHubCloud = { hubSigningSecret: undefined, devices: {}, commands: [], policy: null, updatedAt: 0 };
      return cachedLabAgentsHubCloud;
    } catch (d1Err) {
      console.warn('[LabAgentsHub] D1 read error, falling back to Firestore:', d1Err);
    }
  }

  if (isFirestoreReadBlocked()) return cachedLabAgentsHubCloud;
  try {
    const res = await readDeltaDocSafe(LAB_AGENTS_HUB_CLOUD_DOC);
    lastLabAgentsHubReadAt = Date.now();
    if (res.status === 'ok' && res.data && typeof res.data === 'object') {
      // SECURITY: never load or trust HMAC signing secrets from Firestore documents (derived strictly from server env/secret)
      const snap: LabAgentsHubCloudSnapshot = {
        hubSigningSecret: undefined,
        devices: res.data.devices && typeof res.data.devices === 'object' ? res.data.devices : {},
        commands: Array.isArray(res.data.commands) ? res.data.commands : [],
        policy: res.data.policy && typeof res.data.policy === 'object' ? res.data.policy : null,
        updatedAt: Number(res.data.updatedAt || 0)
      };
      cachedLabAgentsHubCloud = snap;
      return snap;
    }
    if (res.status === 'not_found') {
      cachedLabAgentsHubCloud = { hubSigningSecret: undefined, devices: {}, commands: [], policy: null, updatedAt: 0 };
      return cachedLabAgentsHubCloud;
    }
    return cachedLabAgentsHubCloud;
  } catch {
    return cachedLabAgentsHubCloud;
  }
}

export async function saveLabAgentsHubCloud(
  payload:
    | Record<string, any>
    | {
        hubSigningSecret?: string;
        devices: Record<string, any>;
        commands?: any[];
        policy?: any;
        deletedDeviceIds?: string[];
      },
  force = false
): Promise<boolean> {
  if (!shouldSyncLabToCloud()) return false;
  const useD1 = isCloudflareD1Available();
  if (!useD1 && isFirestoreWriteBlocked()) return false;
  const now = Date.now();

  const isStructured =
    payload &&
    typeof payload === 'object' &&
    'devices' in payload &&
    typeof (payload as any).devices === 'object' &&
    !Array.isArray((payload as any).devices);
  const rawDevices: Record<string, any> = isStructured ? (payload as any).devices : (payload as Record<string, any>);
  const rawCommands: any[] = isStructured && Array.isArray((payload as any).commands) ? (payload as any).commands : [];
  const rawPolicy: any = isStructured ? (payload as any).policy : null;
  const rawHubSecret: string | undefined =
    isStructured && typeof (payload as any).hubSigningSecret === 'string' && (payload as any).hubSigningSecret.length >= 24
      ? (payload as any).hubSigningSecret
      : undefined;
  const deletedSet = new Set<string>(
    isStructured && Array.isArray((payload as any).deletedDeviceIds)
      ? (payload as any).deletedDeviceIds.map((x: any) => String(x || '').trim()).filter(Boolean)
      : []
  );

  // Merge existing cloud devices & commands before writing:
  // When D1 is active, loadLabAgentsHubCloud(true) reads from D1 (0 Firestore reads).
  // When D1 is unavailable (Desktop/LAN), only read Firestore once on cold cache (never on every forced heartbeat).
  let existingCloud = cachedLabAgentsHubCloud;
  if (useD1 && (force || !existingCloud)) {
    const fresh = await loadLabAgentsHubCloud(true).catch(() => null);
    if (fresh) existingCloud = fresh;
  } else if (!useD1 && !existingCloud && !isFirestoreReadBlocked()) {
    const fresh = await loadLabAgentsHubCloud(true).catch(() => null);
    if (fresh) existingCloud = fresh;
  }

  const compactDevices: Record<string, any> = {};
  const addCompactDevice = (id: string, d: any) => {
    if (!id || !d || typeof d !== 'object' || deletedSet.has(id)) return;
    compactDevices[id] = {
      deviceId: d.deviceId || id,
      machineName: d.machineName || id,
      labSeatLabel: d.labSeatLabel || d.machineName || id,
      branchId: d.branchId || 'branch-1',
      branchName: d.branchName || '',
      labName: d.labName || 'المعمل الرئيسي',
      macAddress: d.macAddress || '',
      ipAddress: d.ipAddress || '',
      osVersion: d.osVersion || '',
      agentVersion: d.agentVersion || '1.4.0',
      appRole: d.appRole || 'nagah_lab',
      connectionMode: d.connectionMode || 'dual',
      activeServerUrl: d.activeServerUrl || '',
      status: d.status || 'offline',
      registeredAt: d.registeredAt || new Date(now).toISOString(),
      lastHeartbeatAt: d.lastHeartbeatAt || new Date(now).toISOString(),
      memoryPercent: d.memoryPercent,
      currentStudentCode: d.currentStudentCode ?? null,
      currentStudentName: d.currentStudentName ?? null,
      currentGroupId: d.currentGroupId ?? null,
      sessionActive: Boolean(d.sessionActive),
      sessionLocked: Boolean(d.sessionLocked),
      focusLocked: Boolean(d.focusLocked),
      remoteControlActive: Boolean(d.remoteControlActive),
      updateStatus: d.updateStatus || 'up_to_date',
      updatePhase: d.updatePhase || 'idle',
      downloadProgressPct: Number(d.downloadProgressPct || 0),
      stagedVersion: d.stagedVersion || undefined,
      updateMessage: d.updateMessage || '',
      deviceTokenHash: d.deviceTokenHash || '',
      // SECURITY: never persist commandSigningSecret in Firestore; derived deterministically from server LAB_COMMAND_SIGNING_SECRET
      revokedAt: d.revokedAt || undefined,
      alerts: Array.isArray(d.alerts) ? d.alerts.slice(0, 5) : []
    };
  };

  if (existingCloud?.devices) {
    for (const [id, cd] of Object.entries(existingCloud.devices)) {
      if (!deletedSet.has(id)) addCompactDevice(id, cd);
    }
  }
  for (const [id, ld] of Object.entries(rawDevices || {})) {
    if (!id || !ld || typeof ld !== 'object' || deletedSet.has(id)) continue;
    const prev = compactDevices[id];
    const lHb = Date.parse(String(ld.lastHeartbeatAt || '0')) || 0;
    const pHb = prev ? Date.parse(String(prev.lastHeartbeatAt || '0')) || 0 : -1;
    if (!prev || lHb >= pHb || ld.status === 'revoked' || (ld.commandSigningSecret && !prev.commandSigningSecret)) {
      addCompactDevice(id, { ...(prev || {}), ...ld });
    }
  }

  // Merge commands cleanly (preserve highest status rank so delivered/executed states are never rolled back)
  const mergedCmdMap = new Map<string, any>();
  for (const c of existingCloud?.commands || []) {
    if (c?.commandId) mergedCmdMap.set(String(c.commandId), c);
  }
  for (const c of rawCommands) {
    if (!c?.commandId) continue;
    const key = String(c.commandId);
    const prev = mergedCmdMap.get(key);
    if (!prev || (COMMAND_STATUS_RANK[c.status] || 0) >= (COMMAND_STATUS_RANK[prev.status] || 0)) {
      mergedCmdMap.set(key, c);
    }
  }
  const mergedCommands = compactLabAgentCommandsForCloud(
    Array.from(mergedCmdMap.values()).sort(
      (a, b) => (Date.parse(String(b.issuedAt || '')) || 0) - (Date.parse(String(a.issuedAt || '')) || 0)
    )
  );

  const mergedPolicy =
    rawPolicy && (!existingCloud?.policy || Number(rawPolicy.policyVersion || 0) >= Number(existingCloud.policy.policyVersion || 0))
      ? rawPolicy
      : existingCloud?.policy || rawPolicy || null;

  // SECURITY: never persist hubSigningSecret into Firestore devices_p9
  const mergedHubSecret: string | undefined = undefined;

  const filteredMergedCommands = mergedCommands.filter((c) => !deletedSet.has(String(c.deviceId || '')));

  // Hash ignores minor heartbeat timestamp jitter unless force=true or >35s elapsed
  const structuralDevices = Object.fromEntries(
    Object.entries(compactDevices).map(([k, v]) => [
      k,
      { ...v, lastHeartbeatAt: force ? v.lastHeartbeatAt : Math.floor(Date.parse(v.lastHeartbeatAt || '0') / 35000) }
    ])
  );
  const nextHash = hashPayload({
    secret: mergedHubSecret ? mergedHubSecret.slice(0, 8) : '',
    devices: structuralDevices,
    commands: filteredMergedCommands.map((c) => ({ id: c.commandId, s: c.status })),
    pv: mergedPolicy?.policyVersion || 0
  });
  if (!force && nextHash === lastLabAgentsHubWriteHash) {
    return true;
  }
  if (!force && now - lastLabAgentsHubWriteAt < 6000) {
    return false;
  }

  const nextSnap: LabAgentsHubCloudSnapshot = {
    hubSigningSecret: mergedHubSecret,
    devices: compactDevices,
    commands: filteredMergedCommands,
    policy: mergedPolicy,
    updatedAt: now
  };
  let ok = false;
  if (useD1) {
    ok = await saveLabStateToD1(LAB_AGENTS_HUB_CLOUD_DOC, nextSnap).catch(() => false);
    // Write-only background mirror to Firebase Firestore so both DBs stay synced with 0 Firestore reads
    if (!isFirestoreWriteBlocked()) {
      writeDeltaDoc(LAB_AGENTS_HUB_CLOUD_DOC, nextSnap, 'devices', false).catch(() => {});
    }
  } else {
    ok = await writeDeltaDoc(LAB_AGENTS_HUB_CLOUD_DOC, nextSnap, 'devices', false);
  }
  if (ok) {
    cachedLabAgentsHubCloud = nextSnap;
    lastLabAgentsHubWriteAt = now;
    lastLabAgentsHubWriteHash = nextHash;
  }
  return ok;
}



