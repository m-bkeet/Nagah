import fs from 'fs';
import path from 'path';

export type QuotaOperationType = 'read' | 'write' | 'upload' | 'download' | 'ai';
export type QuotaSourceChannel = 'home' | 'lab' | 'portal' | 'system';

export interface QuotaPolicyConfig {
  studentDailyBudget: Record<QuotaOperationType, number>;
  studentMonthlyBudget: Record<QuotaOperationType, number>;
  groupDailyBudget: Record<QuotaOperationType, number>;
  branchDailyBudget: Record<QuotaOperationType, number>;
  projectDailyBudget: Record<QuotaOperationType, number>;
  warningThresholdPct: number; // default 80%
  deferNonCriticalAtPct: number; // default 100%
  essentialOperationsProtected: boolean;
  updatedAt: string;
}

export interface QuotaUsageRecord {
  id: string;
  timestamp: string;
  dateKey: string; // YYYY-MM-DD
  monthKey: string; // YYYY-MM
  studentId?: string;
  studentCode?: string;
  groupId?: string;
  branchId?: string;
  deviceId?: string;
  source: QuotaSourceChannel;
  operation: QuotaOperationType;
  units: number;
  critical: boolean;
  endpoint?: string;
}

interface QuotaStoreState {
  policy: QuotaPolicyConfig;
  dailyStudent: Record<string, Record<string, Record<QuotaOperationType, number>>>; // date -> studentKey -> op -> units
  monthlyStudent: Record<string, Record<string, Record<QuotaOperationType, number>>>; // month -> studentKey -> op -> units
  dailyGroup: Record<string, Record<string, Record<QuotaOperationType, number>>>;
  dailyBranch: Record<string, Record<string, Record<QuotaOperationType, number>>>;
  dailyProject: Record<string, Record<QuotaOperationType, number>>;
  recentEvents: QuotaUsageRecord[];
}

const DEFAULT_POLICY: QuotaPolicyConfig = {
  // Calibrated to official Firestore Enterprise Free Tier (50,000 read units / 20,000 write units / 20,000 delete units per day)
  // and 150-250 active trainees across Center LAN (0% cloud) + Home Portal sessions:
  studentDailyBudget: { read: 240, write: 65, upload: 4, download: 25, ai: 10 },
  studentMonthlyBudget: { read: 5500, write: 1500, upload: 90, download: 550, ai: 160 },
  groupDailyBudget: { read: 4500, write: 1400, upload: 60, download: 400, ai: 100 },
  branchDailyBudget: { read: 18000, write: 6500, upload: 200, download: 1000, ai: 300 },
  projectDailyBudget: { read: 50000, write: 20000, upload: 500, download: 2500, ai: 600 },
  warningThresholdPct: 70,
  deferNonCriticalAtPct: 85,
  essentialOperationsProtected: true,
  updatedAt: new Date().toISOString()
};

function zeroOps(): Record<QuotaOperationType, number> {
  return { read: 0, write: 0, upload: 0, download: 0, ai: 0 };
}

function getQuotaFilePath(): string {
  const dir = (process.env.NAGAH_LOCAL_DATA_DIR || '').trim() || path.join(process.cwd(), 'data');
  return path.join(dir, 'quota-usage.json');
}

let state: QuotaStoreState | null = null;
let flushTimer: ReturnType<typeof setTimeout> | null = null;

function loadState(): QuotaStoreState {
  if (state) return state;
  try {
    const filePath = getQuotaFilePath();
    if (fs.existsSync(filePath)) {
      const parsed = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
      const savedPol = parsed.policy || {};
      // Auto-migrate stale legacy projectDailyBudget (40k/30k) to verified Firestore Enterprise 50k/20k ceiling
      if (savedPol?.projectDailyBudget?.write === 30000 && savedPol?.projectDailyBudget?.read === 40000) {
        savedPol.projectDailyBudget = { ...DEFAULT_POLICY.projectDailyBudget };
        savedPol.studentDailyBudget = { ...DEFAULT_POLICY.studentDailyBudget };
        savedPol.warningThresholdPct = 70;
        savedPol.deferNonCriticalAtPct = 85;
      }
      state = {
        policy: { ...DEFAULT_POLICY, ...savedPol },
        dailyStudent: parsed.dailyStudent || {},
        monthlyStudent: parsed.monthlyStudent || {},
        dailyGroup: parsed.dailyGroup || {},
        dailyBranch: parsed.dailyBranch || {},
        dailyProject: parsed.dailyProject || {},
        recentEvents: Array.isArray(parsed.recentEvents) ? parsed.recentEvents.slice(-250) : []
      };
      return state;
    }
  } catch {}

  state = {
    policy: { ...DEFAULT_POLICY },
    dailyStudent: {},
    monthlyStudent: {},
    dailyGroup: {},
    dailyBranch: {},
    dailyProject: {},
    recentEvents: []
  };
  return state;
}

function schedulePersist() {
  if (flushTimer) return;
  flushTimer = setTimeout(() => {
    flushTimer = null;
    try {
      const s = loadState();
      const filePath = getQuotaFilePath();
      fs.mkdirSync(path.dirname(filePath), { recursive: true });
      const tmp = `${filePath}.tmp`;
      fs.writeFileSync(tmp, JSON.stringify(s, null, 2), 'utf-8');
      fs.renameSync(tmp, filePath);
    } catch {}
  }, 1500);
}

export function getQuotaPolicy(): QuotaPolicyConfig {
  return { ...loadState().policy };
}

export function updateQuotaPolicy(patch: Partial<QuotaPolicyConfig>): QuotaPolicyConfig {
  const s = loadState();
  s.policy = {
    ...s.policy,
    ...patch,
    studentDailyBudget: { ...s.policy.studentDailyBudget, ...(patch.studentDailyBudget || {}) },
    studentMonthlyBudget: { ...s.policy.studentMonthlyBudget, ...(patch.studentMonthlyBudget || {}) },
    groupDailyBudget: { ...s.policy.groupDailyBudget, ...(patch.groupDailyBudget || {}) },
    branchDailyBudget: { ...s.policy.branchDailyBudget, ...(patch.branchDailyBudget || {}) },
    projectDailyBudget: { ...s.policy.projectDailyBudget, ...(patch.projectDailyBudget || {}) },
    updatedAt: new Date().toISOString()
  };
  schedulePersist();
  return { ...s.policy };
}

export interface QuotaCheckResult {
  allowed: boolean;
  deferred: boolean;
  warning: boolean;
  reasonAr?: string;
  usagePct: number;
  limit: number;
  used: number;
}

export function checkQuotaAllowance(params: {
  studentKey?: string;
  groupId?: string;
  branchId?: string;
  operation: QuotaOperationType;
  units?: number;
  critical?: boolean;
}): QuotaCheckResult {
  const s = loadState();
  const units = Math.max(1, Number(params.units) || 1);
  const today = new Date().toISOString().slice(0, 10);
  const month = today.slice(0, 7);
  const op = params.operation;
  const pol = s.policy;

  const projectUsed = (s.dailyProject[today]?.[op] || 0) + units;
  const projectLimit = Math.max(1, pol.projectDailyBudget[op] || 10000);
  const projectPct = Math.round((projectUsed / projectLimit) * 100);

  let highestPct = projectPct;
  let highestUsed = projectUsed;
  let highestLimit = projectLimit;
  let scopeLabel = 'المشروع اليومي';

  if (params.studentKey) {
    const sk = String(params.studentKey).trim().toUpperCase();
    const stDailyUsed = (s.dailyStudent[today]?.[sk]?.[op] || 0) + units;
    const stDailyLimit = Math.max(1, pol.studentDailyBudget[op] || 100);
    const stDailyPct = Math.round((stDailyUsed / stDailyLimit) * 100);
    if (stDailyPct > highestPct) {
      highestPct = stDailyPct;
      highestUsed = stDailyUsed;
      highestLimit = stDailyLimit;
      scopeLabel = 'الحصة اليومية للطالب (المنزل + المعمل)';
    }

    const stMonthlyUsed = (s.monthlyStudent[month]?.[sk]?.[op] || 0) + units;
    const stMonthlyLimit = Math.max(1, pol.studentMonthlyBudget[op] || 1000);
    const stMonthlyPct = Math.round((stMonthlyUsed / stMonthlyLimit) * 100);
    if (stMonthlyPct > highestPct) {
      highestPct = stMonthlyPct;
      highestUsed = stMonthlyUsed;
      highestLimit = stMonthlyLimit;
      scopeLabel = 'الحصة الشهرية للطالب';
    }
  }

  if (params.groupId) {
    const gUsed = (s.dailyGroup[today]?.[params.groupId]?.[op] || 0) + units;
    const gLimit = Math.max(1, pol.groupDailyBudget[op] || 1000);
    const gPct = Math.round((gUsed / gLimit) * 100);
    if (gPct > highestPct) {
      highestPct = gPct;
      highestUsed = gUsed;
      highestLimit = gLimit;
      scopeLabel = 'حصة المجموعة اليومية';
    }
  }

  if (params.branchId) {
    const bUsed = (s.dailyBranch[today]?.[params.branchId]?.[op] || 0) + units;
    const bLimit = Math.max(1, pol.branchDailyBudget[op] || 2000);
    const bPct = Math.round((bUsed / bLimit) * 100);
    if (bPct > highestPct) {
      highestPct = bPct;
      highestUsed = bUsed;
      highestLimit = bLimit;
      scopeLabel = 'حصة الفرع/المعمل اليومية';
    }
  }

  const exceeded = highestPct >= pol.deferNonCriticalAtPct;
  const warning = highestPct >= pol.warningThresholdPct;

  if (exceeded && !params.critical) {
    return {
      allowed: false,
      deferred: true,
      warning: true,
      reasonAr: `تم بلوغ الحد المخصص (${scopeLabel}) لعملية "${op}". تم تأجيل العملية غير الحرجة تلقائياً مع استمرار الاختبارات والدروس الأساسية.`,
      usagePct: highestPct,
      limit: highestLimit,
      used: highestUsed
    };
  }

  return {
    allowed: true,
    deferred: false,
    warning,
    reasonAr: warning ? `تنبيه: اقترب استهلاك ${scopeLabel} من الحد المسموح (${highestPct}%).` : undefined,
    usagePct: highestPct,
    limit: highestLimit,
    used: highestUsed
  };
}

export function recordStudentQuotaUsage(params: {
  studentId?: string;
  studentCode?: string;
  groupId?: string;
  branchId?: string;
  deviceId?: string;
  source: QuotaSourceChannel;
  operation: QuotaOperationType;
  units?: number;
  critical?: boolean;
  endpoint?: string;
}): QuotaCheckResult {
  const s = loadState();
  const units = Math.max(1, Number(params.units) || 1);
  const now = new Date();
  const dateKey = now.toISOString().slice(0, 10);
  const monthKey = dateKey.slice(0, 7);
  const op = params.operation;
  const studentKey = String(params.studentCode || params.studentId || '').trim().toUpperCase();

  const check = checkQuotaAllowance({
    studentKey: studentKey || undefined,
    groupId: params.groupId,
    branchId: params.branchId,
    operation: op,
    units,
    critical: params.critical
  });

  if (!check.allowed) {
    return check;
  }

  if (!s.dailyProject[dateKey]) s.dailyProject[dateKey] = zeroOps();
  s.dailyProject[dateKey][op] = (s.dailyProject[dateKey][op] || 0) + units;

  if (studentKey) {
    if (!s.dailyStudent[dateKey]) s.dailyStudent[dateKey] = {};
    if (!s.dailyStudent[dateKey][studentKey]) s.dailyStudent[dateKey][studentKey] = zeroOps();
    s.dailyStudent[dateKey][studentKey][op] += units;

    if (!s.monthlyStudent[monthKey]) s.monthlyStudent[monthKey] = {};
    if (!s.monthlyStudent[monthKey][studentKey]) s.monthlyStudent[monthKey][studentKey] = zeroOps();
    s.monthlyStudent[monthKey][studentKey][op] += units;
  }

  if (params.groupId) {
    if (!s.dailyGroup[dateKey]) s.dailyGroup[dateKey] = {};
    if (!s.dailyGroup[dateKey][params.groupId]) s.dailyGroup[dateKey][params.groupId] = zeroOps();
    s.dailyGroup[dateKey][params.groupId][op] += units;
  }

  if (params.branchId) {
    if (!s.dailyBranch[dateKey]) s.dailyBranch[dateKey] = {};
    if (!s.dailyBranch[dateKey][params.branchId]) s.dailyBranch[dateKey][params.branchId] = zeroOps();
    s.dailyBranch[dateKey][params.branchId][op] += units;
  }

  s.recentEvents.push({
    id: `q-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: now.toISOString(),
    dateKey,
    monthKey,
    studentId: params.studentId,
    studentCode: studentKey || undefined,
    groupId: params.groupId,
    branchId: params.branchId,
    deviceId: params.deviceId,
    source: params.source,
    operation: op,
    units,
    critical: Boolean(params.critical),
    endpoint: params.endpoint
  });
  if (s.recentEvents.length > 250) {
    s.recentEvents = s.recentEvents.slice(-250);
  }

  schedulePersist();
  return check;
}

export function getQuotaDashboardSummary() {
  const s = loadState();
  const today = new Date().toISOString().slice(0, 10);
  const month = today.slice(0, 7);
  const projectToday = s.dailyProject[today] || zeroOps();
  const studentDailyMap = s.dailyStudent[today] || {};
  const studentMonthlyMap = s.monthlyStudent[month] || {};
  const branchDailyMap = s.dailyBranch[today] || {};
  const groupDailyMap = s.dailyGroup[today] || {};

  const topStudentsToday = Object.entries(studentDailyMap)
    .map(([studentCode, ops]) => ({
      studentCode,
      ops,
      monthlyOps: studentMonthlyMap[studentCode] || zeroOps(),
      totalUnitsToday: ops.read + ops.write + ops.upload + ops.download + ops.ai
    }))
    .sort((a, b) => b.totalUnitsToday - a.totalUnitsToday)
    .slice(0, 25);

  const alerts: Array<{ scope: string; operation: QuotaOperationType; pct: number; used: number; limit: number }> = [];
  (Object.keys(projectToday) as QuotaOperationType[]).forEach((op) => {
    const used = projectToday[op] || 0;
    const limit = Math.max(1, s.policy.projectDailyBudget[op] || 1);
    const pct = Math.round((used / limit) * 100);
    if (pct >= s.policy.warningThresholdPct) {
      alerts.push({ scope: 'project_daily', operation: op, pct, used, limit });
    }
  });

  return {
    dateKey: today,
    monthKey: month,
    policy: s.policy,
    projectToday,
    branchDailyMap,
    groupDailyMap,
    topStudentsToday,
    alerts,
    recentEvents: s.recentEvents.slice(-50).reverse(),
    noteAr:
      'الحدود الداخلية تدير استهلاك الطلاب الموحّد بين المنزل والمعمل ولا تُعد بديلاً عن حدود مزود الخدمة الخارجية (Firebase / Google Drive).'
  };
}
