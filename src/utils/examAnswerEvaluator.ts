/**
 * Answer-Key & Keyword-Aware Exam Question Evaluator
 * Shared pure TypeScript helper for Preview Mode, Kiosk Mode, and Quick Lab Reviews.
 *
 * Key pedagogical rule:
 * For Complete (fill_blanks) and Answer (short_answer) questions, English sentence
 * phrasing, grammar, or spelling style MUST NOT penalize the student if the
 * core Answer Keys (keywords) or accepted model variants are present.
 */

export interface EvaluatableQuestion {
  id?: string;
  questionType?: string;
  questionText?: string;
  options?: string[];
  optionsAr?: string[];
  optionsEn?: string[];
  correctAnswer?: string;
  keywords?: string[];
  marks?: number;
}

export interface EvaluatedAnswerResult {
  isCorrect: boolean;
  marksEarned: number;
  marksTotal: number;
  matchedKeywords: string[];
  missingKeywords: string[];
  feedback: string;
}

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'are', 'is', 'in', 'on', 'to', 'of', 'a', 'an', 'it', 'its',
  'by', 'with', 'that', 'this', 'from', 'or', 'as', 'be', 'can', 'will', 'not',
  'very', 'more', 'most', 'into', 'about', 'also', 'many', 'such',
  'في', 'من', 'على', 'عن', 'إلى', 'الى', 'او', 'أو', 'ان', 'أن', 'ما', 'هو', 'هي', 'مع', 'التي', 'الذي'
]);

/**
 * Bilingual dictionary of synonymous words/concepts in ICT & school exams.
 * Whenever ANY keyword or model-answer token belongs to a concept group,
 * ANY equivalent synonym, translation, or close dictionary meaning in the student's
 * answer counts as matching!
 */
const ICT_SYNONYM_GROUPS: string[][] = [
  // Email & digital advantages
  ['free', 'no cost', 'without pay', 'gratis', 'مجانا', 'مجاني', 'بلاش', 'بدون تكلفة', 'بدون مقابل'],
  ['easy', 'ease', 'simple', 'user friendly', 'convenient', 'comfortable', 'سهل', 'سهلة', 'سهولة', 'بسيط', 'بسيطة', 'مريح'],
  ['fast', 'quick', 'rapid', 'instant', 'speed', 'speedy', 'سريع', 'سريعة', 'فوري', 'سرعة'],
  ['safe', 'secure', 'security', 'privacy', 'protect', 'protected', 'protection', 'امان', 'آمن', 'امنة', 'حماية', 'خصوصية'],
  ['anywhere', 'any place', 'anytime', 'any time', 'everywhere', 'remote', 'location', 'اي مكان', 'اي وقت', 'كل مكان', 'عن بعد'],
  ['attachment', 'attachments', 'attach', 'file', 'files', 'document', 'documents', 'photo', 'video', 'مرفق', 'مرفقات', 'ملف', 'ملفات'],
  ['communicate', 'communication', 'social', 'connect', 'send', 'receive', 'message', 'messages', 'تواصل', 'اتصال', 'ارسال', 'استقبال', 'رسالة', 'رسائل'],
  // Project stages (Prep 1 Lesson 10)
  ['initiation', 'initiate', 'intianation', 'intonation', 'italiation', 'initalization', 'start', 'begin', 'beginning', 'first step', 'idea', 'brainstorm', 'team idea', 'planning', 'plan', 'البدء', 'بدء', 'التخطيط', 'تخطيط', 'فكرة', 'الفكرة', 'بداية'],
  // Green Tech & Electric Vehicles
  ['green technology', 'green', 'eco friendly', 'environment', 'environmental', 'clean energy', 'sustainable', 'sustainability', 'تكنولوجيا خضراء', 'بيئة', 'صديقة للبيئة', 'طاقة نظيفة', 'مستدامة'],
  ['pollution', 'emissions', 'emission', 'carbon', 'co2', 'exhaust', 'smoke', 'gas', 'تلوث', 'انبعاثات', 'عادم', 'عوادم', 'كربون'],
  ['fuel', 'gasoline', 'petrol', 'oil', 'energy', 'وقود', 'بنزين', 'طاقة'],
  ['reduce', 'decrease', 'lower', 'less', 'minimize', 'cut', 'save', 'تقلل', 'تقليل', 'تخفض', 'خفض', 'ترشيد', 'توفير'],
  // Virtual Reality (VR) & Education
  ['learn', 'learning', 'study', 'education', 'educational', 'teach', 'training', 'تعلم', 'التعلم', 'دراسة', 'تعليم', 'تدريب'],
  ['explore', 'exploration', 'discover', 'visit', 'tour', 'museum', 'pyramids', 'historical', 'experience', '3d', 'virtual', 'simulate', 'simulation', 'استكشاف', 'زيارة', 'جولة', 'متحف', 'تجربة', 'ثلاثي الابعاد', 'محاكاة'],
  ['interactive', 'fun', 'engaging', 'immersive', 'realistic', 'تفاعلي', 'ممتع', 'واقعي'],
  // Assistive Technology
  ['determination', 'determinate', 'determine', 'disabled', 'disability', 'disabilities', 'special needs', 'blind', 'deaf', 'hearing', 'vision', 'handicapped', 'ذوي الهمم', 'ذوي الاحتياجات', 'إعاقة', 'مكفوفين', 'ضعاف البصر', 'صم'],
  ['help', 'assist', 'aid', 'support', 'empower', 'enable', 'independent', 'read', 'write', 'communicate', 'مساعدة', 'يساعد', 'تساعد', 'دعم', 'تمكين', 'قراءة', 'كتابة'],
  // Storage / Save / Cloud / Backup
  ['save', 'store', 'keep', 'preserve', 'backup', 'archive', 'حفظ', 'تخزين', 'احتفاظ', 'نسخة احتياطية'],
  ['share', 'collaborate', 'teamwork', 'exchange', 'publish', 'مشاركة', 'تعاون', 'نشر', 'تبادل'],
  ['search', 'find', 'look up', 'research', 'query', 'بحث', 'استعلام', 'ايجاد']
];

export function normalizeExamTokenText(val: string): string {
  return String(val || '')
    .toLowerCase()
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/['"`]/g, '')
    .replace(/[^\p{L}\p{N}<>\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function normalizeCompactText(val: string): string {
  return normalizeExamTokenText(val).replace(/\s+/g, '');
}

export function normalizeTrueFalseValue(val: string): string {
  const v = String(val || '')
    .toLowerCase()
    .replace(/[\s\-_✓✗().]/g, '');
  if (['true', 't', 'yes', 'صح', 'صحيح', 'صواب', '1'].includes(v)) return 'true';
  if (['false', 'f', 'no', 'خطأ', 'خطا', 'غلط', '0'].includes(v)) return 'false';
  return v;
}

export function calcLevenshteinDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  const matrix: number[][] = [];
  for (let i = 0; i <= b.length; i++) matrix[i] = [i];
  for (let j = 0; j <= a.length; j++) matrix[0][j] = j;
  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1
        );
      }
    }
  }
  return matrix[b.length][a.length];
}

/**
 * Phonetically or pedagogically canonicalizes technical variance for ICT terms.
 * Handles common Arabic/English student spelling variations (e.g. "esey" -> "easy", "ease-" -> "easy").
 */
export function canonicalizeIctToken(token: string): string {
  let t = String(token || '').toLowerCase().trim();
  // Strip Arabic "ال" prefix
  if (t.startsWith('ال') && t.length > 3) {
    t = t.slice(2);
  }
  // Strip English plural s/es at the end if word is longer than 4 chars
  if (t.endsWith('es') && t.length > 5) t = t.slice(0, -2);
  else if (t.endsWith('s') && t.length > 4 && !t.endsWith('ss')) t = t.slice(0, -1);

  // Common ICT & student phonetic typo unifications:
  t = t
    .replace(/tch/g, 'ch')
    .replace(/ck/g, 'k')
    .replace(/ph/g, 'f')
    .replace(/ee/g, 'i')
    .replace(/oo/g, 'u')
    .replace(/ou/g, 'u')
    .replace(/oa/g, 'o')
    .replace(/\bease\b/g, 'easy')
    .replace(/\besey\b/g, 'easy')
    .replace(/\beasy\b/g, 'easy')
    .replace(/soshyal|soshial|sochial/g, 'social')
    .replace(/tecno\s*logy|technolgy|tecnology/g, 'technology')
    .replace(/intianation|intonation|italiation|initaliation/g, 'initiation')
    .replace(/determinate/g, 'determination')
    .replace(/modim/g, 'modem')
    .replace(/swich/g, 'switch')
    .replace(/inpot/g, 'input')
    .replace(/outpot/g, 'output')
    .replace(/hardwar/g, 'hardware')
    .replace(/hard\s*wear/g, 'hardware')
    .replace(/softwar/g, 'software')
    .replace(/soft\s*wear/g, 'software')
    .replace(/skreen/g, 'screen')
    .replace(/روتر/g, 'راوتر')
    .replace(/سوتش/g, 'سويتش');

  return t;
}

/**
 * Checks if two individual tokens match with high pedagogical tolerance for ICT typos / 3-4 consecutive letters.
 */
export function areTokensSimilar(tokenA: string, tokenB: string): boolean {
  if (!tokenA || !tokenB) return false;
  if (tokenA === tokenB) return true;

  const canA = canonicalizeIctToken(tokenA);
  const canB = canonicalizeIctToken(tokenB);
  if (canA === canB) return true;

  // Direct substring if length >= 3
  if (canA.length >= 3 && canB.length >= 3) {
    if (canA.includes(canB) || canB.includes(canA)) return true;
  }

  // 3-4 consecutive characters stem / prefix match
  if (canA.length >= 3 && canB.length >= 3) {
    const minLen = Math.min(canA.length, canB.length);
    const stemLen = minLen >= 5 ? 4 : 3;
    if (canA.slice(0, stemLen) === canB.slice(0, stemLen)) {
      if (Math.abs(canA.length - canB.length) <= 3) return true;
    }
  }

  // Check any common 4-character substring (n-gram)
  if (canA.length >= 4 && canB.length >= 4) {
    for (let i = 0; i <= canA.length - 4; i++) {
      const quad = canA.slice(i, i + 4);
      if (canB.includes(quad) && Math.abs(canA.length - canB.length) <= 3) {
        return true;
      }
    }
  }

  // Levenshtein distance check:
  const maxLen = Math.max(canA.length, canB.length);
  if (maxLen >= 5) {
    const dist = calcLevenshteinDistance(canA, canB);
    if (dist <= 2) return true;
  } else if (maxLen === 4) {
    const dist = calcLevenshteinDistance(canA, canB);
    if (dist <= 1) return true;
  }

  return false;
}

/**
 * Checks whether a single keyword specification (supports "/" synonyms like "impact/severity" AND
 * automatic lookup inside ICT_SYNONYM_GROUPS) appears inside the student answer.
 */
export function matchKeywordSpec(studentRaw: string, keywordSpec: string): boolean {
  const normStu = normalizeExamTokenText(studentRaw);
  const compactStu = normalizeCompactText(studentRaw);
  if (!normStu) return false;

  const baseVariants = String(keywordSpec || '')
    .split('/')
    .map(v => v.trim())
    .filter(Boolean);

  // Expand each variant with synonyms from ICT_SYNONYM_GROUPS
  const expandedSet = new Set<string>(baseVariants);
  for (const bv of baseVariants) {
    const normBv = normalizeExamTokenText(bv);
    const canBv = canonicalizeIctToken(normBv);
    for (const grp of ICT_SYNONYM_GROUPS) {
      const inGroup = grp.some(term => {
        const nt = normalizeExamTokenText(term);
        return nt === normBv || nt === canBv || areTokensSimilar(nt, normBv);
      });
      if (inGroup) {
        for (const term of grp) expandedSet.add(term);
      }
    }
  }

  for (const variant of expandedSet) {
    const normVar = normalizeExamTokenText(variant);
    const compactVar = normalizeCompactText(variant);
    if (!normVar) continue;

    if (normStu.includes(normVar) || (compactVar.length >= 2 && compactStu.includes(compactVar))) {
      return true;
    }

    // Canonical comparison
    const canStu = canonicalizeIctToken(normStu);
    const canVar = canonicalizeIctToken(normVar);
    if (canStu.includes(canVar) || (canVar.length >= 3 && canStu.replace(/\s+/g, '').includes(canVar.replace(/\s+/g, '')))) {
      return true;
    }

    // Token-level match for multi-word phrase keywords or single words
    const varWords = normVar.split(/\s+/).filter(w => w.length >= 2 && !STOP_WORDS.has(w));
    const stuWords = normStu.split(/\s+/).filter(w => w.length >= 2);

    if (varWords.length > 1) {
      const allPresent = varWords.every(vw =>
        stuWords.some(sw => areTokensSimilar(sw, vw)) || normStu.includes(vw)
      );
      if (allPresent) return true;
    } else if (varWords.length === 1) {
      const vw = varWords[0];
      if (stuWords.some(sw => areTokensSimilar(sw, vw))) {
        return true;
      }
    }
  }
  return false;
}

/**
 * Curriculum multi-item & property-aware semantic matcher:
 * When textbook questions ask for "one advantage / mention / benefit / stage / use" and the student writes
 * ANY valid textbook item or logical property that wasn't literally listed in the short model answer
 * (e.g., Email: free / easy / fast / safe / anywhere / attachments; Electric cars: green technology / eco / reduce fuel;
 *  Project Stage 1: initiation / planning / idea; VR: learn / explore / 3D visit; Assistive tech: help determination / read & write),
 * credit the student generously!
 */
function matchCurriculumContextAnswer(
  q: EvaluatableQuestion,
  studentAns: string
): { matched: boolean; reason: string } | null {
  const qText = normalizeExamTokenText(`${q.questionText || ''} ${q.correctAnswer || ''}`);
  const stuNorm = normalizeExamTokenText(studentAns);
  if (!stuNorm || stuNorm.length < 2) return null;

  const anySpecMatches = (specs: string[]) => specs.some(s => matchKeywordSpec(studentAns, s));

  // 1. Advantages / features of Email / Electronic Mail
  if (/(email|e mail|electronic mail|البريد الإلكتروني)/.test(qText) && /(advantage|benefit|feature|pros|mention|why|مميزات|فوائد|ميزة)/.test(qText)) {
    if (anySpecMatches([
      'free', 'easy', 'fast', 'safe', 'secure', 'anywhere', 'anytime',
      'attachment', 'file', 'document', 'communicate', 'social', 'direct', 'cheap', 'save time', 'paperless'
    ])) {
      return { matched: true, reason: 'إجابة صحيحة — ذكرت إحدى المميزات المعتمدة في الكتاب المدرسي للبريد الإلكتروني ✅' };
    }
  }

  // 2. Stages of Digital Project (Stage 1: Initiation / Planning / Idea)
  if (/(project|المشروع)/.test(qText) && /(stage|step|phase|first|مراحل|مرحلة|أولى|الأولى)/.test(qText)) {
    if (anySpecMatches(['initiation', 'planning', 'team idea', 'idea', 'identify', 'start', 'begin', 'prepare'])) {
      return { matched: true, reason: 'إجابة صحيحة — تعبّر عن المرحلة الأولى (البدء / التخطيط / فكرة المشروع) وتجاوز أخطاء التهجئة ✅' };
    }
  }

  // 3. Electric Vehicles / Green Technology benefits
  if (/(electric|green tech|ev|السيارات الكهربائية|التكنولوجيا الخضراء)/.test(qText)) {
    if (anySpecMatches(['green technology', 'pollution', 'emission', 'fuel', 'environment', 'clean', 'eco', 'energy', 'save'])) {
      return { matched: true, reason: 'إجابة صحيحة ومطابقة لمفهوم التكنولوجيا الخضراء والسيارات الكهربائية ✅' };
    }
  }

  // 4. Virtual Reality (VR) in education / learning
  if (/(virtual reality|\bvr\b|الواقع الافتراضي)/.test(qText)) {
    if (anySpecMatches(['learn', 'explore', 'visit', '3d', 'experience', 'museum', 'pyramids', 'interactive', 'immersive', 'simulate', 'understand', 'fun'])) {
      return { matched: true, reason: 'إجابة صحيحة — توضح دور الواقع الافتراضي في التعلم والاستكشاف ✅' };
    }
  }

  // 5. Assistive Technology purpose / uses
  if (/(assistive|الهمم|التكنولوجيا المساعدة)/.test(qText)) {
    if (anySpecMatches(['determination', 'help', 'read', 'write', 'blind', 'deaf', 'disabled', 'learn', 'communicate', 'assist', 'aid', 'support', 'independent', 'wearable'])) {
      return { matched: true, reason: 'إجابة صحيحة — توضح هدف التكنولوجيا المساعدة في دعم ومساعدة ذوي الهمم ✅' };
    }
  }

  return null;
}

export function extractFallbackKeywords(correctAnswer: string): string[] {
  const primary = String(correctAnswer || '').split(/\s*[|]\s*/)[0] || '';
  const words = normalizeExamTokenText(primary)
    .split(/\s+/)
    .filter(w => w.length >= 2 && !STOP_WORDS.has(w));
  return Array.from(new Set(words));
}

export function evaluateAnswerByKeywords(
  q: EvaluatableQuestion,
  rawStudentAnswer: string
): EvaluatedAnswerResult {
  const qMarks = Number(q.marks) || 10;
  const studentAns = String(rawStudentAnswer ?? '').trim();
  const correctAns = String(q.correctAnswer ?? '').trim();
  const qType = q.questionType || 'short_answer';

  if (!studentAns) {
    return {
      isCorrect: false,
      marksEarned: 0,
      marksTotal: qMarks,
      matchedKeywords: [],
      missingKeywords: Array.isArray(q.keywords) ? q.keywords : [],
      feedback: ''
    };
  }

  if (qType === 'true_false') {
    const ok = normalizeTrueFalseValue(studentAns) === normalizeTrueFalseValue(correctAns);
    return {
      isCorrect: ok,
      marksEarned: ok ? qMarks : 0,
      marksTotal: qMarks,
      matchedKeywords: [],
      missingKeywords: [],
      feedback: ok ? 'إجابة صحيحة وموفقة ✅' : 'إجابة خاطئة'
    };
  }

  // Universal normalized direct match check for all question types (MCQ, fill_blanks, short_answer, etc.)
  const normStu = normalizeExamTokenText(studentAns);
  const normCorrect = normalizeExamTokenText(correctAns);
  if (normStu && normCorrect && (normStu === normCorrect || normalizeCompactText(studentAns) === normalizeCompactText(correctAns))) {
    return {
      isCorrect: true,
      marksEarned: qMarks,
      marksTotal: qMarks,
      matchedKeywords: extractFallbackKeywords(correctAns),
      missingKeywords: [],
      feedback: 'إجابة صحيحة ومطابقة للمعنى والكلمات المفتاحية ✅'
    };
  }

  if (qType === 'mcq') {
    const stripOptPrefix = (s: string) =>
      String(s || '')
        .trim()
        .replace(/^\s*(?:\(?[A-Da-d1-4أابجدهـ]\)?[\)\].:\-–—\s]+)/u, '')
        .trim();
    const resolveOptIdx = (val: string, list: string[]): number => {
      if (!Array.isArray(list) || list.length === 0) return -1;
      const trimmed = String(val || '').trim();
      if (!trimmed) return -1;
      const cleanCompact = normalizeCompactText(trimmed);
      const strippedCompact = normalizeCompactText(stripOptPrefix(trimmed));
      // Direct match against option text (with or without leading "A) " / "أ- ")
      const directIdx = list.findIndex((o) => {
        const oc = normalizeCompactText(String(o || ''));
        const os = normalizeCompactText(stripOptPrefix(String(o || '')));
        return (cleanCompact && (oc === cleanCompact || os === cleanCompact)) ||
          (strippedCompact && (oc === strippedCompact || os === strippedCompact));
      });
      if (directIdx >= 0) return directIdx;
      // Letter key ("A"-"D", "أ"-"د")
      const letterMap: Record<string, number> = {
        a: 0, b: 1, c: 2, d: 3, e: 4, f: 5,
        'أ': 0, 'ا': 0, 'ب': 1, 'ج': 2, 'د': 3, 'ه': 4, 'هـ': 4
      };
      const lower = trimmed.replace(/[().:\-\s]/g, '').toLowerCase();
      if (lower in letterMap && letterMap[lower] < list.length) {
        return letterMap[lower];
      }
      // Numeric index ("0"-"3" or 1-based "1"-"4" when matching length)
      if (/^\d+$/.test(lower)) {
        const num = Number(lower);
        if (num >= 0 && num < list.length) return num;
        if (num >= 1 && num <= list.length) return num - 1;
      }
      return -1;
    };

    const opts = Array.isArray(q.options) ? q.options : [];
    const optsAr = Array.isArray(q.optionsAr) ? q.optionsAr : [];
    const optsEn = Array.isArray(q.optionsEn) ? q.optionsEn : [];
    let ok =
      (normalizeCompactText(studentAns) === normalizeCompactText(correctAns) ||
        normalizeCompactText(stripOptPrefix(studentAns)) === normalizeCompactText(stripOptPrefix(correctAns))) &&
      normalizeCompactText(studentAns).length > 0;
    if (!ok && (opts.length > 0 || optsAr.length > 0 || optsEn.length > 0)) {
      const stuIdx =
        resolveOptIdx(studentAns, opts) >= 0
          ? resolveOptIdx(studentAns, opts)
          : resolveOptIdx(studentAns, optsAr) >= 0
          ? resolveOptIdx(studentAns, optsAr)
          : resolveOptIdx(studentAns, optsEn);
      const keyIdx =
        resolveOptIdx(correctAns, opts) >= 0
          ? resolveOptIdx(correctAns, opts)
          : resolveOptIdx(correctAns, optsAr) >= 0
          ? resolveOptIdx(correctAns, optsAr)
          : resolveOptIdx(correctAns, optsEn);
      if (stuIdx >= 0 && keyIdx >= 0 && stuIdx === keyIdx) {
        ok = true;
      }
    }
    return {
      isCorrect: ok,
      marksEarned: ok ? qMarks : 0,
      marksTotal: qMarks,
      matchedKeywords: [],
      missingKeywords: [],
      feedback: ok ? 'إجابة صحيحة وموفقة ✅' : 'إجابة خاطئة'
    };
  }

  // Open / Complete / Essay ("fill_blanks" or "short_answer")
  const alternatives = correctAns
    .split(/\s*\|\s*/)
    .map(s => s.trim())
    .filter(Boolean);

  const compactStu = normalizeCompactText(studentAns);
  const directAltMatch = alternatives.some(alt => {
    const compactAlt = normalizeCompactText(alt);
    if (!compactAlt) return false;
    return (
      compactStu === compactAlt ||
      compactStu.includes(compactAlt) ||
      (compactStu.length >= 3 && compactAlt.includes(compactStu) && compactStu.length >= compactAlt.length * 0.55) ||
      areTokensSimilar(studentAns, alt)
    );
  });

  const configuredKeywords =
    Array.isArray(q.keywords) && q.keywords.length > 0
      ? q.keywords.map(k => String(k).trim()).filter(Boolean)
      : extractFallbackKeywords(correctAns);

  if (directAltMatch) {
    return {
      isCorrect: true,
      marksEarned: qMarks,
      marksTotal: qMarks,
      matchedKeywords: configuredKeywords,
      missingKeywords: [],
      feedback: 'إجابة صحيحة ومطابقة للمعنى والكلمات المفتاحية ✅'
    };
  }

  // Check curriculum multi-item & property-aware context match
  const contextHit = matchCurriculumContextAnswer(q, studentAns);
  if (contextHit?.matched) {
    return {
      isCorrect: true,
      marksEarned: qMarks,
      marksTotal: qMarks,
      matchedKeywords: configuredKeywords.length > 0 ? [configuredKeywords[0]] : [],
      missingKeywords: [],
      feedback: contextHit.reason
    };
  }

  if (configuredKeywords.length > 0) {
    const matchedKeywords: string[] = [];
    const missingKeywords: string[] = [];
    for (const kw of configuredKeywords) {
      if (matchKeywordSpec(studentAns, kw)) {
        matchedKeywords.push(kw);
      } else {
        missingKeywords.push(kw);
      }
    }

    const ratio = matchedKeywords.length / configuredKeywords.length;
    // Broad-minded credit: Full credit if >= 35% of keys or >= 1 core key matched for list-type answers
    if (
      ratio >= 0.35 ||
      (configuredKeywords.length <= 3 && matchedKeywords.length >= 1) ||
      (configuredKeywords.length >= 4 && matchedKeywords.length >= 2)
    ) {
      return {
        isCorrect: true,
        marksEarned: qMarks,
        marksTotal: qMarks,
        matchedKeywords,
        missingKeywords,
        feedback: `تم اعتماد الإجابة بنجاح وفق المعنى والكلمات المفتاحية (${matchedKeywords.join('، ')}) وتجاوز الأخطاء الإملائية ✅`
      };
    }

    if (matchedKeywords.length >= 1) {
      const partialMarks = Math.max(0.5, Math.round(qMarks * 0.75 * 2) / 2);
      return {
        isCorrect: false,
        marksEarned: Math.min(qMarks, partialMarks),
        marksTotal: qMarks,
        matchedKeywords,
        missingKeywords,
        feedback: `تطابق جزئي ممتاز مع المعنى المطلوب: ذكرت (${matchedKeywords.join('، ')}) وينقص (${missingKeywords.join('، ')})`
      };
    }

    return {
      isCorrect: false,
      marksEarned: 0,
      marksTotal: qMarks,
      matchedKeywords,
      missingKeywords,
      feedback: `لم يتم العثور على الكلمات المفتاحية المطلوبة: ${configuredKeywords.join('، ')}`
    };
  }

  return {
    isCorrect: false,
    marksEarned: 0,
    marksTotal: qMarks,
    matchedKeywords: [],
    missingKeywords: [],
    feedback: ''
  };
}

