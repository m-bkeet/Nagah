function normalizeArabicDigits(val: string): string {
  return String(val || '')
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)));
}

const MONTH_KEYWORDS: Array<[string, number]> = [
  ['يناير', 1],
  ['january', 1],
  ['jan', 1],
  ['فبراير', 2],
  ['february', 2],
  ['feb', 2],
  ['مارس', 3],
  ['march', 3],
  ['mar', 3],
  ['أبريل', 4],
  ['ابريل', 4],
  ['إبريل', 4],
  ['april', 4],
  ['apr', 4],
  ['مايو', 5],
  ['may', 5],
  ['يونيو', 6],
  ['يونيه', 6],
  ['june', 6],
  ['jun', 6],
  ['يوليو', 7],
  ['يوليه', 7],
  ['july', 7],
  ['jul', 7],
  ['أغسطس', 8],
  ['اغسطس', 8],
  ['august', 8],
  ['aug', 8],
  ['سبتمبر', 9],
  ['september', 9],
  ['sep', 9],
  ['sept', 9],
  ['أكتوبر', 10],
  ['اكتوبر', 10],
  ['october', 10],
  ['oct', 10],
  ['نوفمبر', 11],
  ['november', 11],
  ['nov', 11],
  ['ديسمبر', 12],
  ['december', 12],
  ['dec', 12]
];

const ARABIC_MONTH_NAMES: Record<number, string> = {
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

const ACADEMIC_MIN_MONTH_KEY = '2026-09';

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
  // Example: in Nov/Dec 2026 paying for Jan/Feb/Mar without an explicit year means Jan/Feb/Mar 2027
  if (refMonth >= 11 && monthNum <= 3) {
    return refYear + 1;
  }
  return refYear;
}

/**
 * Parses a single segment (e.g. "نوفمبر 2026", "2026-10", "ديسمبر 2026") into sorted unique YYYY-MM keys.
 */
function parseSegmentYearMonthKeys(
  rawSegment: string,
  fallbackDate: Date,
  explicitStringYear?: number
): string[] {
  const str = normalizeArabicDigits(rawSegment).trim();
  if (!str) return [];
  const lower = str.toLowerCase();
  const found: string[] = [];

  // 1. Explicit YYYY-MM or YYYY/MM
  const isoRegex = /\b(20\d{2})[-/](\d{1,2})\b/g;
  let isoMatch: RegExpExecArray | null;
  while ((isoMatch = isoRegex.exec(str)) !== null) {
    const y = Number(isoMatch[1]);
    const m = Number(isoMatch[2]);
    if (m >= 1 && m <= 12) {
      found.push(`${y}-${String(m).padStart(2, '0')}`);
    }
  }

  // 2. Explicit MM/YYYY
  const slashRegex = /\b(\d{1,2})\/(20\d{2})\b/g;
  let slashMatch: RegExpExecArray | null;
  while ((slashMatch = slashRegex.exec(str)) !== null) {
    const m = Number(slashMatch[1]);
    const y = Number(slashMatch[2]);
    if (m >= 1 && m <= 12) {
      found.push(`${y}-${String(m).padStart(2, '0')}`);
    }
  }

  const segYearMatch = str.match(/\b(20\d{2})\b/);
  const segExplicitYear = segYearMatch ? Number(segYearMatch[1]) : explicitStringYear;

  // 3. Arabic / English month names (check keyword followed by optional year first)
  for (const [kw, mNum] of MONTH_KEYWORDS) {
    if (lower.includes(kw)) {
      // Check if an explicit year immediately follows or precedes this keyword within the segment
      const escapedKw = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const nearYearRegex = new RegExp(`(?:${escapedKw}[^0-9\\n]{0,8}(20\\d{2})|(20\\d{2})[^\\n]{0,8}${escapedKw})`, 'i');
      const nearMatch = lower.match(nearYearRegex);
      const y = nearMatch
        ? Number(nearMatch[1] || nearMatch[2])
        : (segExplicitYear ?? inferYearForMonthWithoutYear(mNum, fallbackDate));
      found.push(`${y}-${String(mNum).padStart(2, '0')}`);
    }
  }

  // 4. Numeric mentions like "شهر 2" or "شهر 11"
  const shahrRegex = /شهر\s*(\d{1,2})/g;
  let shahrMatch: RegExpExecArray | null;
  while ((shahrMatch = shahrRegex.exec(str)) !== null) {
    const m = Number(shahrMatch[1]);
    if (m >= 1 && m <= 12) {
      const y = segExplicitYear ?? inferYearForMonthWithoutYear(m, fallbackDate);
      found.push(`${y}-${String(m).padStart(2, '0')}`);
    }
  }

  return Array.from(new Set(found)).sort();
}

export function extractAllYearMonthKeys(
  input?: string | string[] | null,
  fallbackDateInput?: Date | string | null
): string[] {
  const fallbackDate = safeValidDate(fallbackDateInput);
  const candidates = Array.isArray(input) ? input : (input ? [input] : []);
  const allKeys = new Set<string>();

  for (const cand of candidates) {
    if (!cand) continue;
    const raw = normalizeArabicDigits(String(cand)).trim();
    if (!raw) continue;

    // Look for a trailing or shared year across the whole candidate (e.g. "أكتوبر + نوفمبر 2026")
    const yearsInRaw = Array.from(raw.matchAll(/\b(20\d{2})\b/g)).map(m => Number(m[1]));
    const sharedExplicitYear = yearsInRaw.length === 1 ? yearsInRaw[0] : undefined;

    // Split multi-month composite strings ("ديسمبر 2026 + يناير 2027", "أكتوبر، نوفمبر 2026")
    const segments = raw.split(/[+,،&|\n]+/).map(s => s.trim()).filter(Boolean);
    if (segments.length > 1) {
      for (const seg of segments) {
        const segKeys = parseSegmentYearMonthKeys(seg, fallbackDate, sharedExplicitYear);
        segKeys.forEach(k => allKeys.add(k));
      }
    } else {
      const segKeys = parseSegmentYearMonthKeys(raw, fallbackDate, sharedExplicitYear);
      segKeys.forEach(k => allKeys.add(k));
    }
  }

  return Array.from(allKeys).sort();
}

export function extractLatestYearMonthKey(
  targetMonth?: string | null,
  paidMonths?: string[] | null,
  fallbackDateInput?: Date | string | null
): string | null {
  const fallbackDate = safeValidDate(fallbackDateInput);
  const keys = extractAllYearMonthKeys(
    [
      ...(Array.isArray(paidMonths) ? paidMonths : []),
      ...(targetMonth ? [targetMonth] : [])
    ],
    fallbackDate
  );
  if (keys.length === 0) return null;
  return keys[keys.length - 1];
}

export function formatYearMonthNameServer(key?: string | null): string {
  if (!key) return '';
  const clean = String(key).trim();
  const match = clean.match(/^(\d{4})-(\d{2})$/);
  if (!match) return clean;
  const year = match[1];
  const monthNum = Number(match[2]);
  return `${ARABIC_MONTH_NAMES[monthNum] || match[2]} ${year}`;
}

export function getActiveBillingMonthKey(referenceDateInput?: Date | string | null): string {
  const d = safeValidDate(referenceDateInput);
  let y = d.getFullYear();
  let m = d.getMonth() + 1;
  // Rule: Day 25 of month M opens month M for billing (before day 25, latest open month is M - 1)
  if (d.getDate() < 25) {
    m -= 1;
    if (m < 1) {
      m = 12;
      y -= 1;
    }
  }
  const activeKey = `${y}-${String(m).padStart(2, '0')}`;
  return activeKey < ACADEMIC_MIN_MONTH_KEY ? ACADEMIC_MIN_MONTH_KEY : activeKey;
}

export function calculateProratedFirstMonthFeeServer(params: {
  startDate?: string | null;
  monthlyNet: number;
  sessionsPerWeek?: number;
}): {
  isProrated: boolean;
  chargedAmount: number;
  attendedLectures: number;
  totalLectures: number;
} {
  const fullNet = Math.max(0, Number(params.monthlyNet) || 0);
  const perWeek = Math.max(1, Number(params.sessionsPerWeek) || 1);
  const totalLectures = perWeek >= 2 ? 8 : 4;
  const raw = String(params.startDate || '').trim().split('T')[0];
  const m = raw.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (!m || fullNet <= 0) {
    return { isProrated: false, chargedAmount: fullNet, attendedLectures: totalLectures, totalLectures };
  }
  const year = Number(m[1]);
  const month = Number(m[2]);
  const startDay = Number(m[3]);
  if (startDay <= 5 || startDay >= 25) {
    return { isProrated: false, chargedAmount: fullNet, attendedLectures: totalLectures, totalLectures };
  }
  const daysInMonth = new Date(year, month, 0).getDate();
  const remainingDays = Math.max(1, daysInMonth - startDay + 1);
  const attendedLectures = Math.max(1, Math.min(totalLectures, Math.round((remainingDays / Math.max(1, daysInMonth)) * totalLectures)));
  if (attendedLectures >= totalLectures) {
    return { isProrated: false, chargedAmount: fullNet, attendedLectures: totalLectures, totalLectures };
  }
  const lecturePrice = Math.round(fullNet / totalLectures);
  const chargedAmount = Math.max(lecturePrice, Math.round((fullNet / totalLectures) * attendedLectures));
  return { isProrated: true, chargedAmount, attendedLectures, totalLectures };
}

export function getTraineeStopCutoffMonthKeyServer(trainee: any): string | null {
  const raw = String(trainee?.stoppedDate || '').trim().split('T')[0];
  if (!raw || !/^\d{4}-\d{1,2}-\d{1,2}$/.test(raw)) return null;
  const d = safeValidDate(raw);
  let y = d.getFullYear();
  let m = d.getMonth() + 1;
  if (d.getDate() < 25) {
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

export function getMonthEndDateFromKey(yearMonthKey: string): string {
  const [yStr, mStr] = yearMonthKey.split('-');
  const year = Number(yStr);
  const month = Number(mStr);
  if (!Number.isFinite(year) || !Number.isFinite(month) || month < 1 || month > 12) {
    const now = new Date();
    const last = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(last).padStart(2, '0')}`;
  }
  const lastDay = new Date(year, month, 0).getDate();
  return `${year}-${String(month).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
}

export function resolvePaymentNextDueDate(
  targetMonth?: string | null,
  paidMonths?: string[] | null,
  explicitNextDueDate?: string | null,
  fallbackDateInput?: Date | string | null
): string {
  const fallbackDate = safeValidDate(fallbackDateInput);
  const targetKey = extractLatestYearMonthKey(targetMonth, paidMonths, fallbackDate);

  if (targetKey) {
    return getMonthEndDateFromKey(targetKey);
  }

  const cleanExplicit = explicitNextDueDate ? String(explicitNextDueDate).trim().split('T')[0] : '';
  if (cleanExplicit && /^\d{4}-\d{2}-\d{2}$/.test(cleanExplicit)) {
    return cleanExplicit;
  }

  const y = fallbackDate.getFullYear();
  const m = fallbackDate.getMonth() + 1;
  const lastDay = new Date(y, m, 0).getDate();
  return `${y}-${String(m).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
}

export function getTraineeStartMonthKeyServer(trainee: any): string {
  if (!trainee) return ACADEMIC_MIN_MONTH_KEY;
  const rawDate =
    trainee.subscriptionStartDate ||
    trainee.registrationDate ||
    trainee.enrollmentDate ||
    trainee.joinDate;
  const dateKeys = extractAllYearMonthKeys(rawDate ? String(rawDate) : '');
  const validDateKey = dateKeys[0] && dateKeys[0] >= '2025-01' ? dateKeys[0] : null;

  let explicitKey: string | null = null;
  if (trainee.startBillingMonth) {
    const explicitKeys = extractAllYearMonthKeys(trainee.startBillingMonth);
    if (explicitKeys.length > 0) {
      explicitKey = explicitKeys[0] < '2025-01' ? ACADEMIC_MIN_MONTH_KEY : explicitKeys[0];
    }
  }

  if (explicitKey && validDateKey) {
    return validDateKey > explicitKey ? validDateKey : explicitKey;
  }
  if (explicitKey) return explicitKey;
  if (validDateKey) return validDateKey;

  const createdKeys = extractAllYearMonthKeys(trainee.createdAt ? String(trainee.createdAt) : '');
  const createdParsed = createdKeys[0] || ACADEMIC_MIN_MONTH_KEY;
  return createdParsed < '2025-01' ? ACADEMIC_MIN_MONTH_KEY : createdParsed;
}

export interface TraineeMonthlyLedgerResult {
  monthlyFee: number;
  discountAmount: number;
  monthlyNet: number;
  isExempt: boolean;
  isActiveBilling: boolean;
  startMonthKey: string;
  stopCutoffMonthKey: string | null;
  firstMonthAmount: number;
  activeBillingMonthKey: string;
  billableMonthKeys: string[];
  paidMonthKeys: string[];
  paidMonthNames: string[];
  unpaidMonthKeys: string[];
  unpaidMonthNames: string[];
  totalApprovedPaid: number;
  totalDue: number;
  latestPaidMonthKey: string | null;
  nextPaymentDueDate: string;
}

export function computeTraineeMonthlyLedgerServer(
  trainee: any,
  courses: any[] = [],
  groups: any[] = [],
  traineePayments?: any[] | null,
  referenceDateInput?: Date | string | null
): TraineeMonthlyLedgerResult {
  const refDate = safeValidDate(referenceDateInput);
  const activeBillingMonthKey = getActiveBillingMonthKey(refDate);
  const startMonthKey = getTraineeStartMonthKeyServer(trainee);
  const stopCutoffMonthKey = getTraineeStopCutoffMonthKeyServer(trainee);

  const isSuspendedOrDropped =
    !trainee ||
    trainee.status === 'suspended' ||
    trainee.status === 'dropped' ||
    trainee.status === 'inactive';
  const isUnassigned =
    !trainee ||
    !trainee.groupId ||
    String(trainee.groupId).trim() === '' ||
    trainee.groupId === 'unassigned';

  const isExempt = Boolean(
    trainee &&
      (trainee.isExempt === true ||
        String(trainee.isExempt) === 'true' ||
        Boolean(trainee.exemptReason) ||
        /إعفاء|معفى|معفي|أبناء|منحة|مالك|إداري|مجاني/i.test(trainee.notes || ''))
  );

  let fee = 0;
  let matchedGroup: any = null;
  if (trainee && trainee.groupId && groups.length > 0) {
    matchedGroup = groups.find((g: any) => g.id === trainee.groupId) || null;
  }
  if (trainee && !isSuspendedOrDropped && !isUnassigned) {
    if (trainee.feeAmount && Number(trainee.feeAmount) > 0) {
      fee = Number(trainee.feeAmount);
    } else if (matchedGroup && matchedGroup.feeAmount !== undefined && Number(matchedGroup.feeAmount) > 0) {
      fee = Number(matchedGroup.feeAmount);
    }
    if (fee <= 0 && trainee.courseId && courses.length > 0) {
      const crs = courses.find((c: any) => c.id === trainee.courseId);
      if (crs && (crs.feeAmount || crs.price)) {
        fee = Number(crs.feeAmount || crs.price);
      }
    }
    if (fee <= 0) {
      fee = Number(trainee.feeAmount) || 0;
    }
  }

  const discountAmount = trainee ? Number(trainee.discountAmount) || 0 : 0;
  const monthlyNet =
    isSuspendedOrDropped || isUnassigned || isExempt ? 0 : Math.max(0, fee - discountAmount);
  const isActiveBilling = !isSuspendedOrDropped && !isUnassigned && !isExempt;

  const sessionsPerWeek =
    Array.isArray(matchedGroup?.days) && matchedGroup.days.length > 0 ? matchedGroup.days.length : 1;
  const proration = calculateProratedFirstMonthFeeServer({
    startDate: trainee?.subscriptionStartDate || trainee?.registrationDate || trainee?.createdAt,
    monthlyNet,
    sessionsPerWeek
  });
  const firstMonthAmount = isActiveBilling ? proration.chargedAmount : 0;

  // Collect all approved/valid payments for this trainee if provided
  const validPayments = Array.isArray(traineePayments)
    ? traineePayments.filter((p: any) => p && p.status !== 'rejected' && p.status !== 'pending')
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

  if (validPayments) {
    const orderedPayments = [...validPayments].sort((a: any, b: any) =>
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

  const effectiveEndKey =
    stopCutoffMonthKey && stopCutoffMonthKey < activeBillingMonthKey ? stopCutoffMonthKey : activeBillingMonthKey;

  const billableMonthKeys =
    isActiveBilling && startMonthKey <= effectiveEndKey
      ? enumerateYearMonthKeys(startMonthKey, effectiveEndKey)
      : [];

  const totalApprovedPaid = validPayments
    ? validPayments.reduce((sum: number, p: any) => sum + (Number(p.amount) || 0), 0)
    : Number(trainee?.paidAmount || 0);

  // Legacy safeguard: if no paidMonths recorded at all yet paidAmount exists, credit covered months from start
  if (isActiveBilling && paidMonthKeysSet.size === 0 && targetedByPartialDebt.size === 0 && totalApprovedPaid > 0 && monthlyNet > 0) {
    let remainingCredit = totalApprovedPaid + 0.01;
    for (let i = 0; i < billableMonthKeys.length; i++) {
      const mKey = billableMonthKeys[i];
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
    new Set([...billableMonthKeys, ...Object.keys(partialPaidByMonth), ...Object.keys(waivedByMonth)])
  );
  for (const k of allRelevantKeys) {
    const req = feeForMonthKey(k);
    const pAmt = partialPaidByMonth[k] || 0;
    const wAmt = waivedByMonth[k] || 0;
    const rem = paidMonthKeysSet.has(k) ? 0 : Math.max(0, req - pAmt - wAmt);
    partialBalancesByMonth[k] = { paid: pAmt, waived: wAmt, remaining: rem };
  }

  const paidMonthKeys = Array.from(paidMonthKeysSet).sort();
  const paidMonthNames = paidMonthKeys.map(formatYearMonthNameServer);
  const unpaidMonthKeys = isActiveBilling
    ? billableMonthKeys.filter((k) => !paidMonthKeysSet.has(k))
    : [];
  const unpaidMonthNames = unpaidMonthKeys.map(formatYearMonthNameServer);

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

  const latestPaidMonthKey = paidMonthKeys.length > 0 ? paidMonthKeys[paidMonthKeys.length - 1] : null;
  const nextPaymentDueDate = latestPaidMonthKey
    ? getMonthEndDateFromKey(latestPaidMonthKey)
    : String(trainee?.nextPaymentDueDate || '').trim();

  return {
    monthlyFee: fee,
    discountAmount,
    monthlyNet,
    isExempt,
    isActiveBilling,
    startMonthKey,
    stopCutoffMonthKey,
    firstMonthAmount,
    activeBillingMonthKey,
    billableMonthKeys,
    paidMonthKeys,
    paidMonthNames,
    unpaidMonthKeys,
    unpaidMonthNames,
    totalApprovedPaid,
    totalDue,
    latestPaidMonthKey,
    nextPaymentDueDate,
    partialBalancesByMonth
  };
}
