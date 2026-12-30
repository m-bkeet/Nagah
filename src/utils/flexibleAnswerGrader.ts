const ARABIC_INDIC_DIGITS: Record<string, string> = {
  '٠': '0',
  '١': '1',
  '٢': '2',
  '٣': '3',
  '٤': '4',
  '٥': '5',
  '٦': '6',
  '٧': '7',
  '٨': '8',
  '٩': '9',
  '۰': '0',
  '۱': '1',
  '۲': '2',
  '۳': '3',
  '۴': '4',
  '۵': '5',
  '۶': '6',
  '۷': '7',
  '۸': '8',
  '۹': '9'
};

export function normalizeAnswerText(input: string): string {
  return String(input || '')
    .replace(/[٠-٩۰-۹]/g, (d) => ARABIC_INDIC_DIGITS[d] || d)
    .toLowerCase()
    // Remove Arabic diacritics (tashkeel) and tatweel
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    // Normalize Arabic Alef variants
    .replace(/[أإآٱ]/g, 'ا')
    // Normalize taa marbuta & alef maqsura
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    // Remove punctuation
    .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function stripLeadingArticles(norm: string): string {
  return norm
    .split(' ')
    .map((tok) => (tok.length > 3 && tok.startsWith('ال') ? tok.slice(2) : tok))
    .filter((tok) => tok && tok !== 'the' && tok !== 'a' && tok !== 'an')
    .join(' ')
    .trim();
}

const EQUIVALENCE_GROUPS: string[][] = [
  ['cpu', 'central processing unit', 'وحده المعالجه المركزيه', 'المعالج', 'معالج'],
  ['ram', 'random access memory', 'ذاكره الوصول العشوائي', 'الذاكره العشوائيه', 'الرام'],
  ['rom', 'read only memory', 'ذاكره القراءه فقط', 'الروم'],
  ['ssd', 'solid state drive', 'قرص صلب الكتروني', 'وسيط تخزين ثابت'],
  ['hdd', 'hard disk drive', 'hard drive', 'القرص الصلب', 'قرص صلب'],
  ['os', 'operating system', 'نظام التشغيل', 'نظام تشغيل'],
  ['ui', 'user interface', 'واجهه المستخدم', 'واجهة المستخدم'],
  ['gui', 'graphical user interface', 'واجهه المستخدم الرسوميه', 'الواجهه الرسوميه'],
  ['cli', 'command line interface', 'واجهه سطر الاوامر', 'سطر الاوامر'],
  ['url', 'uniform resource locator', 'عنوان الموقع', 'رابط الموقع', 'الرابط'],
  ['http', 'hypertext transfer protocol', 'بروتوكول نقل النص التشعبي'],
  ['https', 'hypertext transfer protocol secure', 'بروتوكول نقل النص التشعبي الامن'],
  ['html', 'hypertext markup language', 'لغه ترميز النص التشعبي'],
  ['css', 'cascading style sheets', 'صفحات التنسيق الانسيابيه'],
  ['ai', 'artificial intelligence', 'الذكاء الاصطناعي', 'ذكاء اصطناعي'],
  ['ict', 'information and communication technology', 'تكنولوجيا المعلومات والاتصالات'],
  ['iot', 'internet of things', 'انترنت الاشياء', 'إنترنت الأشياء'],
  ['lan', 'local area network', 'شبكه محليه', 'شبكة محلية'],
  ['wan', 'wide area network', 'شبكه واسعه', 'شبكة واسعة'],
  ['usb', 'universal serial bus', 'الناقل التسلسلي العالمي'],
  ['isp', 'internet service provider', 'مزود خدمه الانترنت', 'مقدم خدمه الانترنت'],
  ['dns', 'domain name system', 'نظام اسماء النطاقات'],
  ['ip', 'internet protocol', 'بروتوكول الانترنت', 'عنوان اي بي'],
  ['pdf', 'portable document format', 'صيغه المستندات المحموله'],
  ['qr', 'quick response', 'رمز الاستجابه السريعه', 'كيو ار'],
  ['vr', 'virtual reality', 'الواقع الافتراضي', 'واقع افتراضي'],
  ['ar', 'augmented reality', 'الواقع المعزز', 'واقع معزز'],
  ['www', 'world wide web', 'الشبكه العنكبوتيه العالميه', 'الشبكة العنكبوتية'],
  ['kb', 'kilobyte', 'كيلوبايت', 'كيلو بايت'],
  ['mb', 'megabyte', 'ميجابايت', 'ميجا بايت'],
  ['gb', 'gigabyte', 'جيجابايت', 'جيجا بايت'],
  ['tb', 'terabyte', 'تيرابايت', 'تيرا بايت'],
  ['bit', 'binary digit', 'بت', 'البت'],
  ['byte', 'بايت', 'البايت'],
  ['true', 't', 'yes', 'correct', 'right', '1', 'صح', 'صواب', 'صحيح', 'نعم'],
  ['false', 'f', 'no', 'wrong', 'incorrect', '0', 'خطا', 'غلط', 'خاطئ', 'لا']
];

const SYNONYM_GROUP_MAP = new Map<string, Set<string>>();
for (const group of EQUIVALENCE_GROUPS) {
  const normSet = new Set<string>();
  for (const term of group) {
    const n = normalizeAnswerText(term);
    if (n) {
      normSet.add(n);
      const stripped = stripLeadingArticles(n);
      if (stripped) normSet.add(stripped);
    }
  }
  for (const entry of normSet) {
    const existing = SYNONYM_GROUP_MAP.get(entry);
    if (existing) {
      normSet.forEach((v) => existing.add(v));
      SYNONYM_GROUP_MAP.set(entry, existing);
    } else {
      SYNONYM_GROUP_MAP.set(entry, normSet);
    }
  }
}

export function levenshteinDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const dp: number[] = Array.from({ length: n + 1 }, (_, i) => i);
  for (let i = 1; i <= m; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j++) {
      const temp = dp[j];
      if (a[i - 1] === b[j - 1]) {
        dp[j] = prev;
      } else {
        dp[j] = 1 + Math.min(prev, dp[j], dp[j - 1]);
      }
      prev = temp;
    }
  }
  return dp[n];
}

function tokenSetMatches(studentNorm: string, expectedNorm: string): boolean {
  const sTokens = studentNorm.split(' ').filter(Boolean).sort();
  const eTokens = expectedNorm.split(' ').filter(Boolean).sort();
  if (sTokens.length === 0 || sTokens.length !== eTokens.length) return false;
  return sTokens.every((t, i) => {
    if (t === eTokens[i]) return true;
    const maxTol = Math.max(t.length, eTokens[i].length) > 6 ? 2 : 1;
    return t.length >= 4 && eTokens[i].length >= 4 && levenshteinDistance(t, eTokens[i]) <= maxTol;
  });
}

export interface FlexibleGradeResult {
  isCorrect: boolean;
  matchType: 'exact' | 'synonym' | 'typo_tolerant' | 'word_order' | 'mismatch';
  scoreRatio: number;
}

function expandAcceptedVariants(rawAccepted: string[]): string[] {
  const out: string[] = [];
  for (const raw of rawAccepted) {
    const str = String(raw || '').trim();
    if (!str) continue;
    out.push(str);
    const parts = str.split(/[/|،;\n]+/).map((p) => p.trim()).filter(Boolean);
    for (const part of parts) {
      if (part !== str) out.push(part);
    }
  }
  return out;
}

/**
 * Evaluates a short written / fill-blank answer against one or more accepted answers & synonyms.
 * Preserves scientific accuracy while allowing abbreviations, equivalent meanings, minor typos, and reordered words.
 */
export function gradeFlexibleShortAnswer(
  studentAnswer: string,
  acceptedAnswers: string[]
): FlexibleGradeResult {
  const sNorm = normalizeAnswerText(studentAnswer);
  if (!sNorm) {
    return { isCorrect: false, matchType: 'mismatch', scoreRatio: 0 };
  }
  const sStripped = stripLeadingArticles(sNorm);
  const sGroup = SYNONYM_GROUP_MAP.get(sNorm) || SYNONYM_GROUP_MAP.get(sStripped);
  const expanded = expandAcceptedVariants(acceptedAnswers);

  for (let idx = 0; idx < expanded.length; idx++) {
    const eNorm = normalizeAnswerText(expanded[idx]);
    if (!eNorm) continue;
    const eStripped = stripLeadingArticles(eNorm);

    if (sNorm === eNorm || (sStripped && eStripped && sStripped === eStripped)) {
      return {
        isCorrect: true,
        matchType: idx === 0 && sNorm === eNorm ? 'exact' : 'synonym',
        scoreRatio: 1
      };
    }

    // Check ICT/CS abbreviation and Arabic/English equivalence table
    if (sGroup && (sGroup.has(eNorm) || (eStripped && sGroup.has(eStripped)))) {
      return { isCorrect: true, matchType: 'synonym', scoreRatio: 1 };
    }
    const eGroup = SYNONYM_GROUP_MAP.get(eNorm) || SYNONYM_GROUP_MAP.get(eStripped);
    if (eGroup && (eGroup.has(sNorm) || (sStripped && eGroup.has(sStripped)))) {
      return { isCorrect: true, matchType: 'synonym', scoreRatio: 1 };
    }

    if (tokenSetMatches(sNorm, eNorm) || (sStripped && eStripped && tokenSetMatches(sStripped, eStripped))) {
      return { isCorrect: true, matchType: 'word_order', scoreRatio: 1 };
    }

    // Typo tolerance ONLY for meaningful terms (avoid flipping short acronyms like AI vs IP or RAM vs ROM!)
    if (sNorm.length >= 5 && eNorm.length >= 5) {
      const dist = levenshteinDistance(sNorm, eNorm);
      const maxAllowed = eNorm.length >= 8 ? 2 : 1;
      if (dist <= maxAllowed) {
        return { isCorrect: true, matchType: 'typo_tolerant', scoreRatio: 1 };
      }
    }
  }

  return { isCorrect: false, matchType: 'mismatch', scoreRatio: 0 };
}

/**
 * Grades an interactive matching question with optional partial credit.
 */
export function gradeMatchingPairs(
  studentPairs: Record<string, string>,
  correctPairs: Array<{ left: string; right: string }>,
  allowPartial = true
): { correctCount: number; total: number; isComplete: boolean; scoreRatio: number } {
  const total = correctPairs.length;
  if (total === 0) {
    return { correctCount: 0, total: 0, isComplete: false, scoreRatio: 0 };
  }
  const answeredCount = correctPairs.filter((p) => Boolean(studentPairs[p.left])).length;
  const isComplete = answeredCount === total;
  let correctCount = 0;
  for (const pair of correctPairs) {
    const picked = normalizeAnswerText(studentPairs[pair.left] || '');
    const target = normalizeAnswerText(pair.right);
    if (picked && picked === target) {
      correctCount += 1;
    }
  }
  if (!isComplete) {
    return { correctCount, total, isComplete: false, scoreRatio: allowPartial ? correctCount / total : 0 };
  }
  const scoreRatio = allowPartial ? correctCount / total : correctCount === total ? 1 : 0;
  return { correctCount, total, isComplete: true, scoreRatio };
}
