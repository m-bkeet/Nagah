import { ALL_REVISION_PACKS } from './revisionPacksRegistry';
import { PREBAKED_CURRICULUM_BILINGUAL } from './prebakedCurriculumBilingual';
import { PREBAKED_G4_TO_PREP3_BILINGUAL } from './prebakedG4ToPrep3Bilingual';
import { PREP2_ICT_TERM1_BANK } from './prep2IctTerm1';
import { SEC1_ICT_TERM1_BANK } from './sec1IctTerm1';

export interface ResolvedBilingualEntry {
  questionTextAr?: string;
  questionTextEn?: string;
  optionsAr?: string[];
  optionsEn?: string[];
  correctAnswerAr?: string;
  correctAnswerEn?: string;
  keywordsAr?: string[];
  keywordsEn?: string[];
  explanationAr?: string;
  explanationEn?: string;
}

/**
 * Strips [Lesson ... | p. ...], 【...】, Arabic banners, blank underscores/dots variance,
 * and excess punctuation so DB questions and curriculum banks match regardless of formatting!
 */
export function normBilingualStemKey(text?: string | null): string {
  if (!text) return '';
  return String(text)
    .replace(/^سؤال\s+منهج\s+اللغات\s*\(بالنص\s+الإنجليزي\s+المعتمد\)\s*:\s*\n?/i, '')
    .replace(/^المفهوم\s+بالعربية\s*:[^\n]*\n?/i, '')
    .replace(/^【[^】]+】\s*/g, '')
    .replace(/^\[Lesson\s+[^\]]+\]\s*/i, '')
    .replace(/\.{2,}|_{2,}|…+/g, ' ___ ')
    .replace(/[؟?!.,،؛:()\[\]'"«»`]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

/**
 * Removes duplicated question text glued onto explanations like `${textAr} — ${explanationAr}`
 * or redundant `الترجمة الكاملة: ... | الشرح والتوضيح: ...` wrappers.
 */
export function cleanRedundantExplanation(rawExp?: string | null, questionTextAr?: string | null, questionTextEn?: string | null): string {
  let exp = String(rawExp || '').trim();
  if (!exp) return '';

  // Remove explicit labelled dual-explanation prefix when extraction is desired
  const splitMatch = exp.match(
    /(?:الترجمة(?:\s+الكاملة)?(?:\s+للسؤال)?\s*[:：]\s*)([\s\S]+?)(?:\s*(?:\||—|\n)+\s*(?:الشرح(?:\s+والتوضيح)?|التوضيح|تفسير\s+الإجابة)\s*[:：]\s*)([\s\S]+)/i
  );
  if (splitMatch && splitMatch[2]) {
    exp = splitMatch[2].trim();
  }

  // Strip `${questionTextAr} — ${actualExplanation}` glued by old model generator
  const dashSplit = exp.match(/^(.+?)\s+[—–-]{1,2}\s+([\s\S]+)$/);
  if (dashSplit && questionTextAr) {
    const leftNorm = normBilingualStemKey(dashSplit[1]);
    const arNorm = normBilingualStemKey(questionTextAr);
    if (leftNorm && arNorm && (leftNorm === arNorm || arNorm.includes(leftNorm) || leftNorm.includes(arNorm))) {
      exp = dashSplit[2].trim();
    }
  }

  // Strip exact match if explanation literally equals question text
  const expNorm = normBilingualStemKey(exp);
  if (expNorm && (expNorm === normBilingualStemKey(questionTextAr) || expNorm === normBilingualStemKey(questionTextEn))) {
    return '';
  }

  return exp;
}

const BY_ID = new Map<string, ResolvedBilingualEntry>();
const BY_STEM = new Map<string, ResolvedBilingualEntry>();

function registerBilingualEntry(id: string | undefined, entry: ResolvedBilingualEntry) {
  const cleanEntry: ResolvedBilingualEntry = {
    ...entry,
    explanationAr: cleanRedundantExplanation(entry.explanationAr, entry.questionTextAr, entry.questionTextEn),
    explanationEn: cleanRedundantExplanation(entry.explanationEn, entry.questionTextAr, entry.questionTextEn)
  };
  if (id) {
    const prev = BY_ID.get(id);
    BY_ID.set(id, { ...prev, ...cleanEntry });
  }
  const enKey = normBilingualStemKey(cleanEntry.questionTextEn);
  if (enKey) {
    const prev = BY_STEM.get(enKey);
    BY_STEM.set(enKey, { ...prev, ...cleanEntry });
  }
  const arKey = normBilingualStemKey(cleanEntry.questionTextAr);
  if (arKey) {
    const prev = BY_STEM.get(arKey);
    BY_STEM.set(arKey, { ...prev, ...cleanEntry });
  }
}

// 1) Register all 738 questions from ALL_REVISION_PACKS (Grade 4, Grade 5, Grade 6, Prep 1)
for (const pack of ALL_REVISION_PACKS) {
  for (const q of pack.allQuestions || []) {
    const optsEn = Array.isArray(q.options) ? q.options : [];
    const optsAr = Array.isArray(q.optionsAr) ? q.optionsAr : [];
    const ansIdx = optsEn.findIndex(
      (o) => String(o || '').trim().toLowerCase() === String(q.correctAnswer || '').trim().toLowerCase()
    );
    let ansAr = ansIdx >= 0 && optsAr[ansIdx] ? optsAr[ansIdx] : q.correctAnswer;
    if (/^true$/i.test(String(q.correctAnswer || '').trim())) ansAr = 'صح';
    else if (/^false$/i.test(String(q.correctAnswer || '').trim())) ansAr = 'خطأ';

    registerBilingualEntry(q.id, {
      questionTextEn: q.text,
      questionTextAr: q.textAr,
      optionsEn: optsEn,
      optionsAr: optsAr.length > 0 ? optsAr : (q.type === 'true_false' ? ['صح', 'خطأ'] : undefined),
      correctAnswerEn: q.correctAnswer,
      correctAnswerAr: ansAr,
      explanationAr: q.explanationAr,
      explanationEn: q.explanationEn || q.explanationAr
    });
  }
}

// 2) Register Prep 2 & Sec 1 bilingual banks
for (const q of PREP2_ICT_TERM1_BANK) {
  registerBilingualEntry(q.id, {
    questionTextEn: q.questionText,
    questionTextAr: q.questionTextAr,
    optionsEn: q.options,
    optionsAr: q.optionsAr,
    correctAnswerEn: q.correctAnswer,
    correctAnswerAr: q.correctAnswerAr,
    keywordsEn: q.keywords,
    keywordsAr: q.keywords,
    explanationEn: q.explanation,
    explanationAr: q.explanationAr
  });
}
for (const q of SEC1_ICT_TERM1_BANK) {
  registerBilingualEntry(q.id, {
    questionTextEn: q.questionText,
    questionTextAr: q.questionTextAr,
    optionsEn: q.options,
    optionsAr: q.optionsAr,
    correctAnswerEn: q.correctAnswer,
    correctAnswerAr: q.correctAnswerAr,
    keywordsEn: q.keywords,
    keywordsAr: q.keywords,
    explanationEn: q.explanation,
    explanationAr: q.explanationAr
  });
}

// 3) Register Grade 4, Grade 6, Prep 1, Prep 3 pre-baked entries
for (const [id, entry] of Object.entries(PREBAKED_G4_TO_PREP3_BILINGUAL)) {
  registerBilingualEntry(id, entry);
}

// 4) Register Sec 2 (112 qs) + Diagnostic + Arabic lobby packs + 5 Stored DB Final Exams
for (const [id, entry] of Object.entries(PREBAKED_CURRICULUM_BILINGUAL)) {
  registerBilingualEntry(id, entry);
}

/**
 * Looks up pre-baked bilingual translation & clean explanation for ANY question object by ID or stem!
 * Zero network or AI calls.
 */
export function lookupPrebakedBilingual(q: any): ResolvedBilingualEntry | null {
  if (!q) return null;
  const qId = String(q.id || '').trim();
  if (qId && BY_ID.has(qId)) {
    return BY_ID.get(qId)!;
  }

  // Handle curriculum prefixes like `g4-<examId>-1`, `p1-<examId>-1`, `q-<examId>-1` via stem matching
  const candidates = [q.questionTextEn, q.questionText, q.questionTextAr, q.questionTranslationAr];
  for (const cand of candidates) {
    const k = normBilingualStemKey(cand);
    if (k && BY_STEM.has(k)) {
      return BY_STEM.get(k)!;
    }
  }
  return null;
}

/**
 * Returns a clean enriched question with pre-baked AR/EN fields and zero redundant echoes.
 */
export function enrichQuestionWithPrebakedBilingual<T extends Record<string, any>>(q: T): T {
  if (!q) return q;
  const entry = lookupPrebakedBilingual(q);
  const rawText = String(q.questionText || '').trim();
  const isRawAr = /[\u0600-\u06FF]/.test(rawText) && (rawText.match(/[\u0600-\u06FF]/g) || []).length >= (rawText.match(/[A-Za-z]/g) || []).length;

  const questionTextAr =
    String(q.questionTextAr || q.questionTranslationAr || '').trim() ||
    entry?.questionTextAr ||
    (isRawAr ? rawText : '');
  const questionTextEn =
    String(q.questionTextEn || '').trim() ||
    entry?.questionTextEn ||
    (!isRawAr ? rawText : '');

  const rawOpts = Array.isArray(q.options) ? q.options.map((o: any) => String(o ?? '')) : [];
  let optionsAr = Array.isArray(q.optionsAr) && q.optionsAr.length > 0 ? q.optionsAr : entry?.optionsAr;
  let optionsEn = Array.isArray(q.optionsEn) && q.optionsEn.length > 0 ? q.optionsEn : entry?.optionsEn;

  // Preserve exact option ordering alignment if stored DB options differ in order/case (e.g. `==` vs `=`)
  if (rawOpts.length > 0 && entry?.optionsEn && entry?.optionsAr && rawOpts.length === entry.optionsEn.length) {
    if (!isRawAr && (!optionsAr || optionsAr.length !== rawOpts.length)) {
      const remappedAr = rawOpts.map((opt) => {
        const idx = entry.optionsEn!.findIndex((e) => e.trim().toLowerCase() === opt.trim().toLowerCase());
        return idx >= 0 && entry.optionsAr![idx] ? entry.optionsAr![idx] : opt;
      });
      optionsAr = remappedAr;
      optionsEn = rawOpts;
    } else if (isRawAr && (!optionsEn || optionsEn.length !== rawOpts.length)) {
      const remappedEn = rawOpts.map((opt) => {
        const idx = entry.optionsAr!.findIndex((a) => a.trim().toLowerCase() === opt.trim().toLowerCase());
        return idx >= 0 && entry.optionsEn![idx] ? entry.optionsEn![idx] : opt;
      });
      optionsEn = remappedEn;
      optionsAr = rawOpts;
    }
  }

  if (String(q.questionType || '').toLowerCase() === 'true_false') {
    optionsAr = optionsAr && optionsAr.length === 2 ? optionsAr : ['صح', 'خطأ'];
    optionsEn = optionsEn && optionsEn.length === 2 ? optionsEn : ['True', 'False'];
  } else {
    if (!optionsAr && isRawAr && rawOpts.length > 0) optionsAr = rawOpts;
    if (!optionsEn && !isRawAr && rawOpts.length > 0) optionsEn = rawOpts;
  }

  const cleanedRawExp = cleanRedundantExplanation(q.explanation, questionTextAr, questionTextEn);
  const explanationAr =
    cleanRedundantExplanation(q.explanationAr, questionTextAr, questionTextEn) ||
    entry?.explanationAr ||
    (/[\u0600-\u06FF]/.test(cleanedRawExp) ? cleanedRawExp : '');
  const explanationEn =
    cleanRedundantExplanation(q.explanationEn, questionTextAr, questionTextEn) ||
    entry?.explanationEn ||
    (!/[\u0600-\u06FF]/.test(cleanedRawExp) ? cleanedRawExp : '');

  const correctAnswerAr =
    q.correctAnswerAr ||
    entry?.correctAnswerAr ||
    (String(q.questionType || '').toLowerCase() === 'true_false'
      ? (/^true$/i.test(String(q.correctAnswer || '').trim()) ? 'صح' : /^false$/i.test(String(q.correctAnswer || '').trim()) ? 'خطأ' : q.correctAnswer)
      : undefined);
  const correctAnswerEn = q.correctAnswerEn || entry?.correctAnswerEn;

  return {
    ...q,
    ...(questionTextAr ? { questionTextAr, questionTranslationAr: questionTextAr } : {}),
    ...(questionTextEn ? { questionTextEn } : {}),
    ...(optionsAr && optionsAr.length > 0 ? { optionsAr } : {}),
    ...(optionsEn && optionsEn.length > 0 ? { optionsEn } : {}),
    ...(correctAnswerAr ? { correctAnswerAr } : {}),
    ...(correctAnswerEn ? { correctAnswerEn } : {}),
    ...(explanationAr ? { explanationAr } : {}),
    ...(explanationEn ? { explanationEn } : {}),
    explanation: explanationAr || cleanedRawExp || explanationEn || q.explanation || ''
  };
}
