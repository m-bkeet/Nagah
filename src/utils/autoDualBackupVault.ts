/**
 * Automatic Dual Backup Vault (Local-First + Cloud Mirror Ready)
 *
 * Automatically captures compact timestamped snapshots of:
 *   - finance (payments, expenses, settlements, withdrawals, summary)
 *   - exams (exam list metadata & counts)
 *   - results (exam results & full answerReview per exam)
 *
 * Saves silently in localStorage AND mirrors to the configured desktop
 * Nagah workspace folder (نجاح/الإدارة/النسخ_الاحتياطية/) when running inside
 * the desktop Electron wrapper (window.nagahLabAgent). Zero popups or manual clicks.
 */

import { getConfiguredWorkspaceRoot, sanitizeFolderSegment } from '../services/nagahLocalWorkspace';

export type BackupDomain = 'finance' | 'exams' | 'results';

export interface DualBackupDomainRecord {
  updatedAt: string;
  dayKey: string;
  itemCount: number;
  checksum: string;
  mirroredToDesktopFs: boolean;
  payload: unknown;
}

export interface DualBackupVaultStore {
  version: number;
  domains: Partial<Record<BackupDomain, DualBackupDomainRecord>>;
  resultsByExam: Record<string, { updatedAt: string; count: number; items: unknown[] }>;
  dailyHistory: Array<{ dayKey: string; domain: BackupDomain; updatedAt: string; itemCount: number }>;
}

const DUAL_BACKUP_STORAGE_KEY = 'nagah_auto_dual_backup_v1';
const MAX_DAILY_HISTORY = 30;
const MAX_CACHED_RESULT_EXAMS = 25;

function getTodayKey(): string {
  try {
    return new Date().toISOString().slice(0, 10);
  } catch {
    return 'unknown-day';
  }
}

function quickChecksum(input: string): string {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

function readStore(): DualBackupVaultStore {
  const empty: DualBackupVaultStore = {
    version: 1,
    domains: {},
    resultsByExam: {},
    dailyHistory: []
  };
  if (typeof window === 'undefined') return empty;
  try {
    const raw = window.localStorage.getItem(DUAL_BACKUP_STORAGE_KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return empty;
    return {
      version: 1,
      domains: parsed.domains && typeof parsed.domains === 'object' ? parsed.domains : {},
      resultsByExam: parsed.resultsByExam && typeof parsed.resultsByExam === 'object' ? parsed.resultsByExam : {},
      dailyHistory: Array.isArray(parsed.dailyHistory) ? parsed.dailyHistory : []
    };
  } catch {
    return empty;
  }
}

function writeStore(store: DualBackupVaultStore): boolean {
  if (typeof window === 'undefined') return false;
  try {
    window.localStorage.setItem(DUAL_BACKUP_STORAGE_KEY, JSON.stringify(store));
    return true;
  } catch {
    // Storage tight — trim old per-exam results & retry once
    try {
      const trimmed: DualBackupVaultStore = {
        ...store,
        dailyHistory: store.dailyHistory.slice(0, 12),
        resultsByExam: Object.fromEntries(
          Object.entries(store.resultsByExam).slice(-8)
        )
      };
      window.localStorage.setItem(DUAL_BACKUP_STORAGE_KEY, JSON.stringify(trimmed));
      return true;
    } catch {
      return false;
    }
  }
}

async function mirrorToDesktopWorkspaceSilently(fileName: string, jsonText: string): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  const bridge = (window as any).nagahLabAgent;
  if (!bridge || typeof bridge.workspaceWriteFile !== 'function') return false;
  try {
    const root = sanitizeFolderSegment(getConfiguredWorkspaceRoot(), 'نجاح');
    const relativePath = `${root}/الإدارة/النسخ_الاحتياطية/${sanitizeFolderSegment(fileName, 'backup.json')}`;
    const bytes = Array.from(new TextEncoder().encode(jsonText));
    const res = await bridge.workspaceWriteFile({
      relativePath,
      bytes,
      overwrite: true
    });
    return Boolean(res?.ok);
  } catch {
    return false;
  }
}

function countItems(payload: unknown): number {
  if (!payload) return 0;
  if (Array.isArray(payload)) return payload.length;
  if (typeof payload === 'object') {
    const obj = payload as Record<string, unknown>;
    let total = 0;
    for (const v of Object.values(obj)) {
      if (Array.isArray(v)) total += v.length;
    }
    return total || Object.keys(obj).length;
  }
  return 1;
}

/**
 * Silently persists a local snapshot for finance, exams, or results,
 * avoiding redundant writes when the checksum has not changed today.
 */
export function saveDualBackupSnapshot(
  domain: BackupDomain,
  payload: unknown,
  options?: { examId?: string; force?: boolean }
): { saved: boolean; updatedAt: string; itemCount: number } {
  const nowIso = new Date().toISOString();
  const dayKey = getTodayKey();
  const itemCount = countItems(payload);

  if (typeof window === 'undefined' || !payload) {
    return { saved: false, updatedAt: nowIso, itemCount: 0 };
  }

  let serialized = '';
  try {
    serialized = JSON.stringify(payload);
  } catch {
    return { saved: false, updatedAt: nowIso, itemCount: 0 };
  }
  const checksum = quickChecksum(serialized);
  const store = readStore();

  // For per-exam results, keep a rolling map keyed by examId
  if (domain === 'results' && options?.examId && Array.isArray(payload)) {
    const examId = String(options.examId);
    store.resultsByExam[examId] = {
      updatedAt: nowIso,
      count: payload.length,
      items: payload
    };
    const keys = Object.keys(store.resultsByExam);
    if (keys.length > MAX_CACHED_RESULT_EXAMS) {
      keys
        .sort((a, b) =>
          (store.resultsByExam[a]?.updatedAt || '').localeCompare(store.resultsByExam[b]?.updatedAt || '')
        )
        .slice(0, keys.length - MAX_CACHED_RESULT_EXAMS)
        .forEach((k) => delete store.resultsByExam[k]);
    }
  }

  const prev = store.domains[domain];
  if (!options?.force && prev && prev.checksum === checksum && prev.dayKey === dayKey && domain !== 'results') {
    return { saved: false, updatedAt: prev.updatedAt, itemCount: prev.itemCount };
  }

  const totalResultCount =
    domain === 'results'
      ? Object.values(store.resultsByExam).reduce((sum, entry) => sum + (entry?.count || 0), 0)
      : itemCount;

  store.domains[domain] = {
    updatedAt: nowIso,
    dayKey,
    itemCount: totalResultCount,
    checksum,
    mirroredToDesktopFs: prev?.mirroredToDesktopFs || false,
    // For results we store the compact index inside resultsByExam to avoid duplication
    payload: domain === 'results' ? { examsCount: Object.keys(store.resultsByExam).length, totalRows: totalResultCount } : payload
  };

  store.dailyHistory = [
    { dayKey, domain, updatedAt: nowIso, itemCount: totalResultCount },
    ...store.dailyHistory.filter((h) => !(h.dayKey === dayKey && h.domain === domain))
  ].slice(0, MAX_DAILY_HISTORY);

  const saved = writeStore(store);

  // Silent best-effort mirror to desktop workspace folder if Electron bridge exists
  void mirrorToDesktopWorkspaceSilently(
    `auto-backup-${domain}-${dayKey}.json`,
    JSON.stringify({ domain, dayKey, updatedAt: nowIso, checksum, data: domain === 'results' ? store.resultsByExam : payload })
  ).then((mirrored) => {
    if (mirrored) {
      const latest = readStore();
      if (latest.domains[domain]) {
        latest.domains[domain]!.mirroredToDesktopFs = true;
        writeStore(latest);
      }
    }
  });

  return { saved, updatedAt: nowIso, itemCount: totalResultCount };
}

export function loadLocalDualBackupResults(examId: string): unknown[] {
  if (!examId) return [];
  const store = readStore();
  const entry = store.resultsByExam?.[examId];
  return Array.isArray(entry?.items) ? entry.items : [];
}

export interface DualBackupStatusSummary {
  finance: { updatedAt: string | null; itemCount: number; mirroredToDesktopFs: boolean };
  exams: { updatedAt: string | null; itemCount: number; mirroredToDesktopFs: boolean };
  results: { updatedAt: string | null; itemCount: number; examsTracked: number; mirroredToDesktopFs: boolean };
  historyCount: number;
  desktopFolderConnected: boolean;
}

export function getDualBackupStatus(): DualBackupStatusSummary {
  const store = readStore();
  const desktopFolderConnected =
    typeof window !== 'undefined' && typeof (window as any).nagahLabAgent?.workspaceWriteFile === 'function';
  return {
    finance: {
      updatedAt: store.domains.finance?.updatedAt || null,
      itemCount: store.domains.finance?.itemCount || 0,
      mirroredToDesktopFs: Boolean(store.domains.finance?.mirroredToDesktopFs)
    },
    exams: {
      updatedAt: store.domains.exams?.updatedAt || null,
      itemCount: store.domains.exams?.itemCount || 0,
      mirroredToDesktopFs: Boolean(store.domains.exams?.mirroredToDesktopFs)
    },
    results: {
      updatedAt: store.domains.results?.updatedAt || null,
      itemCount: store.domains.results?.itemCount || 0,
      examsTracked: Object.keys(store.resultsByExam || {}).length,
      mirroredToDesktopFs: Boolean(store.domains.results?.mirroredToDesktopFs)
    },
    historyCount: store.dailyHistory.length,
    desktopFolderConnected
  };
}

export function exportFullBackupJson(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  try {
    const store = readStore();
    const dayKey = getTodayKey();
    const bundle = {
      app: 'Nagah Center',
      exportedAt: new Date().toISOString(),
      dayKey,
      backupVault: store
    };
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nagah-dual-backup-${dayKey}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
    return true;
  } catch {
    return false;
  }
}
