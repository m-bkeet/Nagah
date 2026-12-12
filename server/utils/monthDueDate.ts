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

export function extractLatestYearMonthKey(
  targetMonth?: string | null,
  paidMonths?: string[] | null,
  fallbackDate: Date = new Date()
): string | null {
  const candidates: string[] = [];
  if (Array.isArray(paidMonths)) {
    for (const m of paidMonths) {
      if (m && String(m).trim()) candidates.push(String(m).trim());
    }
  }
  if (targetMonth && String(targetMonth).trim()) {
    candidates.push(String(targetMonth).trim());
  }

  const foundKeys: string[] = [];
  const defaultYear = fallbackDate.getFullYear();

  for (const raw of candidates) {
    const str = normalizeArabicDigits(raw).trim();
    const lower = str.toLowerCase();

    // Check explicit YYYY-MM or YYYY/MM
    const isoRegex = /\b(20\d{2})[-/](\d{1,2})\b/g;
    let isoMatch: RegExpExecArray | null;
    while ((isoMatch = isoRegex.exec(str)) !== null) {
      const y = Number(isoMatch[1]);
      const m = Number(isoMatch[2]);
      if (m >= 1 && m <= 12) {
        foundKeys.push(`${y}-${String(m).padStart(2, '0')}`);
      }
    }

    const yearMatch = str.match(/\b(20\d{2})\b/);
    const year = yearMatch ? Number(yearMatch[1]) : defaultYear;

    // Collect all month names present in this string
    for (const [kw, mNum] of MONTH_KEYWORDS) {
      if (lower.includes(kw)) {
        foundKeys.push(`${year}-${String(mNum).padStart(2, '0')}`);
      }
    }

    // Also handle numeric mentions like "شهر 2" or "شهر 11" or "9 + 10"
    const shahrRegex = /شهر\s*(\d{1,2})/g;
    let shahrMatch: RegExpExecArray | null;
    while ((shahrMatch = shahrRegex.exec(str)) !== null) {
      const m = Number(shahrMatch[1]);
      if (m >= 1 && m <= 12) {
        foundKeys.push(`${year}-${String(m).padStart(2, '0')}`);
      }
    }

    // Handle standalone "MM/YYYY"
    const slashMatch = str.match(/\b(\d{1,2})\/(20\d{2})\b/);
    if (slashMatch) {
      const m = Number(slashMatch[1]);
      const y = Number(slashMatch[2]);
      if (m >= 1 && m <= 12) {
        foundKeys.push(`${y}-${String(m).padStart(2, '0')}`);
      }
    }
  }

  if (foundKeys.length === 0) return null;
  foundKeys.sort();
  return foundKeys[foundKeys.length - 1];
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
  fallbackDate: Date = new Date()
): string {
  const targetKey = extractLatestYearMonthKey(targetMonth, paidMonths, fallbackDate);

  if (targetKey) {
    return getMonthEndDateFromKey(targetKey);
  }

  const cleanExplicit = explicitNextDueDate ? String(explicitNextDueDate).trim().split('T')[0] : '';
  if (cleanExplicit && /^\d{4}-\d{2}-\d{2}$/.test(cleanExplicit)) {
    return cleanExplicit;
  }

  // Fallback if targetMonth had no recognizable month name/number: end of fallbackDate's month
  const y = fallbackDate.getFullYear();
  const m = fallbackDate.getMonth() + 1;
  const lastDay = new Date(y, m, 0).getDate();
  return `${y}-${String(m).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
}
