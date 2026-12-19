/**
 * Payment Reminder & Multi-Month Subscription Ledger Helpers.
 * Rules:
 * 1. Each billing cycle opens on the 25th of the previous calendar month (e.g. Nov 25 opens Dec; Dec 25 opens Jan).
 * 2. Unpaid past months from a trainee's enrollment month up to the active billing month ALWAYS accumulate as overdue arrears,
 *    never hidden on days 6-24.
 * 3. Selecting a specific month (single or multiple) computes exact due date = last calendar day of the latest paid month.
 */

export interface TraineePaymentInfo {
  isUnpaid: boolean;
  isExempt: boolean;
  remainingAmount: number;
  isReminderWindow: boolean;
  unpaidMonthKeys?: string[];
  unpaidMonthNames?: string[];
  paidMonthKeys?: string[];
  nextPaymentDueDate?: string;
  statusLabel: string;
  shortLabel: string;
  statusBadgeClass: string;
}

const ACADEMIC_MIN_MONTH_KEY = '2026-09';

export const ARABIC_MONTH_NAMES: Record<number, string> = {
  1: 'يناير',
  2: 'فبراير',
  3: 'مارس',
  4: 'أبريل',
  5: 'مايو',
  6: 'يونيو',
  7: 'يوليو',
  8: 'أغسطس',
  9: 'سبتمبر',
  10: 'أكتوبر',
  11: 'نوفمبر',
  12: 'ديسمبر'
};

function normalizeMonthDigits(val: string): string {
  return String(val || '')
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)));
}

const MONTH_KEYWORDS_CLIENT: Array<[string, number]> = [
  ['يناير', 1], ['january', 1], ['jan', 1],
  ['فبراير', 2], ['february', 2], ['feb', 2],
  ['مارس', 3], ['march', 3], ['mar', 3],
  ['أبريل', 4], ['ابريل', 4], ['إبريل', 4], ['april', 4], ['apr', 4],
  ['مايو', 5], ['may', 5],
  ['يونيو', 6], ['يونيه', 6], ['june', 6], ['jun', 6],
  ['يوليو', 7], ['يوليه', 7], ['july', 7], ['jul', 7],
  ['أغسطس', 8], ['اغسطس', 8], ['august', 8], ['aug', 8],
  ['سبتمبر', 9], ['september', 9], ['sep', 9], ['sept', 9],
  ['أكتوبر', 10], ['اكتوبر', 10], ['october', 10], ['oct', 10],
  ['نوفمبر', 11], ['november', 11], ['nov', 11],
  ['ديسمبر', 12], ['december', 12], ['dec', 12]
];

function safeValidDate(input?: Date | string | null): Date {
  if (input instanceof Date && !isNaN(input.getTime())) return input;
  if (typeof input === 'string' && input.trim()) {
    const clean = input.trim().split('T')[0];
    const m = clean.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    if (m) {
      const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
      if (!isNaN(d.getTime())) return d;
    }
    const parsed = new Date(input);
    if (!isNaN(parsed.getTime())) return parsed;
  }
  return new Date();
}

function inferYearForMonthWithoutYear(monthNum: number, fallbackDate: Date): number {
  const refYear = fallbackDate.getFullYear();
  const refMonth = fallbackDate.getMonth() + 1;
  if (refMonth >= 11 && monthNum <= 3) {
    return refYear + 1;
  }
  return refYear;
}

function parseSegmentYearMonthKeys(
  rawSegment: string,
  fallbackDate: Date,
  explicitStringYear?: number
): string[] {
  const str = normalizeMonthDigits(rawSegment).trim();
  if (!str) return [];
  const lower = str.toLowerCase();
  const keys: string[] = [];

  const isoRegex = /\b(20\d{2})[-/](\d{1,2})\b/g;
  let isoMatch: RegExpExecArray | null;
  while ((isoMatch = isoRegex.exec(str)) !== null) {
    const m = Number(isoMatch[2]);
    if (m >= 1 && m <= 12) {
      keys.push(`${isoMatch[1]}-${String(m).padStart(2, '0')}`);
    }
  }

  const slashRegex = /\b(\d{1,2})\/(20\d{2})\b/g;
  let slashMatch: RegExpExecArray | null;
  while ((slashMatch = slashRegex.exec(str)) !== null) {
    const m = Number(slashMatch[1]);
    if (m >= 1 && m <= 12) {
      keys.push(`${slashMatch[2]}-${String(m).padStart(2, '0')}`);
    }
  }

  const segYearMatch = str.match(/\b(20\d{2})\b/);
  const segExplicitYear = segYearMatch ? Number(segYearMatch[1]) : explicitStringYear;

  for (const [mName, mNum] of MONTH_KEYWORDS_CLIENT) {
    if (lower.includes(mName)) {
      const escapedKw = mName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const nearYearRegex = new RegExp(`(?:${escapedKw}[^0-9\\n]{0,8}(20\\d{2})|(20\\d{2})[^\\n]{0,8}${escapedKw})`, 'i');
      const nearMatch = lower.match(nearYearRegex);
      const y = nearMatch
        ? Number(nearMatch[1] || nearMatch[2])
        : (segExplicitYear ?? inferYearForMonthWithoutYear(mNum, fallbackDate));
      keys.push(`${y}-${String(mNum).padStart(2, '0')}`);
    }
  }

  const shahrRegex = /شهر\s*(\d{1,2})/g;
  let shahrMatch: RegExpExecArray | null;
  while ((shahrMatch = shahrRegex.exec(str)) !== null) {
    const m = Number(shahrMatch[1]);
    if (m >= 1 && m <= 12) {
      const y = segExplicitYear ?? inferYearForMonthWithoutYear(m, fallbackDate);
      keys.push(`${y}-${String(m).padStart(2, '0')}`);
    }
  }

  return Array.from(new Set(keys)).sort();
}

/**
 * Extracts all normalized YYYY-MM keys (sorted chronologically) from a string or string array.
 */
export function extractAllYearMonthKeys(
  val?: string | string[] | null,
  fallbackDateInput?: Date | string | null
): string[] {
  const fallbackDate = safeValidDate(fallbackDateInput);
  const candidates = Array.isArray(val) ? val : (val ? [val] : []);
  const allKeys = new Set<string>();

  for (const cand of candidates) {
    if (!cand) continue;
    const raw = normalizeMonthDigits(String(cand)).trim();
    if (!raw) continue;

    const yearsInRaw = Array.from(raw.matchAll(/\b(20\d{2})\b/g)).map(m => Number(m[1]));
    const sharedExplicitYear = yearsInRaw.length === 1 ? yearsInRaw[0] : undefined;

    const segments = raw.split(/[+,،&|\n]+/).map(s => s.trim()).filter(Boolean);
    if (segments.length > 1) {
      for (const seg of segments) {
        parseSegmentYearMonthKeys(seg, fallbackDate, sharedExplicitYear).forEach(k => allKeys.add(k));
      }
    } else {
      parseSegmentYearMonthKeys(raw, fallbackDate, sharedExplicitYear).forEach(k => allKeys.add(k));
    }
  }

  return Array.from(allKeys).sort();
}

/**
 * Extracts the chronologically latest YYYY-MM key from any ISO date or Arabic/English month text.
 */
export function parseYearMonthKey(val?: string | null, fallbackDateInput?: Date | string | null): string | null {
  const keys = extractAllYearMonthKeys(val, fallbackDateInput);
  return keys.length > 0 ? keys[keys.length - 1] : null;
}

export function getLatestYearMonthKey(
  targetMonth?: string | null,
  paidMonths?: string[] | null,
  fallbackDateInput?: Date | string | null
): string | null {
  const keys = extractAllYearMonthKeys(
    [
      ...(Array.isArray(paidMonths) ? paidMonths : []),
      ...(targetMonth ? [targetMonth] : [])
    ],
    fallbackDateInput
  );
  return keys.length > 0 ? keys[keys.length - 1] : null;
}

/**
 * Formats a YYYY-MM key (e.g. "2026-09") into a human-friendly Arabic month label ("سبتمبر 2026").
 */
export function formatYearMonthName(key?: string | null): string {
  if (!key) return '';
  const match = String(key).trim().match(/^(\d{4})-(\d{2})$/);
  if (!match) return String(key);
  const year = match[1];
  const monthNum = Number(match[2]);
  return `${ARABIC_MONTH_NAMES[monthNum] || match[2]} ${year}`;
}

export function formatShortArabicMonthName(key?: string | null): string {
  if (!key) return '';
  const match = String(key).trim().match(/^(\d{4})-(\d{2})$/);
  if (!match) return String(key);
  return ARABIC_MONTH_NAMES[Number(match[2])] || match[2];
}

/**
 * Returns active billing YYYY-MM key using the 25th-of-month activation rule:
 * Month M becomes due starting on day 25 of month M (e.g. Nov 25 -> 2026-12-24 stays 2026-11;
 * Dec 25 -> 2027-01-24 is 2026-12; Jan 25 -> 2027-01).
 */
export function getActiveBillingMonthKey(dateInput?: Date | string | null): string {
  const d = safeValidDate(dateInput);
  let y = d.getFullYear();
  let m = d.getMonth() + 1;
  if (d.getDate() < 25) {
    m -= 1;
    if (m < 1) {
      m = 12;
      y -= 1;
    }
  }
  const key = `${y}-${String(m).padStart(2, '0')}`;
  return key < ACADEMIC_MIN_MONTH_KEY ? ACADEMIC_MIN_MONTH_KEY : key;
}

export function getActiveBillingMonthLabel(dateInput?: Date | string | null): string {
  return formatYearMonthName(getActiveBillingMonthKey(dateInput));
}

export interface FirstMonthProrationInfo {
  isProrated: boolean;
  chargedAmount: number;
  fullMonthlyNet: number;
  attendedLectures: number;
  totalLectures: number;
  lecturePrice: number;
  startDay: number;
  daysInMonth: number;
  labelAr: string;
}

/**
 * Calculates first-month proration if a trainee joined mid-month (day 6..24).
 * Splits the monthly net fee across the month's lectures (4/month for 1 day/wk, 8/month for 2+ days/wk).
 */
export function calculateProratedFirstMonthFee(params: {
  startDate?: string | null;
  monthlyNet: number;
  sessionsPerWeek?: number;
}): FirstMonthProrationInfo {
  const fullNet = Math.max(0, Number(params.monthlyNet) || 0);
  const perWeek = Math.max(1, Number(params.sessionsPerWeek) || 1);
  const totalLectures = perWeek >= 2 ? 8 : 4;
  const lecturePrice = fullNet > 0 ? Math.round(fullNet / totalLectures) : 0;

  const raw = String(params.startDate || '').trim().split('T')[0];
  const m = raw.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (!m || fullNet <= 0) {
    return {
      isProrated: false,
      chargedAmount: fullNet,
      fullMonthlyNet: fullNet,
      attendedLectures: totalLectures,
      totalLectures,
      lecturePrice,
      startDay: 1,
      daysInMonth: 30,
      labelAr: 'شهر كامل'
    };
  }

  const year = Number(m[1]);
  const month = Number(m[2]);
  const startDay = Number(m[3]);
  const daysInMonth = new Date(year, month, 0).getDate();

  // Joined at start of month (days 1-5) OR on/after cycle boundary (days 25-31): full cycle fee
  if (startDay <= 5 || startDay >= 25) {
    return {
      isProrated: false,
      chargedAmount: fullNet,
      fullMonthlyNet: fullNet,
      attendedLectures: totalLectures,
      totalLectures,
      lecturePrice,
      startDay,
      daysInMonth,
      labelAr: startDay >= 25 ? 'بداية دورة جديدة (شهر كامل)' : 'بداية الشهر (شهر كامل)'
    };
  }

  const remainingDays = Math.max(1, daysInMonth - startDay + 1);
  const dayRatio = remainingDays / Math.max(1, daysInMonth);
  const attendedLectures = Math.max(1, Math.min(totalLectures, Math.round(dayRatio * totalLectures)));

  if (attendedLectures >= totalLectures) {
    return {
      isProrated: false,
      chargedAmount: fullNet,
      fullMonthlyNet: fullNet,
      attendedLectures: totalLectures,
      totalLectures,
      lecturePrice,
      startDay,
      daysInMonth,
      labelAr: 'شهر كامل'
    };
  }

  const chargedAmount = Math.max(lecturePrice, Math.round((fullNet / totalLectures) * attendedLectures));
  return {
    isProrated: true,
    chargedAmount,
    fullMonthlyNet: fullNet,
    attendedLectures,
    totalLectures,
    lecturePrice,
    startDay,
    daysInMonth,
    labelAr: `حساب نسبي (${attendedLectures} من ${totalLectures} محاضرات = ${chargedAmount} ج.م)`
  };
}

export function getTraineeStopCutoffMonthKey(trainee: any): string | null {
  const raw = String(trainee?.stoppedDate || '').trim().split('T')[0];
  if (!raw || !/^\d{4}-\d{1,2}-\d{1,2}$/.test(raw)) return null;
  const parsed = safeValidDate(raw);
  let y = parsed.getFullYear();
  let m = parsed.getMonth() + 1;
  if (parsed.getDate() < 25) {
    m -= 1;
    if (m < 1) {
      m = 12;
      y -= 1;
    }
  }
  return `${y}-${String(m).padStart(2, '0')}`;
}

export function enumerateYearMonthKeys(startKey: string, endKey: string): string[] {
  const sMatch = String(startKey || '').match(/^(\d{4})-(\d{2})$/);
  const eMatch = String(endKey || '').match(/^(\d{4})-(\d{2})$/);
  if (!sMatch || !eMatch) return [];

  let sy = Number(sMatch[1]);
  let sm = Number(sMatch[2]);
  const ey = Number(eMatch[1]);
  const em = Number(eMatch[2]);

  if (sy > ey || (sy === ey && sm > em)) return [];

  const result: string[] = [];
  let guard = 0;
  while ((sy < ey || (sy === ey && sm <= em)) && guard < 120) {
    result.push(`${sy}-${String(sm).padStart(2, '0')}`);
    sm += 1;
    if (sm > 12) {
      sm = 1;
      sy += 1;
    }
    guard += 1;
  }
  return result;
}

export function getDynamicMonthOptions(
  startFromKey: string = ACADEMIC_MIN_MONTH_KEY,
  monthsAhead: number = 4,
  refDate: Date = new Date()
): Array<{ key: string; label: string; isCurrentCycle: boolean; isFuture: boolean }> {
  const activeKey = getActiveBillingMonthKey(refDate);
  const [ay, am] = activeKey.split('-').map(Number);
  let endY = ay;
  let endM = am + monthsAhead;
  while (endM > 12) {
    endM -= 12;
    endY += 1;
  }
  const endKey = `${endY}-${String(endM).padStart(2, '0')}`;
  const effectiveStart = startFromKey <= activeKey ? startFromKey : activeKey;
  return enumerateYearMonthKeys(effectiveStart, endKey).map((key) => ({
    key,
    label: formatYearMonthName(key),
    isCurrentCycle: key === activeKey,
    isFuture: key > activeKey
  }));
}

export function getEndOfTargetMonthIso(
  targetMonth?: string | null,
  paidMonths?: string[] | null,
  fallbackDate: Date = new Date()
): string {
  const key = getLatestYearMonthKey(targetMonth, paidMonths, fallbackDate);
  if (key) {
    const [yStr, mStr] = key.split('-');
    const year = Number(yStr);
    const month = Number(mStr);
    if (Number.isFinite(year) && Number.isFinite(month) && month >= 1 && month <= 12) {
      const lastDay = new Date(year, month, 0).getDate();
      return `${year}-${String(month).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
    }
  }
  const fy = fallbackDate.getFullYear();
  const fm = fallbackDate.getMonth() + 1;
  const fLast = new Date(fy, fm, 0).getDate();
  return `${fy}-${String(fm).padStart(2, '0')}-${String(fLast).padStart(2, '0')}`;
}

export function resolveDisplayNextDueDate(data: {
  nextDueDate?: string | null;
  targetMonth?: string | null;
  month?: string | null;
  paidMonths?: string[] | null;
  date?: string | null;
}): string {
  const fallbackRef = safeValidDate(data.date);
  const targetStr = data.targetMonth || data.month || '';
  const targetKey = getLatestYearMonthKey(targetStr, data.paidMonths, fallbackRef);
  if (targetKey) {
    return getEndOfTargetMonthIso(targetStr, data.paidMonths, fallbackRef);
  }
  if (data.nextDueDate) return String(data.nextDueDate).trim();
  return getEndOfTargetMonthIso(undefined, undefined, fallbackRef);
}

/**
 * Checks if current date falls within the monthly payment reminder window (from day 25 of current month to day 5 of next month).
 */
export function isPaymentReminderWindow(date = new Date()): boolean {
  const day = date.getDate();
  return day >= 25 || day <= 5;
}

export function isTraineeExemptFlag(trainee: any): boolean {
  if (!trainee) return false;
  return Boolean(
    trainee.isExempt === true ||
    String(trainee.isExempt) === 'true' ||
    Boolean(trainee.exemptReason) ||
    /إعفاء|معفى|معفي|أبناء|منحة|مالك|إداري|مجاني/i.test(trainee.notes || '')
  );
}

export function getEffectiveFee(trainee: any, courses: any[] = [], groups: any[] = []): number {
  if (!trainee) return 0;
  const isSuspendedOrDropped = trainee.status === 'suspended' || trainee.status === 'dropped' || trainee.status === 'inactive';
  const isUnassigned = !trainee.groupId || trainee.groupId.trim() === '' || trainee.groupId === 'unassigned';
  if (isSuspendedOrDropped || isUnassigned) {
    return 0;
  }
  if (trainee.feeAmount && Number(trainee.feeAmount) > 0) {
    return Number(trainee.feeAmount);
  }
  if (trainee.groupId && groups.length > 0) {
    const grp = groups.find(g => g.id === trainee.groupId);
    if (grp && grp.feeAmount !== undefined && grp.feeAmount !== null && Number(grp.feeAmount) > 0) {
      return Number(grp.feeAmount);
    }
  }
  if (trainee.courseId && courses.length > 0) {
    const crs = courses.find(c => c.id === trainee.courseId);
    if (crs && (crs.feeAmount || crs.price)) {
      return Number(crs.feeAmount || crs.price);
    }
  }
  return Number(trainee.feeAmount) || 0;
}

export function getEffectiveNetAmount(trainee: any, courses: any[] = [], groups: any[] = []): number {
  if (!trainee) return 0;

  const isSuspendedOrDropped = trainee.status === 'suspended' || trainee.status === 'dropped' || trainee.status === 'inactive';
  const isUnassigned = !trainee.groupId || trainee.groupId.trim() === '' || trainee.groupId === 'unassigned';
  if (isSuspendedOrDropped || isUnassigned) {
    return 0;
  }

  if (isTraineeExemptFlag(trainee)) return 0;
  const fee = getEffectiveFee(trainee, courses, groups);
  const discount = Number(trainee.discountAmount) || 0;
  return Math.max(0, fee - discount);
}

/**
 * Returns the effective start month key (e.g. "2026-09" or "2026-10") when a trainee started their subscription.
 */
export function getTraineeStartMonthKey(trainee: any): string {
  if (!trainee) return ACADEMIC_MIN_MONTH_KEY;
  const rawDate =
    trainee.subscriptionStartDate ||
    trainee.registrationDate ||
    trainee.enrollmentDate ||
    trainee.joinDate;
  const dateParsed = parseYearMonthKey(rawDate);
  const validDateKey = dateParsed && dateParsed >= '2025-01' ? dateParsed : null;

  let explicitKey: string | null = null;
  if (trainee.startBillingMonth) {
    const keys = extractAllYearMonthKeys(trainee.startBillingMonth);
    if (keys.length > 0) {
      explicitKey = keys[0] < '2025-01' ? ACADEMIC_MIN_MONTH_KEY : keys[0];
    }
  }

  if (explicitKey && validDateKey) {
    return validDateKey > explicitKey ? validDateKey : explicitKey;
  }
  if (explicitKey) return explicitKey;
  if (validDateKey) return validDateKey;

  const createdParsed = parseYearMonthKey(trainee.createdAt);
  if (!createdParsed || createdParsed < '2025-01') return ACADEMIC_MIN_MONTH_KEY;
  return createdParsed;
}

export function isTraineeEnrolledInMonth(trainee: any, targetMonth: string): boolean {
  if (!trainee || !targetMonth) return true;
  const targetKey = parseYearMonthKey(targetMonth);
  if (!targetKey) return true;
  const startKey = getTraineeStartMonthKey(trainee);
  return startKey <= targetKey;
}

export interface TraineeMonthlyLedger {
  monthlyFee: number;
  discountAmount: number;
  monthlyNet: number;
  isExempt: boolean;
  isActiveBilling: boolean;
  startMonthKey: string;
  stopCutoffMonthKey: string | null;
  stoppedDate: string | null;
  firstMonthProration: FirstMonthProrationInfo;
  firstMonthAmount: number;
  activeBillingMonthKey: string;
  evaluationEndKey: string;
  billableMonthKeys: string[];
  paidMonthKeys: string[];
  paidMonthNames: string[];
  unpaidMonthKeys: string[];
  unpaidMonthNames: string[];
  /** Unpaid months up to the active billing month only (excludes future advance target months) */
  arrearsMonthKeys: string[];
  arrearsMonthNames: string[];
  totalArrears: number;
  isPaidForTargetMonth: boolean;
  totalApprovedPaid: number;
  totalDue: number;
  latestPaidMonthKey: string | null;
  nextPaymentDueDate: string;
  partialBalancesByMonth?: Record<string, { paid: number; waived: number; remaining: number }>;
}

/**
 * Computes full multi-month subscription ledger for a trainee.
 */
export function getTraineeMonthlyLedger(
  trainee: any,
  options?: {
    courses?: any[];
    groups?: any[];
    payments?: any[];
    targetMonth?: string | null;
    referenceDate?: Date;
  }
): TraineeMonthlyLedger {
  const courses = options?.courses || [];
  const groups = options?.groups || [];
  const refDate = options?.referenceDate || new Date();
  const activeBillingMonthKey = getActiveBillingMonthKey(refDate);
  const targetKey = options?.targetMonth ? parseYearMonthKey(options.targetMonth, refDate) : null;
  const evaluationEndKey = targetKey ? targetKey : activeBillingMonthKey;
  const startMonthKey = getTraineeStartMonthKey(trainee);
  const stopCutoffMonthKey = getTraineeStopCutoffMonthKey(trainee);
  const cleanStoppedDate = trainee?.stoppedDate ? String(trainee.stoppedDate).trim().split('T')[0] : null;

  const isSuspendedOrDropped =
    !trainee ||
    trainee.status === 'suspended' ||
    trainee.status === 'dropped' ||
    trainee.status === 'inactive';
  const isUnassigned =
    !trainee ||
    !trainee.groupId ||
    trainee.groupId.trim() === '' ||
    trainee.groupId === 'unassigned';
  const isExempt = isTraineeExemptFlag(trainee);
  const isActiveBilling = !isSuspendedOrDropped && !isUnassigned && !isExempt;

  const monthlyFee = isSuspendedOrDropped || isUnassigned ? 0 : getEffectiveFee(trainee, courses, groups);
  const discountAmount = trainee ? Number(trainee.discountAmount) || 0 : 0;
  const monthlyNet = isActiveBilling ? Math.max(0, monthlyFee - discountAmount) : 0;

  const traineeGroup = trainee?.groupId && groups.length > 0 ? groups.find((g: any) => g.id === trainee.groupId) : null;
  const sessionsPerWeek = Array.isArray(traineeGroup?.days) && traineeGroup.days.length > 0 ? traineeGroup.days.length : 1;
  const firstMonthStartDate = trainee?.subscriptionStartDate || trainee?.registrationDate || trainee?.createdAt;
  const firstMonthProration = calculateProratedFirstMonthFee({
    startDate: firstMonthStartDate,
    monthlyNet,
    sessionsPerWeek
  });
  const firstMonthAmount = isActiveBilling ? firstMonthProration.chargedAmount : 0;

  // Match student's approved payments if payments list was passed
  const tId = trainee?.id;
  const tCode = trainee?.code ? String(trainee.code).trim().toLowerCase() : '';
  const allPayments = options?.payments;
  const studentPayments = Array.isArray(allPayments) && trainee
    ? allPayments.filter(
        (p: any) =>
          p &&
          p.status !== 'rejected' &&
          p.status !== 'pending' &&
          (p.traineeId === tId || (tCode && String(p.traineeCode || '').trim().toLowerCase() === tCode))
      )
    : null;

  const feeForMonthKey = (k: string) => (k === startMonthKey ? firstMonthAmount : monthlyNet);

  const paidMonthKeysSet = new Set<string>();
  const storedPaidMonthsKeys = new Set<string>();
  const storedPaidMonths = Array.isArray(trainee?.paidMonths) ? trainee.paidMonths : [];
  for (const m of storedPaidMonths) {
    extractAllYearMonthKeys(m, trainee?.lastPaymentDate || refDate).forEach((k) => storedPaidMonthsKeys.add(k));
  }

  const partialPaidByMonth: Record<string, number> = {};
  const waivedByMonth: Record<string, number> = {};
  const settledByNonPartialPayment = new Set<string>();
  const targetedByPartialDebt = new Set<string>();

  if (studentPayments) {
    const orderedPayments = [...studentPayments].sort((a: any, b: any) =>
      String(a.createdAt || a.date || '').localeCompare(String(b.createdAt || b.date || ''))
    );

    for (const p of orderedPayments) {
      const pRef = p.date || p.createdAt || refDate;
      const pKeysSet = new Set<string>();
      if (Array.isArray(p.paidMonths)) {
        for (const m of p.paidMonths) {
          extractAllYearMonthKeys(m, pRef).forEach((k) => pKeysSet.add(k));
        }
      }
      if (p.targetMonth) {
        extractAllYearMonthKeys(p.targetMonth, pRef).forEach((k) => pKeysSet.add(k));
      }
      const pKeys = Array.from(pKeysSet).sort();
      if (pKeys.length === 0) continue;

      const pAmt = Math.max(0, Number(p.amount) || 0);
      const isWaive = p.remainderAction === 'waive';
      const isCarryDebt = p.remainderAction === 'carry_debt' || (Boolean(p.isPartialPayment) && !isWaive);

      if (isWaive) {
        const waivedAmt = Math.max(0, Number(p.waivedAmount) || 0);
        let remPaid = pAmt;
        let remWaived = waivedAmt;
        pKeys.forEach((k, idx) => {
          settledByNonPartialPayment.add(k);
          const req = Math.max(0, feeForMonthKey(k) - (partialPaidByMonth[k] || 0) - (waivedByMonth[k] || 0));
          const takePaid = idx === pKeys.length - 1 ? remPaid : Math.min(remPaid, req);
          partialPaidByMonth[k] = (partialPaidByMonth[k] || 0) + takePaid;
          remPaid = Math.max(0, remPaid - takePaid);
          const takeWaive = idx === pKeys.length - 1 ? remWaived : Math.min(remWaived, Math.max(0, req - takePaid));
          waivedByMonth[k] = (waivedByMonth[k] || 0) + takeWaive;
          remWaived = Math.max(0, remWaived - takeWaive);
        });
      } else if (isCarryDebt) {
        let remPaid = pAmt;
        pKeys.forEach((k, idx) => {
          targetedByPartialDebt.add(k);
          const req = Math.max(0, feeForMonthKey(k) - (partialPaidByMonth[k] || 0) - (waivedByMonth[k] || 0));
          const takePaid = idx === pKeys.length - 1 ? remPaid : Math.min(remPaid, req > 0 ? req : remPaid);
          partialPaidByMonth[k] = (partialPaidByMonth[k] || 0) + takePaid;
          remPaid = Math.max(0, remPaid - takePaid);
        });
      } else {
        // Standard full payment settles targeted months
        for (const k of pKeys) {
          settledByNonPartialPayment.add(k);
        }
      }
    }
  }

  for (const k of settledByNonPartialPayment) {
    paidMonthKeysSet.add(k);
  }
  for (const k of storedPaidMonthsKeys) {
    if (!targetedByPartialDebt.has(k) || settledByNonPartialPayment.has(k)) {
      paidMonthKeysSet.add(k);
    }
  }
  for (const k of targetedByPartialDebt) {
    const req = feeForMonthKey(k);
    const credited = (partialPaidByMonth[k] || 0) + (waivedByMonth[k] || 0);
    if (req <= 0 || credited >= req - 0.01) {
      paidMonthKeysSet.add(k);
    }
  }

  const effectiveArrearsEnd =
    stopCutoffMonthKey && stopCutoffMonthKey < activeBillingMonthKey ? stopCutoffMonthKey : activeBillingMonthKey;
  const effectiveEvalEnd =
    stopCutoffMonthKey && stopCutoffMonthKey < evaluationEndKey ? stopCutoffMonthKey : evaluationEndKey;

  const arrearsRangeKeys =
    isActiveBilling && startMonthKey <= effectiveArrearsEnd
      ? enumerateYearMonthKeys(startMonthKey, effectiveArrearsEnd)
      : [];
  const billableMonthKeys =
    isActiveBilling && startMonthKey <= effectiveEvalEnd
      ? enumerateYearMonthKeys(startMonthKey, effectiveEvalEnd)
      : [];

  const totalApprovedPaid = studentPayments
    ? studentPayments.reduce((sum: number, p: any) => sum + (Number(p.amount) || 0), 0)
    : Number(trainee?.paidAmount || 0);

  if (isActiveBilling && paidMonthKeysSet.size === 0 && targetedByPartialDebt.size === 0 && totalApprovedPaid > 0 && monthlyNet > 0) {
    const legacyRange = billableMonthKeys.length > 0 ? billableMonthKeys : arrearsRangeKeys;
    let remainingCredit = totalApprovedPaid + 0.01;
    for (let i = 0; i < legacyRange.length; i++) {
      const mKey = legacyRange[i];
      const feeForMonth = mKey === startMonthKey ? firstMonthAmount : monthlyNet;
      if (feeForMonth > 0 && remainingCredit >= feeForMonth) {
        paidMonthKeysSet.add(mKey);
        remainingCredit -= feeForMonth;
      } else {
        break;
      }
    }
  }

  const partialBalancesByMonth: Record<string, { paid: number; waived: number; remaining: number }> = {};
  const allRelevantKeys = Array.from(
    new Set([...billableMonthKeys, ...arrearsRangeKeys, ...Object.keys(partialPaidByMonth), ...Object.keys(waivedByMonth)])
  );
  for (const k of allRelevantKeys) {
    const req = feeForMonthKey(k);
    const pAmt = partialPaidByMonth[k] || 0;
    const wAmt = waivedByMonth[k] || 0;
    const rem = paidMonthKeysSet.has(k) ? 0 : Math.max(0, req - pAmt - wAmt);
    partialBalancesByMonth[k] = { paid: pAmt, waived: wAmt, remaining: rem };
  }

  const paidMonthKeys = Array.from(paidMonthKeysSet).sort();
  const paidMonthNames = paidMonthKeys.map(formatYearMonthName);
  const unpaidMonthKeys = isActiveBilling ? billableMonthKeys.filter((k) => !paidMonthKeysSet.has(k)) : [];
  const unpaidMonthNames = unpaidMonthKeys.map(formatYearMonthName);
  const arrearsMonthKeys = isActiveBilling ? arrearsRangeKeys.filter((k) => !paidMonthKeysSet.has(k)) : [];
  const arrearsMonthNames = arrearsMonthKeys.map(formatYearMonthName);

  let totalArrears = 0;
  if (isActiveBilling && monthlyNet > 0) {
    if (arrearsMonthKeys.length > 0) {
      totalArrears = arrearsMonthKeys.reduce(
        (sum, k) => sum + (partialBalancesByMonth[k]?.remaining ?? feeForMonthKey(k)),
        0
      );
    } else if (arrearsRangeKeys.length > 0 && paidMonthKeys.length === 0 && totalApprovedPaid < firstMonthAmount) {
      totalArrears = Math.max(0, firstMonthAmount - totalApprovedPaid);
    }
  }

  let totalDue = 0;
  if (isActiveBilling && monthlyNet > 0) {
    if (unpaidMonthKeys.length > 0) {
      totalDue = unpaidMonthKeys.reduce(
        (sum, k) => sum + (partialBalancesByMonth[k]?.remaining ?? feeForMonthKey(k)),
        0
      );
    } else if (billableMonthKeys.length > 0 && paidMonthKeys.length === 0 && totalApprovedPaid < firstMonthAmount) {
      totalDue = Math.max(0, firstMonthAmount - totalApprovedPaid);
    }
  }

  const effectiveTargetKey = targetKey || activeBillingMonthKey;
  const isPaidForTargetMonth =
    !isActiveBilling ||
    startMonthKey > effectiveTargetKey ||
    (stopCutoffMonthKey !== null && effectiveTargetKey > stopCutoffMonthKey) ||
    paidMonthKeysSet.has(effectiveTargetKey);

  const latestPaidMonthKey = paidMonthKeys.length > 0 ? paidMonthKeys[paidMonthKeys.length - 1] : null;
  const nextPaymentDueDate = latestPaidMonthKey
    ? getEndOfTargetMonthIso(latestPaidMonthKey)
    : String(trainee?.nextPaymentDueDate || '').trim();

  return {
    monthlyFee,
    discountAmount,
    monthlyNet,
    isExempt,
    isActiveBilling,
    startMonthKey,
    stopCutoffMonthKey,
    stoppedDate: cleanStoppedDate,
    firstMonthProration,
    firstMonthAmount,
    activeBillingMonthKey,
    evaluationEndKey,
    billableMonthKeys,
    paidMonthKeys,
    paidMonthNames,
    unpaidMonthKeys,
    unpaidMonthNames,
    arrearsMonthKeys,
    arrearsMonthNames,
    totalArrears,
    isPaidForTargetMonth,
    totalApprovedPaid,
    totalDue,
    latestPaidMonthKey,
    nextPaymentDueDate,
    partialBalancesByMonth
  };
}

export function getEffectiveRemaining(
  trainee: any,
  courses: any[] = [],
  groups: any[] = [],
  payments?: any[]
): number {
  if (!trainee) return 0;
  const ledger = getTraineeMonthlyLedger(trainee, { courses, groups, payments });
  if (!ledger.isActiveBilling) return 0;
  return ledger.totalArrears;
}

/**
 * Checks if a trainee has unpaid months/arrears up to the active billing cycle.
 */
export function isTraineeUnpaid(
  trainee: any,
  courses: any[] = [],
  groups: any[] = [],
  payments?: any[]
): boolean {
  if (!trainee) return false;
  const remaining = getEffectiveRemaining(trainee, courses, groups, payments);
  return remaining > 0;
}

/**
 * Gets formatted payment status metadata for a trainee.
 * Overdue past months are ALWAYS displayed clearly even outside days 25-5.
 */
export function getTraineePaymentStatusInfo(
  trainee: any,
  isStudentView = false,
  date = new Date(),
  payments?: any[]
): TraineePaymentInfo {
  const inWindow = isPaymentReminderWindow(date);

  if (!trainee) {
    return {
      isUnpaid: false,
      isExempt: false,
      remainingAmount: 0,
      isReminderWindow: inWindow,
      statusLabel: 'غير محدد',
      shortLabel: 'غير محدد',
      statusBadgeClass: 'bg-slate-100 text-slate-800 border-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
    };
  }

  // 1. Suspended Trainee (متوقف)
  if (trainee.status === 'suspended') {
    return {
      isUnpaid: false,
      isExempt: false,
      remainingAmount: 0,
      isReminderWindow: false,
      statusLabel: 'متوقف (بدون مستحقات مالية) ⏸️',
      shortLabel: 'متوقف ⏸️',
      statusBadgeClass: 'bg-slate-100 text-slate-800 border-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700 font-bold shadow-xs'
    };
  }

  // 2. Dropped Trainee (منسحب)
  if (trainee.status === 'dropped') {
    return {
      isUnpaid: false,
      isExempt: false,
      remainingAmount: 0,
      isReminderWindow: false,
      statusLabel: 'منسحب (بدون مستحقات) 🚫',
      shortLabel: 'منسحب 🚫',
      statusBadgeClass: 'bg-stone-100 text-stone-800 border-stone-300 dark:bg-stone-800 dark:text-stone-300 dark:border-stone-700 font-bold shadow-xs'
    };
  }

  // 3. Unassigned to Group (غير مسكن بمجموعة)
  if (!trainee.groupId || trainee.groupId.trim() === '' || trainee.groupId === 'unassigned') {
    return {
      isUnpaid: false,
      isExempt: false,
      remainingAmount: 0,
      isReminderWindow: false,
      statusLabel: 'غير مسكن بمجموعة (بدون مستحقات) ⏳',
      shortLabel: 'غير مسكن ⏳',
      statusBadgeClass: 'bg-amber-50 text-amber-900 border-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-700 font-bold shadow-xs'
    };
  }

  const ledger = getTraineeMonthlyLedger(trainee, { payments, referenceDate: date });

  if (ledger.isExempt) {
    return {
      isUnpaid: false,
      isExempt: true,
      remainingAmount: 0,
      isReminderWindow: inWindow,
      statusLabel: 'معفى من المصروفات 🎓',
      shortLabel: 'معفى 🎓',
      statusBadgeClass: 'bg-purple-100 text-purple-900 border-purple-300 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-500/40 shadow-xs'
    };
  }

  const remaining = ledger.totalArrears;
  const pastCalendarKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
  const hasPastOverdueMonths = ledger.arrearsMonthKeys.some((k) => k < pastCalendarKey) || (ledger.arrearsMonthKeys.length > 0 && date.getDate() > 5);

  if (remaining > 0) {
    const shortMonthsList = ledger.arrearsMonthKeys.map(formatShortArabicMonthName).join(' + ');
    const monthsSuffix = shortMonthsList ? `عن: ${shortMonthsList} — ` : '';

    if (hasPastOverdueMonths || ledger.arrearsMonthKeys.length > 1) {
      return {
        isUnpaid: true,
        isExempt: false,
        remainingAmount: remaining,
        isReminderWindow: true,
        unpaidMonthKeys: ledger.arrearsMonthKeys,
        unpaidMonthNames: ledger.arrearsMonthNames,
        paidMonthKeys: ledger.paidMonthKeys,
        nextPaymentDueDate: ledger.nextPaymentDueDate,
        statusLabel: isStudentView
          ? `مستحق السداد (${monthsSuffix}${remaining} ج.م) 🔴`
          : `متأخر سداد (${monthsSuffix}متبقي ${remaining} ج.م) 🔴`,
        shortLabel: ledger.arrearsMonthKeys.length > 1 ? `متأخر (${ledger.arrearsMonthKeys.length} شهور) 🔴` : 'متأخر السداد 🔴',
        statusBadgeClass: 'bg-rose-100 text-rose-900 border-rose-300 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-500/60 animate-pulse font-bold shadow-md shadow-rose-950/10'
      };
    }

    if (inWindow) {
      return {
        isUnpaid: true,
        isExempt: false,
        remainingAmount: remaining,
        isReminderWindow: true,
        unpaidMonthKeys: ledger.arrearsMonthKeys,
        unpaidMonthNames: ledger.arrearsMonthNames,
        paidMonthKeys: ledger.paidMonthKeys,
        nextPaymentDueDate: ledger.nextPaymentDueDate,
        statusLabel: `غير مسدد الاشتراك (${monthsSuffix}متبقي ${remaining} ج.م) 🚨`,
        shortLabel: 'غير مسدد 🚨',
        statusBadgeClass: 'bg-rose-100 text-rose-900 border-rose-300 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-500/60 animate-pulse font-bold shadow-md shadow-rose-950/10'
      };
    }

    return {
      isUnpaid: true,
      isExempt: false,
      remainingAmount: remaining,
      isReminderWindow: false,
      unpaidMonthKeys: ledger.arrearsMonthKeys,
      unpaidMonthNames: ledger.arrearsMonthNames,
      paidMonthKeys: ledger.paidMonthKeys,
      nextPaymentDueDate: ledger.nextPaymentDueDate,
      statusLabel: `مستحق السداد (${monthsSuffix}متبقي ${remaining} ج.م) ⚠️`,
      shortLabel: 'غير مسدد ⚠️',
      statusBadgeClass: 'bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-500/40 font-bold shadow-xs'
    };
  }

  let paidUntilShort = '';
  if (ledger.nextPaymentDueDate) {
    const p = ledger.nextPaymentDueDate.split('-');
    if (p.length === 3) {
      paidUntilShort = ` (حتى ${Number(p[2])}/${Number(p[1])}/${p[0]})`;
    }
  }

  return {
    isUnpaid: false,
    isExempt: false,
    remainingAmount: 0,
    isReminderWindow: inWindow,
    unpaidMonthKeys: [],
    unpaidMonthNames: [],
    paidMonthKeys: ledger.paidMonthKeys,
    nextPaymentDueDate: ledger.nextPaymentDueDate,
    statusLabel: `مسدد الاشتراك بالكامل${paidUntilShort} ✅`,
    shortLabel: 'مسدد بالكامل ✅',
    statusBadgeClass: 'bg-emerald-100 text-emerald-900 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-500/40 shadow-xs'
  };
}

/**
 * Cleans an Egyptian phone number to standard local format (e.g. 01001500686)
 */
export function cleanEgyptianPhoneNumber(phone: string): string {
  if (!phone) return '01001500686';
  let cleaned = phone.replace(/[^\d+]/g, '');
  if (cleaned.startsWith('+20')) {
    cleaned = '0' + cleaned.substring(3);
  } else if (cleaned.startsWith('20')) {
    cleaned = '0' + cleaned.substring(2);
  }
  return cleaned;
}

export function getVodafoneCashUssdCode(walletNumber: string, amount?: number): string {
  const cleanNumber = cleanEgyptianPhoneNumber(walletNumber);
  const amt = amount && amount > 0 ? Math.round(amount) : null;
  if (amt) {
    return `*9*7*${cleanNumber}*${amt}#`;
  }
  return `*9*7*${cleanNumber}#`;
}

export function getVodafoneCashTelUri(walletNumber: string, amount?: number): string {
  const cleanNumber = cleanEgyptianPhoneNumber(walletNumber);
  const amt = amount && amount > 0 ? Math.round(amount) : null;
  if (amt) {
    return `tel:*9*7*${cleanNumber}*${amt}%23`;
  }
  return `tel:*9*7*${cleanNumber}%23`;
}

export function executeVodafoneCashPayment(walletNumber: string, amount?: number): void {
  const telUri = getVodafoneCashTelUri(walletNumber, amount);
  window.location.href = telUri;
}

export function getInstaPayDeepLinks(ipaAddress: string, amount?: number) {
  const cleanIpa = ipaAddress?.trim() || 'm_bkeet@instapay';
  const amt = amount && amount > 0 ? Math.round(amount) : undefined;

  return {
    ipa: cleanIpa,
    appUri: `instapay://pay?ipa=${encodeURIComponent(cleanIpa)}${amt ? `&amount=${amt}` : ''}`,
    webUri: `https://ipn.eg/pay?ipa=${encodeURIComponent(cleanIpa)}${amt ? `&amount=${amt}` : ''}`,
    directWebUri: `https://instapay.eg`,
    upiUri: `upi://pay?pa=${encodeURIComponent(cleanIpa)}&pn=ElNajahCenter${amt ? `&am=${amt}` : ''}`
  };
}

export async function executeInstaPayPayment(
  ipaAddress: string,
  amount?: number,
  studentName?: string
): Promise<{ success: boolean; copiedText: string }> {
  const cleanIpa = ipaAddress?.trim() || 'm_bkeet@instapay';
  const amt = amount && amount > 0 ? Math.round(amount) : undefined;

  let copiedText = `عنوان انستا باي: ${cleanIpa}`;
  if (amt) {
    copiedText += `\nالمبلغ المطلوب: ${amt} ج.م`;
  }
  if (studentName) {
    copiedText += `\nاسم الطالب: ${studentName}`;
  }

  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(cleanIpa);
    }
  } catch (err) {
    console.warn('Clipboard write failed:', err);
  }

  const deepLinks = getInstaPayDeepLinks(cleanIpa, amt);

  setTimeout(() => {
    window.location.href = deepLinks.appUri;
  }, 100);

  setTimeout(() => {
    window.open(deepLinks.webUri, '_blank');
  }, 1200);

  return { success: true, copiedText };
}

export function getPaymentReceiptWhatsAppUrl(
  adminPhone: string,
  studentName: string,
  amount: number,
  methodLabel: string
): string {
  const cleanPhone = cleanEgyptianPhoneNumber(adminPhone || '01001500686');
  let waNumber = cleanPhone;
  if (waNumber.startsWith('0')) {
    waNumber = '20' + waNumber.substring(1);
  }

  const text = `السلام عليكم إدارة المركز،
تم تحويل مبلغ (${amount || 0} ج.م) لصالح الطالب: (${studentName || 'الطالب'})
طريقة السداد: (${methodLabel})
مرفق إشعار/صورة التحويل لتأكيد واعتماد القيد في السجل المالي. وشكراً!`;

  return `https://wa.me/${waNumber}?text=${encodeURIComponent(text)}`;
}

/**
 * Formats a date string (ISO or YYYY-MM-DD) into an Arabic date with the full day name of the week.
 */
export function formatArabicDateWithDay(val?: string | null): string {
  if (!val) return 'غير محدد';
  try {
    const cleanStr = String(val).trim().split('T')[0];
    const match = cleanStr.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    const dateObj = match
      ? new Date(parseInt(match[1], 10), parseInt(match[2], 10) - 1, parseInt(match[3], 10))
      : new Date(val);

    if (isNaN(dateObj.getTime())) return String(val);

    const dayNames = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
    const monthNames = [
      'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
      'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'
    ];

    const dayName = dayNames[dateObj.getDay()];
    const day = dateObj.getDate();
    const month = monthNames[dateObj.getMonth()];
    const year = dateObj.getFullYear();
    const dd = String(day).padStart(2, '0');
    const mm = String(dateObj.getMonth() + 1).padStart(2, '0');

    return `${dayName}، ${day} ${month} ${year} (${dd}/${mm}/${year})`;
  } catch {
    return String(val);
  }
}

/**
 * Dynamic multi-month dues calculation for any target month & year across 2026, 2027+.
 */
export function getTraineeAccurateDues(
  trainee: any,
  targetMonth?: string | null,
  referenceDate: Date = new Date(),
  payments?: any[]
) {
  const effectiveTarget = targetMonth || getActiveBillingMonthLabel(referenceDate);
  if (!trainee || isTraineeExemptFlag(trainee)) {
    return {
      isExempt: Boolean(trainee && isTraineeExemptFlag(trainee)),
      isJoinedLater: false,
      startMonthKey: ACADEMIC_MIN_MONTH_KEY,
      dueThisTargetMonth: 0,
      totalDebt: 0,
      unpaidMonths: [] as string[],
      unpaidMonthKeys: [] as string[],
      paidMonthKeys: [] as string[],
      monthlyNet: 0,
      reasonLabel: trainee && isTraineeExemptFlag(trainee) ? 'معفى رسمياً من الرسوم' : ''
    };
  }

  const isSuspendedOrDropped = trainee.status === 'suspended' || trainee.status === 'dropped' || trainee.status === 'inactive';
  const isUnassigned = !trainee.groupId || trainee.groupId.trim() === '' || trainee.groupId === 'unassigned' || !trainee.courseId || trainee.courseId.trim() === '';
  if (isSuspendedOrDropped || isUnassigned) {
    return {
      isExempt: false,
      isJoinedLater: false,
      startMonthKey: ACADEMIC_MIN_MONTH_KEY,
      dueThisTargetMonth: 0,
      totalDebt: 0,
      unpaidMonths: [] as string[],
      unpaidMonthKeys: [] as string[],
      paidMonthKeys: [] as string[],
      monthlyNet: 0,
      reasonLabel: isSuspendedOrDropped ? 'متوقف أو منسحب (بدون مستحقات)' : 'غير مسكن بمجموعة (بدون مستحقات)'
    };
  }

  const targetKey = parseYearMonthKey(effectiveTarget, referenceDate) || getActiveBillingMonthKey(referenceDate);
  const ledger = getTraineeMonthlyLedger(trainee, {
    payments,
    targetMonth: effectiveTarget,
    referenceDate
  });

  if (ledger.startMonthKey > targetKey) {
    return {
      isExempt: false,
      isJoinedLater: true,
      startMonthKey: ledger.startMonthKey,
      dueThisTargetMonth: 0,
      totalDebt: 0,
      unpaidMonths: [] as string[],
      unpaidMonthKeys: [] as string[],
      paidMonthKeys: ledger.paidMonthKeys,
      monthlyNet: ledger.monthlyNet,
      reasonLabel: `التحق لاحقاً في (${formatYearMonthName(ledger.startMonthKey)}) - غير ملزم بـ ${formatYearMonthName(targetKey)}`
    };
  }

  const unpaidMonths = ledger.unpaidMonthNames;
  const totalDebt = ledger.totalDue;
  const dueThisTargetMonth = ledger.isPaidForTargetMonth ? 0 : ledger.monthlyNet;
  const shortMonths = ledger.unpaidMonthKeys.map(formatShortArabicMonthName).join(' + ');

  let reasonLabel = '';
  if (unpaidMonths.length === 0) {
    reasonLabel = `تم سداد جميع الشهور حتى ${formatYearMonthName(targetKey)} بالكامل ✅`;
  } else if (unpaidMonths.length === 1) {
    reasonLabel = `مستحق سداد ${unpaidMonths[0]} (${totalDebt} ج.م) ⏳`;
  } else {
    reasonLabel = `مستحق عن (${shortMonths}) إجمالي ${totalDebt} ج.م ⏳`;
  }

  return {
    isExempt: false,
    isJoinedLater: false,
    startMonthKey: ledger.startMonthKey,
    dueThisTargetMonth,
    totalDebt,
    unpaidMonths,
    unpaidMonthKeys: ledger.unpaidMonthKeys,
    paidMonthKeys: ledger.paidMonthKeys,
    monthlyNet: ledger.monthlyNet,
    reasonLabel
  };
}
