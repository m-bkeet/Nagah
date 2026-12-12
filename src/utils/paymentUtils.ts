/**
 * Payment Reminder & Subscription Helpers for Course Subscriptions.
 * Rule: Payment reminder window is active from Day 28 of each month until Day 5 of the next month (inclusive).
 */

export interface TraineePaymentInfo {
  isUnpaid: boolean;
  isExempt: boolean;
  remainingAmount: number;
  isReminderWindow: boolean;
  statusLabel: string;
  shortLabel: string;
  statusBadgeClass: string;
}

/**
 * Checks if current date falls within the monthly payment reminder window (from day 25 of current month to day 5 of next month).
 */
export function isPaymentReminderWindow(date = new Date()): boolean {
  const day = date.getDate();
  return day >= 25 || day <= 5;
}

export function getEffectiveFee(trainee: any, courses: any[] = [], groups: any[] = []): number {
  if (!trainee) return 0;
  const isSuspendedOrDropped = trainee.status === 'suspended' || trainee.status === 'dropped';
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
  
  // Rule: Suspended, dropped, or unassigned students have 0 dues/expected revenue
  const isSuspendedOrDropped = trainee.status === 'suspended' || trainee.status === 'dropped';
  const isUnassigned = !trainee.groupId || trainee.groupId.trim() === '' || trainee.groupId === 'unassigned';
  if (isSuspendedOrDropped || isUnassigned) {
    return 0;
  }

  const isExempt = Boolean(
    trainee.isExempt === true || 
    String(trainee.isExempt) === 'true' || 
    Boolean(trainee.exemptReason) || 
    /إعفاء|معفى|معفي|أبناء|منحة|مالك|إداري|مجاني/i.test(trainee.notes || '')
  );
  if (isExempt) return 0;
  const fee = getEffectiveFee(trainee, courses, groups);
  const discount = Number(trainee.discountAmount) || 0;
  return Math.max(0, fee - discount);
}

export function getEffectiveRemaining(trainee: any, courses: any[] = [], groups: any[] = []): number {
  if (!trainee) return 0;

  // Rule: Suspended, dropped, or unassigned students have 0 remaining debt
  const isSuspendedOrDropped = trainee.status === 'suspended' || trainee.status === 'dropped';
  const isUnassigned = !trainee.groupId || trainee.groupId.trim() === '' || trainee.groupId === 'unassigned';
  if (isSuspendedOrDropped || isUnassigned) {
    return 0;
  }

  const isExempt = Boolean(
    trainee.isExempt === true || 
    String(trainee.isExempt) === 'true' || 
    Boolean(trainee.exemptReason) || 
    /إعفاء|معفى|معفي|أبناء|منحة|مالك|إداري|مجاني/i.test(trainee.notes || '')
  );
  if (isExempt) return 0;
  const net = getEffectiveNetAmount(trainee, courses, groups);
  const paid = Number(trainee.paidAmount) || 0;
  return Math.max(0, net - paid);
}

/**
 * Checks if a trainee has an unpaid remaining amount for their subscription.
 */
export function isTraineeUnpaid(trainee: any, courses: any[] = [], groups: any[] = []): boolean {
  if (!trainee) return false;

  // Suspended, dropped, or unassigned trainees are not billed for dues
  const isSuspendedOrDropped = trainee.status === 'suspended' || trainee.status === 'dropped';
  const isUnassigned = !trainee.groupId || trainee.groupId.trim() === '' || trainee.groupId === 'unassigned';
  if (isSuspendedOrDropped || isUnassigned) {
    return false;
  }

  const isExempt = Boolean(
    trainee.isExempt === true || 
    String(trainee.isExempt) === 'true' || 
    Boolean(trainee.exemptReason) || 
    /إعفاء|معفى|معفي|أبناء|منحة|مالك|إداري|مجاني/i.test(trainee.notes || '')
  );
  if (isExempt) return false;
  const remaining = getEffectiveRemaining(trainee, courses, groups);
  return remaining > 0;
}

/**
 * Gets formatted payment status metadata for a trainee.
 */
export function getTraineePaymentStatusInfo(trainee: any, isStudentView = false, date = new Date()): TraineePaymentInfo {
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

  const isExempt = Boolean(
    trainee.isExempt === true || 
    String(trainee.isExempt) === 'true' || 
    Boolean(trainee.exemptReason) || 
    /إعفاء|معفى|معفي|أبناء|منحة|مالك|إداري|مجاني/i.test(trainee.notes || '')
  );

  if (isExempt) {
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

  const unpaid = isTraineeUnpaid(trainee);
  const remaining = getEffectiveRemaining(trainee);

  if (unpaid && remaining > 0) {
    const isBeforeFirstCycle = date.getFullYear() === 2026 && (date.getMonth() < 8 || (date.getMonth() === 8 && date.getDate() < 28));

    // Hide arrears if not in window for EVERYONE or before the first cycle
    if (!inWindow || isBeforeFirstCycle) {
      return {
        isUnpaid: false, 
        isExempt: false,
        remainingAmount: remaining,
        isReminderWindow: false,
        statusLabel: 'اشتراك ساري ✅',
        shortLabel: 'ساري ✅',
        statusBadgeClass: 'bg-emerald-100 text-emerald-900 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-500/40 shadow-xs'
      };
    }

    if (inWindow) {
      return {
        isUnpaid: true,
        isExempt: false,
        remainingAmount: remaining,
        isReminderWindow: true,
        statusLabel: `غير مسدد الاشتراك 🔴 (تنبيه متبقي ${remaining} ج.م)`,
        shortLabel: 'غير مسدد 🚨',
        statusBadgeClass: 'bg-rose-100 text-rose-900 border-rose-300 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-500/60 animate-pulse font-bold shadow-md shadow-rose-950/10'
      };
    }

    return {
      isUnpaid: true,
      isExempt: false,
      remainingAmount: remaining,
      isReminderWindow: false,
      statusLabel: `غير مسدد الاشتراك ⚠️ (متبقي ${remaining} ج.م)`,
      shortLabel: 'غير مسدد ⚠️',
      statusBadgeClass: 'bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-500/40 font-bold shadow-xs'
    };
  }

  return {
    isUnpaid: false,
    isExempt: false,
    remainingAmount: 0,
    isReminderWindow: inWindow,
    statusLabel: 'مسدد الاشتراك بالكامل ✅',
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

/**
 * Generates the USSD code for Vodafone Cash transfer (*9*7*number*amount#)
 */
export function getVodafoneCashUssdCode(walletNumber: string, amount?: number): string {
  const cleanNumber = cleanEgyptianPhoneNumber(walletNumber);
  const amt = amount && amount > 0 ? Math.round(amount) : null;
  if (amt) {
    return `*9*7*${cleanNumber}*${amt}#`;
  }
  return `*9*7*${cleanNumber}#`;
}

/**
 * Generates the tel: URI scheme for Vodafone Cash USSD call
 */
export function getVodafoneCashTelUri(walletNumber: string, amount?: number): string {
  const cleanNumber = cleanEgyptianPhoneNumber(walletNumber);
  const amt = amount && amount > 0 ? Math.round(amount) : null;
  if (amt) {
    return `tel:*9*7*${cleanNumber}*${amt}%23`;
  }
  return `tel:*9*7*${cleanNumber}%23`;
}

/**
 * Executes Vodafone Cash transfer request via tel: URI
 */
export function executeVodafoneCashPayment(walletNumber: string, amount?: number): void {
  const telUri = getVodafoneCashTelUri(walletNumber, amount);
  window.location.href = telUri;
}

/**
 * Generates InstaPay deep link URIs
 */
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

/**
 * Executes InstaPay payment launch: copies details to clipboard & opens InstaPay app
 */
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

  // Deep link attempt
  const deepLinks = getInstaPayDeepLinks(cleanIpa, amt);
  
  // Try opening deep link or web scheme
  setTimeout(() => {
    window.location.href = deepLinks.appUri;
  }, 100);

  // Fallback timer to web URI if app didn't capture deep link
  setTimeout(() => {
    window.open(deepLinks.webUri, '_blank');
  }, 1200);

  return { success: true, copiedText };
}

/**
 * Generates WhatsApp notification URL for sending transfer receipt to admin
 */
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

/**
 * Extracts a normalized YYYY-MM key (e.g. "2026-09", "2026-10") from any ISO date or Arabic/English month text.
 * When multiple months appear in one string (e.g. "سبتمبر + أكتوبر 2026"), returns the chronologically latest month.
 */
export function parseYearMonthKey(val?: string | null): string | null {
  if (!val) return null;
  const str = normalizeMonthDigits(String(val)).trim();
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

  const yearMatch = str.match(/\b(20\d{2})\b/);
  const year = yearMatch ? yearMatch[1] : String(new Date().getFullYear());

  for (const [mName, mNum] of MONTH_KEYWORDS_CLIENT) {
    if (lower.includes(mName)) {
      keys.push(`${year}-${String(mNum).padStart(2, '0')}`);
    }
  }

  const shahrRegex = /شهر\s*(\d{1,2})/g;
  let shahrMatch: RegExpExecArray | null;
  while ((shahrMatch = shahrRegex.exec(str)) !== null) {
    const m = Number(shahrMatch[1]);
    if (m >= 1 && m <= 12) {
      keys.push(`${year}-${String(m).padStart(2, '0')}`);
    }
  }

  const slashMatch = str.match(/\b(\d{1,2})\/(20\d{2})\b/);
  if (slashMatch) {
    const m = Number(slashMatch[1]);
    if (m >= 1 && m <= 12) {
      keys.push(`${slashMatch[2]}-${String(m).padStart(2, '0')}`);
    }
  }

  if (keys.length === 0) return null;
  keys.sort();
  return keys[keys.length - 1];
}

export function getLatestYearMonthKey(targetMonth?: string | null, paidMonths?: string[] | null): string | null {
  const keys: string[] = [];
  if (Array.isArray(paidMonths)) {
    for (const m of paidMonths) {
      const k = parseYearMonthKey(m);
      if (k) keys.push(k);
    }
  }
  const tmKey = parseYearMonthKey(targetMonth);
  if (tmKey) keys.push(tmKey);
  if (keys.length === 0) return null;
  keys.sort();
  return keys[keys.length - 1];
}

export function getEndOfTargetMonthIso(
  targetMonth?: string | null,
  paidMonths?: string[] | null,
  fallbackDate: Date = new Date()
): string {
  const key = getLatestYearMonthKey(targetMonth, paidMonths);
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
  const targetStr = data.targetMonth || data.month || '';
  const targetKey = getLatestYearMonthKey(targetStr, data.paidMonths);
  if (targetKey) {
    return getEndOfTargetMonthIso(targetStr, data.paidMonths);
  }
  if (data.nextDueDate) return String(data.nextDueDate).trim();
  const fallbackRef = data.date ? new Date(data.date) : new Date();
  return getEndOfTargetMonthIso(undefined, undefined, isNaN(fallbackRef.getTime()) ? new Date() : fallbackRef);
}

/**
 * Formats a YYYY-MM key (e.g. "2026-09") into a human-friendly Arabic month label.
 */
export function formatYearMonthName(key?: string | null): string {
  if (!key) return '';
  const [year, month] = key.split('-');
  const names: Record<string, string> = {
    '01': 'يناير', '02': 'فبراير', '03': 'مارس', '04': 'أبريل',
    '05': 'مايو', '06': 'يونيو', '07': 'يوليو', '08': 'أغسطس',
    '09': 'سبتمبر', '10': 'أكتوبر', '11': 'نوفمبر', '12': 'ديسمبر'
  };
  return `${names[month] || month} ${year || '2026'}`;
}

/**
 * Formats a date string (ISO or YYYY-MM-DD) into an Arabic date with the full day name of the week.
 * Example: "السبت، 3 أكتوبر 2026 (03/10/2026)"
 */
export function formatArabicDateWithDay(val?: string | null): string {
  if (!val) return 'غير محدد';
  try {
    const cleanStr = String(val).trim().split('T')[0];
    const match = cleanStr.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    let dateObj = match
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
 * Returns the effective start month key (e.g. "2026-09" or "2026-10") when a trainee started their subscription.
 */
export function getTraineeStartMonthKey(trainee: any): string {
  if (!trainee) return '2026-09';
  const raw = trainee.registrationDate || trainee.enrollmentDate || trainee.joinDate || trainee.subscriptionStartDate || trainee.startBillingMonth || trainee.createdAt;
  const parsed = parseYearMonthKey(raw);
  return parsed || '2026-09';
}

/**
 * Determines whether a trainee was already enrolled and active during a given target month.
 * If trainee joined in 2026-10, they are NOT enrolled in 2026-09, so no dues apply for September.
 */
export function isTraineeEnrolledInMonth(trainee: any, targetMonth: string): boolean {
  if (!trainee || !targetMonth) return true;
  const targetKey = parseYearMonthKey(targetMonth);
  if (!targetKey) return true;
  const startKey = getTraineeStartMonthKey(trainee);
  return startKey <= targetKey;
}

/**
 * Calculates exact debt, dues, and payment status for a trainee as of a given target month and reference date.
 * Takes the trainee's enrollment date strictly into account:
 * - If enrolled in 2026-10: they owe 0 for September. Their dues start in October.
 * - If enrolled in 2026-09 (or earlier): their dues started in September. If unpaid, they owe September,
 *   and during the October cycle (day >= 25 or in Oct), they also owe October.
 */
export function getTraineeAccurateDues(
  trainee: any,
  targetMonth: string = 'أكتوبر 2026',
  referenceDate: Date = new Date()
) {
  if (!trainee || trainee.isExempt) {
    return {
      isExempt: Boolean(trainee?.isExempt),
      isJoinedLater: false,
      startMonthKey: '2026-09',
      dueThisTargetMonth: 0,
      totalDebt: 0,
      unpaidMonths: [] as string[],
      reasonLabel: trainee?.isExempt ? 'معفى رسمياً من الرسوم' : ''
    };
  }

  // Suspended, dropped, or unassigned trainees have 0 dues and 0 expected revenue
  const isSuspendedOrDropped = trainee.status === 'suspended' || trainee.status === 'dropped';
  const isUnassigned = !trainee.groupId || trainee.groupId.trim() === '' || trainee.groupId === 'unassigned' || !trainee.courseId || trainee.courseId.trim() === '';
  if (isSuspendedOrDropped || isUnassigned) {
    return {
      isExempt: false,
      isJoinedLater: false,
      startMonthKey: '2026-09',
      dueThisTargetMonth: 0,
      totalDebt: 0,
      unpaidMonths: [] as string[],
      reasonLabel: isSuspendedOrDropped ? 'متوقف أو منسحب (بدون مستحقات)' : 'غير مسكن بمجموعة (بدون مستحقات)'
    };
  }

  const startMonthKey = getTraineeStartMonthKey(trainee);
  const targetMonthKey = parseYearMonthKey(targetMonth) || '2026-10';
  const net = Math.max(0, (Number(trainee.feeAmount) || 200) - (Number(trainee.discountAmount) || 0));
  const paidMonths = Array.isArray(trainee.paidMonths) ? trainee.paidMonths : [];
  const hasPaidSept = paidMonths.some((m: string) => m && (m.includes('سبتمبر') || m.includes('شهر 9')));
  const hasPaidOct = paidMonths.some((m: string) => m && (m.includes('أكتوبر') || m.includes('شهر 10')));

  // If viewing September:
  if (targetMonthKey === '2026-09') {
    if (startMonthKey > '2026-09') {
      return {
        isExempt: false,
        isJoinedLater: true,
        startMonthKey,
        dueThisTargetMonth: 0,
        totalDebt: 0,
        unpaidMonths: [] as string[],
        reasonLabel: `التحق لاحقاً في (${formatYearMonthName(startMonthKey)}) - غير ملزم بسبتمبر`
      };
    }
    const unpaid = !hasPaidSept;
    return {
      isExempt: false,
      isJoinedLater: false,
      startMonthKey,
      dueThisTargetMonth: net,
      totalDebt: unpaid ? net : 0,
      unpaidMonths: unpaid ? ['سبتمبر 2026'] : [],
      reasonLabel: unpaid ? `مستحق سداد سبتمبر (${net} ج.م) ⏳` : 'تم سداد سبتمبر بالكامل ✅'
    };
  }

  // If viewing October:
  if (startMonthKey > targetMonthKey) {
    return {
      isExempt: false,
      isJoinedLater: true,
      startMonthKey,
      dueThisTargetMonth: 0,
      totalDebt: 0,
      unpaidMonths: [] as string[],
      reasonLabel: `التحق لاحقاً في (${formatYearMonthName(startMonthKey)}) - غير ملزم بـ ${targetMonth}`
    };
  }

  // Trainee enrolled in October (startMonthKey === '2026-10'):
  // THEY NEVER OWE SEPTEMBER!
  if (startMonthKey === '2026-10') {
    const unpaid = !hasPaidOct;
    return {
      isExempt: false,
      isJoinedLater: false,
      startMonthKey,
      dueThisTargetMonth: net,
      totalDebt: unpaid ? net : 0,
      unpaidMonths: unpaid ? ['أكتوبر 2026'] : [],
      reasonLabel: unpaid ? `مستحق سداد شهر أكتوبر (${net} ج.م) ⏳` : 'تم سداد شهر أكتوبر بالكامل ✅'
    };
  }

  // Trainee enrolled in September or earlier (startMonthKey <= '2026-09'):
  const unpaidMonths: string[] = [];
  if (!hasPaidSept) unpaidMonths.push('سبتمبر 2026');
  if (!hasPaidOct) unpaidMonths.push('أكتوبر 2026');

  const totalDebt = unpaidMonths.length * net;
  let reasonLabel = '';
  if (unpaidMonths.length === 0) {
    reasonLabel = 'تم سداد سبتمبر وأكتوبر بالكامل ✅';
  } else if (unpaidMonths.length === 1 && unpaidMonths[0] === 'أكتوبر 2026') {
    reasonLabel = `مستحق سداد شهر أكتوبر (${net} ج.م) ⏳`;
  } else if (unpaidMonths.length === 1 && unpaidMonths[0] === 'سبتمبر 2026') {
    reasonLabel = `مستحق سداد متأخرات سبتمبر (${net} ج.م) ⏳`;
  } else {
    reasonLabel = `مستحق سداد متأخرات سبتمبر وأكتوبر (${totalDebt} ج.م) ⏳`;
  }

  return {
    isExempt: false,
    isJoinedLater: false,
    startMonthKey,
    dueThisTargetMonth: net,
    totalDebt,
    unpaidMonths,
    reasonLabel
  };
}

