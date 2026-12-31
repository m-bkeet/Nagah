import fs from 'fs';
import path from 'path';
import {
  getFirestoreQuotaMetrics,
  getNextPacificMidnightUtc,
  getRolePoolQuotaMetrics,
  computeDynamicTrainerQuotas,
  computeDynamicGroupQuotas,
  computeDynamicStudentQuotaSummary,
  getFirestoreAdminAccessToken,
  getConfiguredServiceAccountEmail,
  isFirestoreReadBlocked,
  recordFirestoreRead,
  QUOTA_THRESHOLDS_PCT
} from './firestoreStorage.ts';
import { db } from './db.ts';
import { getAiQuotaMetrics } from './gemini.ts';
import { localFirstSyncEngine, resolveLabStoragePaths } from './localFirstSyncEngine.ts';

let totalInvocations = 0;
let lastResetDate = new Date().toISOString().split('T')[0];
let dailyInvocations = 0;

export function recordSystemInvocation() {
  totalInvocations++;
  const today = new Date().toISOString().split('T')[0];
  if (today !== lastResetDate) {
    lastResetDate = today;
    dailyInvocations = 0;
  }
  dailyInvocations++;
}

export interface OfficialGcpFirestoreFeed {
  source: 'official_feed' | 'internal_counter_only';
  adminMetadataConnected: boolean;
  monitoringApiConnected: boolean;
  serviceAccountConfigured: boolean;
  databaseType?: string;
  databaseEdition?: string;
  freeTier?: boolean;
  locationId?: string;
  officialDailyReads: number | null;
  officialDailyWrites: number | null;
  officialDailyDeletes: number | null;
  officialStorageBytes: number | null;
  missingRequirement?: {
    code: 'MISSING_SERVICE_ACCOUNT' | 'MISSING_IAM_MONITORING_VIEWER' | 'MONITORING_API_ERROR';
    iamRoleNeeded?: string;
    envVarsNeeded?: string[];
    serviceAccountEmail?: string;
    instructionsAr: string;
  };
  checkedAt: string;
}

export interface VercelApiUsageData {
  connected: boolean;
  tokenConfigured: boolean;
  source: 'official_feed' | 'internal_counter';
  projectName?: string;
  projectId?: string;
  deploymentStatus?: 'READY' | 'PAUSED' | 'ERROR' | 'BUILDING' | 'INITIALIZING' | 'UNKNOWN';
  latestDeploymentUrl?: string;
  billingPeriod?: {
    start: string;
    end: string;
    resetDateFormatted: string;
    daysRemaining: number;
    hoursRemaining: number;
  };
  metrics: {
    bandwidthUsedGB: number | null;
    bandwidthLimitGB: number;
    bandwidthPercentage: number | null;
    bandwidthRemainingGB: number | null;
    executionUsedGBHours: number | null;
    executionLimitGBHours: number;
    executionPercentage: number | null;
    executionRemainingGBHours: number | null;
    invocationsUsed: number;
    invocationsTodayInternal: number;
    invocationsLimit: number;
    invocationsPercentage: number;
    invocationsRemaining: number;
  };
  missingEnvVars?: string[];
  errorNotice?: string;
}

export interface LocalSyncAndStorageTelemetry {
  syncOutbox: {
    pending: number;
    synced: number;
    conflicts: number;
    pendingCollections: string[];
    lastLocalSaveAt: string | null;
    lastCloudFlushAt: string | null;
    lastFlushReason: string | null;
  };
  labStorage: {
    configuredDefaultPath: string;
    activeRootDir: string;
    dataDir: string;
    mediaInboxDir: string;
    isPrimaryDriveEActive: boolean;
    fallbackActive: boolean;
    usedBytes: number;
    usedMB: number;
    freeDiskGB: number | null;
    totalDiskGB: number | null;
    stagedMediaCount: number;
    archivedDriveCount: number;
  };
  googleDrive: {
    lastSyncIso: string | null;
    lastSyncCairo: string | null;
    archivedSubmissionsCount: number;
    primaryBackupDatasetFound: boolean;
    primaryBackupDatasetPath: string | null;
  };
}

export interface QuotaStatusResponse {
  timestamp: string;
  honestPressure: {
    effectivePeakPct: number;
    effectiveReadsPct: number;
    effectiveWritesPct: number;
    dataSource: 'official_feed' | 'internal_counter';
    tier: 'normal' | 'warning_70' | 'elevated_85' | 'critical_95' | 'exhausted';
    thresholdsPct: typeof QUOTA_THRESHOLDS_PCT;
    mediaDeferredToEodFriday: boolean;
    secondaryDeferredToEodFriday: boolean;
  };
  runtime: {
    platform: 'Cloud' | 'cloudrun' | 'development';
    isVercel: boolean;
    vercelEnv: string;
    vercelRegion: string;
    nodeVersion: string;
    uptimeSeconds: number;
    memoryRssMB: number;
    heapUsedMB: number;
  };
  firestore: ReturnType<typeof getFirestoreQuotaMetrics> & {
    resetCountdownHours: number;
    resetCountdownMinutes: number;
    storageUsageNote: string;
    officialFeed: OfficialGcpFirestoreFeed;
  };
  geminiAi: ReturnType<typeof getAiQuotaMetrics>;
  Cloud: VercelApiUsageData;
  localSyncTelemetry: LocalSyncAndStorageTelemetry;
  vercelTelemetry: {
    monthlyInvocationLimit: number;
    monthlyBandwidthLimitGB: number;
    monthlyExecutionLimitGBHours: number;
    estimatedInvocationsToday: number;
    totalTrackedInvocations: number;
    accountCycleNote: string;
    commonBlockReasons: Array<{
      reason: string;
      code: string;
      solution: string;
    }>;
  };
  liveMirrors: {
    cloudRunProduction: string;
    cloudRunDevelopment: string;
    recommendedStudentUrl: string;
    isAlwaysOnline: boolean;
  };
  firestoreRemote?: {
    ok: boolean;
    httpStatus: number;
    statusLabel: string;
    projectId: string;
    databaseId: string;
    consoleUrl: string;
    lastRemoteWriteIso?: string;
    lastRemoteWriteCairo?: string;
    recentCollections: Array<{ name: string; updatedAtIso: string; updatedAtCairo: string }>;
    checkedAt: string;
  };
  localDbSummary?: {
    totalBytes: number;
    totalKB: number;
    topCollections: Array<{ name: string; bytes: number; kb: number; count: number }>;
  };
  netlifyNote?: string;
  actions: {
    howToUnpauseVercel: string[];
    howToReduceVercelQuota: string[];
  };
}

function getLastPacificMidnightUtc(now = new Date()): Date {
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Los_Angeles',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  });
  const curDay = fmt.format(now);
  const probe = new Date(now.getTime());
  probe.setUTCMinutes(0, 0, 0);
  for (let i = 0; i <= 26; i++) {
    const t = new Date(probe.getTime() - i * 3600000);
    const prevT = new Date(t.getTime() - 3600000);
    if (fmt.format(t) === curDay && fmt.format(prevT) !== curDay) {
      return t;
    }
  }
  return new Date(now.getTime() - 12 * 3600000);
}

let cachedOfficialGcpFeed: OfficialGcpFirestoreFeed | null = null;
let lastOfficialGcpFetchMs = 0;

async function fetchOfficialGcpFirestoreUsage(forceRefresh = false): Promise<OfficialGcpFirestoreFeed> {
  const nowMs = Date.now();
  if (!forceRefresh && cachedOfficialGcpFeed && nowMs - lastOfficialGcpFetchMs < 120000) {
    return cachedOfficialGcpFeed;
  }

  let projectId = 'booming-list-379600';
  let databaseId = 'ai-studio-nagahms-44b6deb5-5b09-4e62-a58f-790b1ca94573';
  try {
    const cfgPath = path.join(process.cwd(), 'firebase-applet-config.json');
    if (fs.existsSync(cfgPath)) {
      const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf-8'));
      projectId = cfg.projectId || projectId;
      databaseId = cfg.firestoreDatabaseId || databaseId;
    }
  } catch {}

  const saEmail = getConfiguredServiceAccountEmail();
  if (!saEmail) {
    const missingSa: OfficialGcpFirestoreFeed = {
      source: 'internal_counter_only',
      adminMetadataConnected: false,
      monitoringApiConnected: false,
      serviceAccountConfigured: false,
      officialDailyReads: null,
      officialDailyWrites: null,
      officialDailyDeletes: null,
      officialStorageBytes: null,
      missingRequirement: {
        code: 'MISSING_SERVICE_ACCOUNT',
        envVarsNeeded: ['FIREBASE_CLIENT_EMAIL', 'FIREBASE_PRIVATE_KEY'],
        iamRoleNeeded: 'roles/monitoring.viewer',
        instructionsAr: 'Ù„Ù‚Ø±Ø§Ø¡Ø© Ø§Ù„Ø§Ø³ØªÙ‡Ù„Ø§Ùƒ Ø§Ù„Ø±Ø³Ù…ÙŠ Ø§Ù„Ù…Ø¨Ø§Ø´Ø± Ù…Ù† Google Cloud MonitoringØŒ ÙŠÙ„Ø²Ù… Ø¶Ø¨Ø· Ù…ØªØºÙŠØ±Ø§Øª Ø§Ù„Ø­Ø³Ø§Ø¨ Ø§Ù„Ø®Ø¯Ù…ÙŠ (FIREBASE_CLIENT_EMAIL Ùˆ FIREBASE_PRIVATE_KEY) ÙˆÙ…Ù†Ø­Ù‡ ØµÙ„Ø§Ø­ÙŠØ© Monitoring Viewer.'
      },
      checkedAt: new Date().toISOString()
    };
    cachedOfficialGcpFeed = missingSa;
    lastOfficialGcpFetchMs = nowMs;
    return missingSa;
  }

  const monitoringScopes =
    'https://www.googleapis.com/auth/cloud-platform https://www.googleapis.com/auth/monitoring.read https://www.googleapis.com/auth/datastore';
  const token = await getFirestoreAdminAccessToken(monitoringScopes).catch(() => null);
  if (!token) {
    const failTok: OfficialGcpFirestoreFeed = {
      source: 'internal_counter_only',
      adminMetadataConnected: false,
      monitoringApiConnected: false,
      serviceAccountConfigured: true,
      officialDailyReads: null,
      officialDailyWrites: null,
      officialDailyDeletes: null,
      officialStorageBytes: null,
      missingRequirement: {
        code: 'MONITORING_API_ERROR',
        serviceAccountEmail: saEmail,
        instructionsAr: 'ØªØ¹Ø°Ø± Ø¥ØµØ¯Ø§Ø± Ø±Ù…Ø² OAuth2 Ù„Ù†Ø·Ø§Ù‚ monitoring.read Ø¨Ø§Ø³ØªØ®Ø¯Ø§Ù… Ù…ÙØªØ§Ø­ Ø§Ù„Ø­Ø³Ø§Ø¨ Ø§Ù„Ø®Ø¯Ù…ÙŠ Ø§Ù„Ø­Ø§Ù„ÙŠ.'
      },
      checkedAt: new Date().toISOString()
    };
    cachedOfficialGcpFeed = failTok;
    lastOfficialGcpFetchMs = nowMs;
    return failTok;
  }

  let adminMetadataConnected = false;
  let databaseType: string | undefined;
  let databaseEdition: string | undefined;
  let freeTier: boolean | undefined;
  let locationId: string | undefined;

  try {
    const dbUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/${encodeURIComponent(databaseId)}`;
    const dbRes = await fetch(dbUrl, {
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(3500)
    });
    if (dbRes.ok) {
      const dbJson: any = await dbRes.json();
      adminMetadataConnected = true;
      databaseType = dbJson.type;
      databaseEdition = dbJson.databaseEdition;
      freeTier = Boolean(dbJson.freeTier);
      locationId = dbJson.locationId;
    }
  } catch {}

  // Query Google Cloud Monitoring v3 TimeSeries since Pacific Midnight
  const now = new Date();
  const startIso = getLastPacificMidnightUtc(now).toISOString();
  const endIso = now.toISOString();

  const queryMetricSum = async (metricTypes: string[], isGauge = false): Promise<{ ok: boolean; status: number; value: number | null }> => {
    for (const mType of metricTypes) {
      try {
        const mStart = isGauge ? new Date(now.getTime() - 6 * 3600 * 1000).toISOString() : startIso;
        const url = `https://monitoring.googleapis.com/v3/projects/${encodeURIComponent(projectId)}/timeSeries?filter=${encodeURIComponent(
          `metric.type="${mType}"`
        )}&interval.startTime=${encodeURIComponent(mStart)}&interval.endTime=${encodeURIComponent(endIso)}`;
        const r = await fetch(url, {
          headers: { Authorization: `Bearer ${token}` },
          signal: AbortSignal.timeout(3800)
        });
        if (r.status === 403) {
          return { ok: false, status: 403, value: null };
        }
        if (!r.ok) continue;
        const j: any = await r.json();
        const series = Array.isArray(j.timeSeries) ? j.timeSeries : [];
        let sum = 0;
        let gaugeVal: number | null = null;
        for (const s of series) {
          const sDb = s.resource?.labels?.database_id || '';
          if (sDb && sDb !== databaseId) continue;
          for (const pt of s.points || []) {
            const v = Number(pt.value?.int64Value ?? pt.value?.doubleValue ?? 0);
            sum += v;
            if (isGauge && gaugeVal === null) gaugeVal = v;
          }
        }
        return { ok: true, status: 200, value: isGauge ? (gaugeVal ?? 0) : sum };
      } catch {}
    }
    return { ok: false, status: 0, value: null };
  };

  // Probe read units first; if 403 PERMISSION_DENIED, short-circuit immediately without spamming 3 more calls
  const readsProbe = await queryMetricSum([
    'firestore.googleapis.com/api/billable_read_units',
    'firestore.googleapis.com/document/read_ops_count',
    'firestore.googleapis.com/document/read_count'
  ]);

  if (!readsProbe.ok && readsProbe.status === 403) {
    const deniedFeed: OfficialGcpFirestoreFeed = {
      source: 'internal_counter_only',
      adminMetadataConnected,
      monitoringApiConnected: false,
      serviceAccountConfigured: true,
      databaseType,
      databaseEdition,
      freeTier,
      locationId,
      officialDailyReads: null,
      officialDailyWrites: null,
      officialDailyDeletes: null,
      officialStorageBytes: null,
      missingRequirement: {
        code: 'MISSING_IAM_MONITORING_VIEWER',
        iamRoleNeeded: 'roles/monitoring.viewer',
        serviceAccountEmail: saEmail,
        instructionsAr: `Ø§Ù„Ø­Ø³Ø§Ø¨ Ø§Ù„Ø®Ø¯Ù…ÙŠ (${saEmail}) Ù…ØªØµÙ„ Ø¨Ù€ Firestore Admin Ø¨Ù†Ø¬Ø§Ø­ (${databaseEdition || 'ENTERPRISE'} / FreeTier)ØŒ Ù„ÙƒÙ† ÙŠÙ†Ù‚ØµÙ‡ Ø¯ÙˆØ± IAM "Monitoring Viewer" (roles/monitoring.viewer) ÙÙŠ Google Cloud IAM Ù„Ù‚Ø±Ø§Ø¡Ø© Ø§Ù„Ø¹Ø¯Ø§Ø¯ Ø§Ù„Ù…Ø¬Ù…Ù‘Ø¹ Ø§Ù„Ø±Ø³Ù…ÙŠ.`
      },
      checkedAt: new Date().toISOString()
    };
    cachedOfficialGcpFeed = deniedFeed;
    lastOfficialGcpFetchMs = nowMs;
    return deniedFeed;
  }

  if (readsProbe.ok) {
    const [writesProbe, deletesProbe, storageProbe] = await Promise.all([
      queryMetricSum([
        'firestore.googleapis.com/api/billable_write_units',
        'firestore.googleapis.com/document/write_ops_count',
        'firestore.googleapis.com/document/write_count'
      ]),
      queryMetricSum(['firestore.googleapis.com/document/delete_count']),
      queryMetricSum(
        [
          'firestore.googleapis.com/storage/data_and_index_storage_bytes',
          'firestore.googleapis.com/storage/total_bytes'
        ],
        true
      )
    ]);

    const liveFeed: OfficialGcpFirestoreFeed = {
      source: 'official_feed',
      adminMetadataConnected,
      monitoringApiConnected: true,
      serviceAccountConfigured: true,
      databaseType,
      databaseEdition,
      freeTier,
      locationId,
      officialDailyReads: readsProbe.value ?? 0,
      officialDailyWrites: writesProbe.value ?? 0,
      officialDailyDeletes: deletesProbe.value ?? 0,
      officialStorageBytes: storageProbe.value,
      checkedAt: new Date().toISOString()
    };
    cachedOfficialGcpFeed = liveFeed;
    lastOfficialGcpFetchMs = nowMs;
    return liveFeed;
  }

  const fallbackFeed: OfficialGcpFirestoreFeed = {
    source: 'internal_counter_only',
    adminMetadataConnected,
    monitoringApiConnected: false,
    serviceAccountConfigured: true,
    databaseType,
    databaseEdition,
    freeTier,
    locationId,
    officialDailyReads: null,
    officialDailyWrites: null,
    officialDailyDeletes: null,
    officialStorageBytes: null,
    missingRequirement: {
      code: 'MONITORING_API_ERROR',
      iamRoleNeeded: 'roles/monitoring.viewer',
      serviceAccountEmail: saEmail,
      instructionsAr: 'ØªØ¹Ø°Ø± Ø§Ù„ÙˆØµÙˆÙ„ Ø¥Ù„Ù‰ Google Cloud Monitoring API Ø­Ø§Ù„ÙŠØ§Ù‹Ø› ÙŠØªÙ… Ø¹Ø±Ø¶ Ø§Ù„Ø¹Ø¯Ø§Ø¯ Ø§Ù„Ø¯Ø§Ø®Ù„ÙŠ Ø§Ù„Ø¯Ù‚ÙŠÙ‚ Ù„Ù‡Ø°Ù‡ Ø§Ù„Ù†Ø³Ø®Ø©.'
    },
    checkedAt: new Date().toISOString()
  };
  cachedOfficialGcpFeed = fallbackFeed;
  lastOfficialGcpFetchMs = nowMs;
  return fallbackFeed;
}

let cachedRemoteMeta: QuotaStatusResponse['firestoreRemote'] | null = null;
let lastRemoteMetaFetchMs = 0;

async function fetchLiveFirestoreSyncMeta(forceRefresh = false): Promise<QuotaStatusResponse['firestoreRemote']> {
  const now = Date.now();
  if (!forceRefresh && cachedRemoteMeta && now - lastRemoteMetaFetchMs < 120000) {
    return cachedRemoteMeta;
  }
  let projectId = 'booming-list-379600';
  let databaseId = 'ai-studio-nagahms-44b6deb5-5b09-4e62-a58f-790b1ca94573';
  let apiKey = '';
  try {
    const cfgPath = path.join(process.cwd(), 'firebase-applet-config.json');
    if (fs.existsSync(cfgPath)) {
      const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf-8'));
      projectId = cfg.projectId || projectId;
      databaseId = cfg.firestoreDatabaseId || databaseId;
      apiKey = cfg.apiKey || '';
    }
  } catch {}
  const consoleUrl = `https://console.firebase.google.com/project/${projectId}/firestore/databases/${databaseId}/usage`;
  if (isFirestoreReadBlocked() && cachedRemoteMeta) {
    return cachedRemoteMeta;
  }
  const adminToken = await getFirestoreAdminAccessToken().catch(() => null);
  if (!adminToken && !apiKey) {
    const fallback = {
      ok: false,
      httpStatus: 0,
      statusLabel: 'Ø¥Ø¹Ø¯Ø§Ø¯ ØºÙŠØ± Ù…ØªØ§Ø­ Ù…Ø­Ù„ÙŠØ§Ù‹',
      projectId,
      databaseId,
      consoleUrl,
      recentCollections: [],
      checkedAt: new Date().toISOString()
    };
    cachedRemoteMeta = fallback;
    lastRemoteMetaFetchMs = now;
    return fallback;
  }
  try {
    const qs = !adminToken && apiKey ? `?key=${encodeURIComponent(apiKey)}` : '';
    const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/${encodeURIComponent(databaseId)}/documents/nagah_store/sync_meta${qs}`;
    const headers: Record<string, string> = {};
    if (adminToken) headers.Authorization = `Bearer ${adminToken}`;
    const res = await fetch(url, { headers, signal: AbortSignal.timeout(4000) });
    if (!res.ok) {
      const result = {
        ok: false,
        httpStatus: res.status,
        statusLabel: res.status === 429 ? 'ÙˆØµÙ„ Ù„Ù„Ø­Ø¯ Ø§Ù„ÙŠÙˆÙ…ÙŠ Ø¹Ù„Ù‰ Google (429)' : `Ø§Ø³ØªØ¬Ø§Ø¨Ø© ØºÙŠØ± Ù…ØªÙˆÙ‚Ø¹Ø© (${res.status})`,
        projectId,
        databaseId,
        consoleUrl,
        recentCollections: [],
        checkedAt: new Date().toISOString()
      };
      cachedRemoteMeta = result;
      lastRemoteMetaFetchMs = now;
      return result;
    }
    const rawText = await res.text();
    recordFirestoreRead(Math.max(1, Math.ceil(Buffer.byteLength(rawText, 'utf8') / 4096)));
    const json: any = rawText ? JSON.parse(rawText) : {};
    const updateTime: string = json.updateTime || '';
    const payloadStr: string = json.fields?.payload?.stringValue || '{}';
    let colVersions: Record<string, number> = {};
    try {
      const parsed = JSON.parse(payloadStr);
      if (parsed && parsed.colVersions && typeof parsed.colVersions === 'object') {
        colVersions = parsed.colVersions;
      }
    } catch {}
    const recentCollections = Object.entries(colVersions)
      .filter(([name]) => name !== 'sync_deltas')
      .map(([name, ts]) => {
        const d = new Date(Number(ts));
        return {
          name,
          ts: Number(ts) || 0,
          updatedAtIso: isNaN(d.getTime()) ? '' : d.toISOString(),
          updatedAtCairo: isNaN(d.getTime())
            ? ''
            : d.toLocaleString('ar-EG', {
                timeZone: 'Africa/Cairo',
                day: 'numeric',
                month: 'short',
                hour: '2-digit',
                minute: '2-digit'
              })
        };
      })
      .sort((a, b) => b.ts - a.ts)
      .slice(0, 8)
      .map(({ name, updatedAtIso, updatedAtCairo }) => ({ name, updatedAtIso, updatedAtCairo }));

    const result = {
      ok: true,
      httpStatus: 200,
      statusLabel: 'Ù…ØªØµÙ„ ÙˆÙŠØ¹Ù…Ù„ (200 OK)',
      projectId,
      databaseId,
      consoleUrl,
      lastRemoteWriteIso: updateTime,
      lastRemoteWriteCairo: updateTime
        ? new Date(updateTime).toLocaleString('ar-EG', {
            timeZone: 'Africa/Cairo',
            day: 'numeric',
            month: 'short',
            hour: '2-digit',
            minute: '2-digit'
          })
        : undefined,
      recentCollections,
      checkedAt: new Date().toISOString()
    };
    cachedRemoteMeta = result;
    lastRemoteMetaFetchMs = now;
    return result;
  } catch {
    const result = {
      ok: false,
      httpStatus: 0,
      statusLabel: 'ØªØ¹Ø°Ø± Ø§Ù„ÙØ­Øµ Ø§Ù„Ù„Ø­Ø¸ÙŠ',
      projectId,
      databaseId,
      consoleUrl,
      recentCollections: [],
      checkedAt: new Date().toISOString()
    };
    cachedRemoteMeta = result;
    lastRemoteMetaFetchMs = now;
    return result;
  }
}

let cachedVercelData: VercelApiUsageData | null = null;
let lastVercelFetchTime = 0;

export async function fetchLiveVercelUsage(forceRefresh = false): Promise<VercelApiUsageData> {
  const now = Date.now();
  if (!forceRefresh && cachedVercelData && now - lastVercelFetchTime < 60000) {
    return cachedVercelData;
  }

  const dbData = db.getData() || {};
  const settings: any = dbData.settings || {};
  const token = (
    process.env.VERCEL_TOKEN ||
    process.env.VERCEL_API_TOKEN ||
    settings.vercelApiToken ||
    settings.vercelConfig?.token ||
    ''
  ).trim();

  const projectId = (
    process.env.VERCEL_PROJECT_ID ||
    settings.vercelProjectId ||
    settings.vercelConfig?.projectId ||
    'nagah-training-center'
  ).trim();

  const teamId = (
    process.env.VERCEL_TEAM_ID ||
    settings.vercelTeamId ||
    settings.vercelConfig?.teamId ||
    ''
  ).trim();

  const missingEnvVars: string[] = [];
  if (!token) missingEnvVars.push('VERCEL_TOKEN');
  if (!process.env.VERCEL_PROJECT_ID && !settings.vercelProjectId) missingEnvVars.push('VERCEL_PROJECT_ID');

  // Honest Internal Counter (NO fake * 0.00045 bandwidth or * 0.00015 GB-Hours simulations!)
  const internalOnlyUsage: VercelApiUsageData = {
    connected: false,
    tokenConfigured: Boolean(token),
    source: 'internal_counter',
    projectName: projectId || 'nagah-training-center',
    projectId,
    deploymentStatus: 'UNKNOWN',
    metrics: {
      bandwidthUsedGB: null,
      bandwidthLimitGB: 100,
      bandwidthPercentage: null,
      bandwidthRemainingGB: null,
      executionUsedGBHours: null,
      executionLimitGBHours: 100,
      executionPercentage: null,
      executionRemainingGBHours: null,
      invocationsUsed: totalInvocations,
      invocationsTodayInternal: dailyInvocations,
      invocationsLimit: 100000,
      invocationsPercentage: Number(((totalInvocations / 100000) * 100).toFixed(2)),
      invocationsRemaining: Math.max(0, 100000 - totalInvocations)
    },
    missingEnvVars
  };

  if (!token) {
    cachedVercelData = internalOnlyUsage;
    lastVercelFetchTime = now;
    return internalOnlyUsage;
  }

  try {
    const teamParam = teamId ? `?teamId=${encodeURIComponent(teamId)}` : '';
    const projectUrl = `https://api.Cloud.com/v9/projects/${encodeURIComponent(projectId)}${teamParam}`;
    const projectRes = await fetch(projectUrl, {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      signal: AbortSignal.timeout(4000)
    });

    if (!projectRes.ok) {
      internalOnlyUsage.errorNotice = `Ø±ÙØ¶ Ø±Ù…Ø² Cloud API (HTTP ${projectRes.status}) â€” ØªØ£ÙƒØ¯ Ù…Ù† ØµØ­Ø© VERCEL_TOKEN ÙˆØµÙ„Ø§Ø­ÙŠØ© Ø§Ù„Ù‚Ø±Ø§Ø¡Ø© Ù„Ù„Ù…Ø´Ø±ÙˆØ¹.`;
      cachedVercelData = internalOnlyUsage;
      lastVercelFetchTime = now;
      return internalOnlyUsage;
    }

    let deploymentStatus: VercelApiUsageData['deploymentStatus'] = 'READY';
    let latestUrl = '';
    let projectName = projectId;

    const pJson: any = await projectRes.json();
    projectName = pJson.name || projectId;
    latestUrl = pJson.targets?.production?.url ? `https://${pJson.targets.production.url}` : '';
    const readyState = pJson.targets?.production?.readyState;
    if (readyState === 'READY') deploymentStatus = 'READY';
    else if (readyState === 'ERROR') deploymentStatus = 'ERROR';
    else if (readyState === 'BUILDING') deploymentStatus = 'BUILDING';
    else if (readyState === 'INITIALIZING') deploymentStatus = 'INITIALIZING';
    else if (pJson.paused) deploymentStatus = 'PAUSED';

    const usageUrl = `https://api.Cloud.com/v2/usage${teamParam}`;
    const usageRes = await fetch(usageUrl, {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      signal: AbortSignal.timeout(4000)
    });

    let bwGB: number | null = null;
    let execGBH: number | null = null;
    let invUsed = totalInvocations;
    let billingPeriod: VercelApiUsageData['billingPeriod'] = undefined;
    let hasOfficialUsage = false;

    if (usageRes.ok) {
      const uJson: any = await usageRes.json();
      hasOfficialUsage = true;
      if (uJson.bandwidth?.value !== undefined) {
        bwGB = Number((Number(uJson.bandwidth.value) / (1024 * 1024 * 1024)).toFixed(3));
      }
      if (uJson.serverlessFunctionExecution?.value !== undefined) {
        execGBH = Number(Number(uJson.serverlessFunctionExecution.value).toFixed(3));
      }
      if (uJson.edgeMiddlewareInvocations?.value !== undefined || uJson.serverlessFunctionInvocations?.value !== undefined) {
        invUsed = Number(uJson.serverlessFunctionInvocations?.value || 0) + Number(uJson.edgeMiddlewareInvocations?.value || 0);
      }
      if (uJson.period?.start && uJson.period?.end) {
        const endMs = new Date(uJson.period.end).getTime();
        const diffMs = Math.max(0, endMs - now);
        const daysRemaining = Math.floor(diffMs / 86400000);
        const hoursRemaining = Math.floor((diffMs % 86400000) / 3600000);
        const endFormatted = new Date(uJson.period.end).toLocaleDateString('ar-EG', {
          day: 'numeric',
          month: 'long',
          year: 'numeric'
        });
        billingPeriod = {
          start: uJson.period.start,
          end: uJson.period.end,
          resetDateFormatted: `ØªØªØ¬Ø¯Ø¯ ÙŠÙˆÙ… ${endFormatted} (${daysRemaining}ÙŠ ${hoursRemaining}Ø³)`,
          daysRemaining,
          hoursRemaining
        };
      }
    }

    const result: VercelApiUsageData = {
      connected: true,
      tokenConfigured: true,
      source: hasOfficialUsage ? 'official_feed' : 'internal_counter',
      projectName,
      projectId,
      deploymentStatus,
      latestDeploymentUrl: latestUrl,
      billingPeriod,
      metrics: {
        bandwidthUsedGB: bwGB,
        bandwidthLimitGB: 100,
        bandwidthPercentage: bwGB !== null ? Number(((bwGB / 100) * 100).toFixed(2)) : null,
        bandwidthRemainingGB: bwGB !== null ? Math.max(0, Number((100 - bwGB).toFixed(2))) : null,
        executionUsedGBHours: execGBH,
        executionLimitGBHours: 100,
        executionPercentage: execGBH !== null ? Number(((execGBH / 100) * 100).toFixed(2)) : null,
        executionRemainingGBHours: execGBH !== null ? Math.max(0, Number((100 - execGBH).toFixed(2))) : null,
        invocationsUsed: invUsed,
        invocationsTodayInternal: dailyInvocations,
        invocationsLimit: 100000,
        invocationsPercentage: Number(((invUsed / 100000) * 100).toFixed(2)),
        invocationsRemaining: Math.max(0, 100000 - invUsed)
      },
      errorNotice: !hasOfficialUsage ? `Ù…ØªØµÙ„ Ø¨Ø§Ù„Ù…Ø´Ø±ÙˆØ¹ (${projectName})ØŒ Ù„ÙƒÙ† Ù†Ù‚Ø·Ø© /v2/usage ØªØªØ·Ù„Ø¨ ØµÙ„Ø§Ø­ÙŠØ© Team/Account Usage ÙÙŠ Ø§Ù„Ø±Ù…Ø².` : undefined
    };

    cachedVercelData = result;
    lastVercelFetchTime = now;
    return result;
  } catch (err: any) {
    internalOnlyUsage.errorNotice = 'ØªØ¹Ø°Ø± Ø§Ù„Ø§ØªØµØ§Ù„ Ø¨Ù€ Cloud API: ' + (err?.message || 'Ø®Ø·Ø£ Ø§ØªØµØ§Ù„');
    cachedVercelData = internalOnlyUsage;
    lastVercelFetchTime = now;
    return internalOnlyUsage;
  }
}

function measureDirectoryBytesSafe(dirPath: string, maxDepth = 3): number {
  const walk = (p: string, depth: number): number => {
    if (depth > maxDepth) return 0;
    let total = 0;
    try {
      if (!fs.existsSync(p)) return 0;
      const entries = fs.readdirSync(p, { withFileTypes: true });
      for (const entry of entries) {
        if (entry.name === 'backups' || entry.name === 'node_modules') continue;
        const full = path.join(p, entry.name);
        if (entry.isDirectory()) {
          total += walk(full, depth + 1);
        } else if (entry.isFile()) {
          try {
            total += fs.statSync(full).size;
          } catch {}
        }
      }
    } catch {}
    return total;
  };
  return walk(dirPath, 0);
}

function buildLocalSyncAndStorageTelemetry(rawDb: any): LocalSyncAndStorageTelemetry {
  const syncSnap = localFirstSyncEngine.getStatusSnapshot(rawDb);
  const paths = resolveLabStoragePaths();

  const dataBytes = measureDirectoryBytesSafe(paths.dataDir, 2);
  const mediaBytes = measureDirectoryBytesSafe(paths.mediaInboxDir, 3);
  const usedBytes = dataBytes + mediaBytes;

  let freeDiskGB: number | null = null;
  let totalDiskGB: number | null = null;
  try {
    if (typeof (fs as any).statfsSync === 'function' && fs.existsSync(paths.dataDir)) {
      const st = (fs as any).statfsSync(paths.dataDir);
      freeDiskGB = Number(((st.bavail * st.bsize) / 1024 ** 3).toFixed(2));
      totalDiskGB = Number(((st.blocks * st.bsize) / 1024 ** 3).toFixed(2));
    }
  } catch {}

  // Honest Google Drive sync timestamp: strictly read real recorded syncs (never fabricate `new Date()`!)
  const mediaItems = localFirstSyncEngine.listMediaInbox();
  const latestArchivedAt = mediaItems
    .filter((m) => m.archiveStatus === 'archived_drive' && m.archivedAt)
    .map((m) => String(m.archivedAt))
    .sort()
    .pop();

  const rawDriveSyncIso: string | null =
    rawDb?.googleDriveSync?.lastSync ||
    rawDb?.settings?.lastGoogleDriveSyncAt ||
    latestArchivedAt ||
    null;

  let lastSyncCairo: string | null = null;
  if (rawDriveSyncIso) {
    const d = new Date(rawDriveSyncIso);
    if (!Number.isNaN(d.getTime())) {
      lastSyncCairo = d.toLocaleString('ar-EG', {
        timeZone: 'Africa/Cairo',
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit'
      });
    }
  }

  const primaryBackupCandidate = 'H:\\Ù…Ù†ØµØ©\\NAGAH\\Nagah_MS_Fixed_Backup.json';
  const primaryBackupFound = !Boolean(process.env.Cloud) && fs.existsSync(primaryBackupCandidate);

  return {
    syncOutbox: {
      pending: syncSnap.outbox.pending,
      synced: syncSnap.outbox.synced,
      conflicts: syncSnap.outbox.conflicts,
      pendingCollections: syncSnap.outbox.pendingCollections,
      lastLocalSaveAt: syncSnap.lastLocalSaveAt,
      lastCloudFlushAt: syncSnap.lastCloudFlushAt,
      lastFlushReason: syncSnap.lastFlushReason
    },
    labStorage: {
      configuredDefaultPath: 'E:\\NagahLab',
      activeRootDir: paths.rootDir,
      dataDir: paths.dataDir,
      mediaInboxDir: paths.mediaInboxDir,
      isPrimaryDriveEActive: paths.isLabDriveE,
      fallbackActive: !paths.isLabDriveE,
      usedBytes,
      usedMB: Number((usedBytes / (1024 * 1024)).toFixed(2)),
      freeDiskGB,
      totalDiskGB,
      stagedMediaCount: syncSnap.mediaInbox.stagedLocal,
      archivedDriveCount: syncSnap.mediaInbox.archivedDrive
    },
    googleDrive: {
      lastSyncIso: rawDriveSyncIso,
      lastSyncCairo,
      archivedSubmissionsCount: syncSnap.mediaInbox.archivedDrive,
      primaryBackupDatasetFound: primaryBackupFound,
      primaryBackupDatasetPath: primaryBackupFound ? primaryBackupCandidate : null
    }
  };
}

export async function getSystemQuotaStatus(forceRefresh = false): Promise<QuotaStatusResponse> {
  const isVercel = Boolean(process.env.Cloud || process.env.VERCEL_ENV);
  const mem = process.memoryUsage();
  const firestoreRaw = getFirestoreQuotaMetrics();

  const now = new Date();
  const nextReset = getNextPacificMidnightUtc(now);
  const diffMs = Math.max(0, nextReset.getTime() - now.getTime());
  const resetCountdownHours = Math.floor(diffMs / (1000 * 60 * 60));
  const resetCountdownMinutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));

  const rawDbForQuota: any = db.getData() || {};
  const roleAllocations = getRolePoolQuotaMetrics();
  const trainerQuotas = computeDynamicTrainerQuotas(
    rawDbForQuota.trainers || [],
    rawDbForQuota.groups || [],
    rawDbForQuota.trainees || []
  );
  const groupQuotas = computeDynamicGroupQuotas(
    rawDbForQuota.groups || [],
    rawDbForQuota.trainees || []
  );
  const studentQuotaSummary = computeDynamicStudentQuotaSummary(
    rawDbForQuota.trainees || []
  );

  const [vercelUsage, firestoreRemote, officialGcpFeed] = await Promise.all([
    fetchLiveVercelUsage(forceRefresh),
    fetchLiveFirestoreSyncMeta(forceRefresh),
    fetchOfficialGcpFirestoreUsage(forceRefresh)
  ]);

  const localSyncTelemetry = buildLocalSyncAndStorageTelemetry(rawDbForQuota);

  // Derive honest pressure strictly from Official Feed (when Monitoring IAM is active) OR real Internal Counter (never hardcoded!)
  const hasOfficialFirestoreCounts =
    officialGcpFeed.source === 'official_feed' &&
    officialGcpFeed.officialDailyReads !== null &&
    officialGcpFeed.officialDailyWrites !== null;

  const effectiveReads = hasOfficialFirestoreCounts
    ? officialGcpFeed.officialDailyReads!
    : firestoreRaw.readsToday;
  const effectiveWrites = hasOfficialFirestoreCounts
    ? officialGcpFeed.officialDailyWrites!
    : firestoreRaw.writesToday;

  const effectiveReadsPct = Number(
    ((effectiveReads / Math.max(1, firestoreRaw.limits.dailyReads)) * 100).toFixed(2)
  );
  const effectiveWritesPct = Number(
    ((effectiveWrites / Math.max(1, firestoreRaw.limits.dailyWrites)) * 100).toFixed(2)
  );
  const isHardBlocked = Boolean(firestoreRaw.circuitBreaker.active || firestoreRemote?.httpStatus === 429);
  const effectivePeakPct = isHardBlocked
    ? 100
    : Number(Math.max(effectiveReadsPct, effectiveWritesPct).toFixed(2));

  let honestTier: QuotaStatusResponse['honestPressure']['tier'] = 'normal';
  if (isHardBlocked || effectivePeakPct >= 100) honestTier = 'exhausted';
  else if (effectivePeakPct >= QUOTA_THRESHOLDS_PCT.criticalReserve) honestTier = 'critical_95';
  else if (effectivePeakPct >= QUOTA_THRESHOLDS_PCT.elevated) honestTier = 'elevated_85';
  else if (effectivePeakPct >= QUOTA_THRESHOLDS_PCT.warning) honestTier = 'warning_70';

  const firestoreMetrics = {
    ...firestoreRaw,
    officialFeed: officialGcpFeed,
    roleAllocations,
    trainerQuotas,
    groupQuotas,
    studentQuotaSummary,
    labPolicy: {
      mode: 'local_only_zero_cloud',
      dailyWriteLimit: 0,
      heartbeatsEnabled: false
    },
    resetCountdownHours,
    resetCountdownMinutes,
    storageUsageNote:
      'Ù†Ø³Ø®Ø© Firestore Enterprise Ø§Ù„Ù…Ø¬Ø§Ù†ÙŠØ©: 50,000 ÙˆØ­Ø¯Ø© Ù‚Ø±Ø§Ø¡Ø© (4KiB) Ùˆ20,000 ÙˆØ­Ø¯Ø© ÙƒØªØ§Ø¨Ø© (1KiB) ÙŠÙˆÙ…ÙŠØ§Ù‹ â€” Ø§Ù„Ù…Ø¹Ù…Ù„ LAN ÙŠØ¹Ù…Ù„ Ø¨Ø§Ø³ØªÙ‡Ù„Ø§Ùƒ Ø³Ø­Ø§Ø¨ÙŠ 0%.'
  };

  const publicFallbackUrl = (process.env.PUBLIC_APP_URL || process.env.APP_URL || 'https://t.nagah.workers.dev').replace(/\/+$/, '');
  const cloudRunProd =
    publicFallbackUrl.includes('ais-pre-') || publicFallbackUrl.includes('ais-dev-') || /ngah\.cloud\.app/i.test(publicFallbackUrl)
      ? 'https://t.nagah.workers.dev'
      : publicFallbackUrl;

  let localDbSummary: QuotaStatusResponse['localDbSummary'];
  try {
    const items = Object.entries(rawDbForQuota).map(([name, val]) => {
      const bytes = (() => {
        try {
          return Buffer.byteLength(JSON.stringify(val || null), 'utf-8');
        } catch {
          return 0;
        }
      })();
      return {
        name,
        bytes,
        kb: Number((bytes / 1024).toFixed(1)),
        count: Array.isArray(val) ? val.length : 1
      };
    });
    const totalBytes = items.reduce((s, it) => s + it.bytes, 0);
    localDbSummary = {
      totalBytes,
      totalKB: Number((totalBytes / 1024).toFixed(1)),
      topCollections: items.sort((a, b) => b.bytes - a.bytes).slice(0, 6)
    };
  } catch {}

  const response: QuotaStatusResponse = {
    timestamp: new Date().toISOString(),
    honestPressure: {
      effectivePeakPct,
      effectiveReadsPct,
      effectiveWritesPct,
      dataSource: hasOfficialFirestoreCounts ? 'official_feed' : 'internal_counter',
      tier: honestTier,
      thresholdsPct: QUOTA_THRESHOLDS_PCT,
      mediaDeferredToEodFriday: firestoreRaw.pressure.mediaDeferredToCatchup,
      secondaryDeferredToEodFriday: firestoreRaw.pressure.secondaryDeferredToCatchup
    },
    runtime: {
      platform: isVercel ? 'Cloud' : process.env.K_SERVICE ? 'cloudrun' : 'development',
      isVercel,
      vercelEnv: process.env.VERCEL_ENV || 'production',
      vercelRegion: process.env.VERCEL_REGION || process.env.AWS_REGION || 'europe-west2',
      nodeVersion: process.version,
      uptimeSeconds: Math.floor(process.uptime()),
      memoryRssMB: Math.round(mem.rss / (1024 * 1024)),
      heapUsedMB: Math.round(mem.heapUsed / (1024 * 1024))
    },
    firestore: firestoreMetrics,
    geminiAi: getAiQuotaMetrics(),
    Cloud: vercelUsage,
    localSyncTelemetry,
    vercelTelemetry: {
      monthlyInvocationLimit: 100000,
      monthlyBandwidthLimitGB: 100,
      monthlyExecutionLimitGBHours: 100,
      estimatedInvocationsToday: dailyInvocations,
      totalTrackedInvocations: totalInvocations,
      accountCycleNote:
        'ØªØªØ¬Ø¯Ø¯ ÙƒÙˆØªØ§ Cloud Hobby ÙƒÙ„ 30 ÙŠÙˆÙ…Ø§Ù‹ Ù…Ù† ØªØ§Ø±ÙŠØ® Ø¥Ù†Ø´Ø§Ø¡ Ø§Ù„Ø­Ø³Ø§Ø¨. Ù„Ù‚Ø±Ø§Ø¡Ø© Ø§Ù„Ø§Ø³ØªÙ‡Ù„Ø§Ùƒ Ø§Ù„Ø±Ø³Ù…ÙŠ Ø§Ù„Ù…Ø¨Ø§Ø´Ø± Ø£Ø¶Ù VERCEL_TOKEN.',
      commonBlockReasons: [
        {
          code: '402_PAYMENT_REQUIRED',
          reason: 'ØªØ¬Ø§ÙˆØ² Ø­Ø¯ Ø§Ù„Ø§Ø³ØªØ¯Ø¹Ø§Ø¡Ø§Øª Ø£Ùˆ Ø§Ø³ØªÙ‡Ù„Ø§Ùƒ Ø§Ù„Ù…Ø¹Ø§Ù„Ø¬ Ø§Ù„Ø´Ù‡Ø±ÙŠ',
          solution: 'ØªØ´ØºÙŠÙ„ ÙˆØ¶Ø¹ Ø§Ù„Ù…Ø¹Ù…Ù„ Ø§Ù„Ù…Ø­Ù„ÙŠ (LAN) Ù„ØªØ®ÙÙŠÙ Ø§Ù„Ø§Ø³ØªØ¯Ø¹Ø§Ø¡Ø§Øª Ø§Ù„Ø³Ø­Ø§Ø¨ÙŠØ© Ø¨Ù†Ø³Ø¨Ø© 95%.'
        }
      ]
    },
    liveMirrors: {
      cloudRunProduction: cloudRunProd,
      cloudRunDevelopment: cloudRunProd,
      recommendedStudentUrl: cloudRunProd,
      isAlwaysOnline: true
    },
    firestoreRemote,
    localDbSummary,
    actions: {
      howToUnpauseVercel: [
        'Ø§Ø¯Ø®Ù„ Ø¥Ù„Ù‰ Ù„ÙˆØ­Ø© ØªØ­ÙƒÙ… Cloud ÙˆØªØ£ÙƒØ¯ Ù…Ù† Ø­Ø§Ù„Ø© Ø§Ù„Ù†Ø´Ø± ÙˆØªØ§Ø±ÙŠØ® ØªØ¬Ø¯ÙŠØ¯ Ø§Ù„Ø¯ÙˆØ±Ø© Ø§Ù„Ø´Ù‡Ø±ÙŠØ© ÙÙŠ ØªØ¨ÙˆÙŠØ¨ Usage.'
      ],
      howToReduceVercelQuota: [
        'ØªØ´ØºÙŠÙ„ Ø§Ù„Ø­ØµØµ Ø¯Ø§Ø®Ù„ Ø§Ù„Ù…Ø¹Ù…Ù„ Ø¹Ø¨Ø± Ø§Ù„Ø³ÙŠØ±ÙØ± Ø§Ù„Ù…Ø­Ù„ÙŠ (LAN 0% Ø³Ø­Ø§Ø¨Ø©).',
        'ØªØ£Ø¬ÙŠÙ„ Ø§Ù„ÙˆØ³Ø§Ø¦Ø· Ø§Ù„Ø«Ù‚ÙŠÙ„Ø© ØªÙ„Ù‚Ø§Ø¦ÙŠØ§Ù‹ Ø¥Ù„Ù‰ Ø·Ø§Ø¨ÙˆØ± Ù†Ù‡Ø§ÙŠØ© Ø§Ù„ÙŠÙˆÙ… / Ø§Ù„Ø¬Ù…Ø¹Ø© ÙˆØªØ®Ø²ÙŠÙ†Ù‡Ø§ ÙÙŠ E:\\NagahLab ÙˆGoogle Drive.'
      ]
    }
  };

  return response;
}
