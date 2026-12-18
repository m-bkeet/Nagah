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
  'في', 'من', 'على', 'عن', 'إلى', 'او', 'أو', 'ان', 'أن', 'ما', 'هو', 'هي'
]);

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

/**
 * Checks whether a single keyword specification (supports "/" synonyms like "impact/severity")
 * appears inside the normalized student answer (handles hyphens, spaces, plurals, substrings).
 */
export function matchKeywordSpec(studentRaw: string, keywordSpec: string): boolean {
  const normStu = normalizeExamTokenText(studentRaw);
  const compactStu = normalizeCompactText(studentRaw);
  if (!normStu) return false;

  const variants = String(keywordSpec || '')
    .split('/')
    .map(v => v.trim())
    .filter(Boolean);

  for (const variant of variants) {
    const normVar = normalizeExamTokenText(variant);
    const compactVar = normalizeCompactText(variant);
    if (!normVar) continue;

    if (normStu.includes(normVar) || (compactVar.length >= 2 && compactStu.includes(compactVar))) {
      return true;
    }

    // Token-level match for multi-word phrase keywords (e.g. "quantum tunneling")
    const varWords = normVar.split(/\s+/).filter(w => w.length >= 2 && !STOP_WORDS.has(w));
    if (varWords.length > 1) {
      const stuWords = new Set(normStu.split(/\s+/));
      const allPresent = varWords.every(w =>
        stuWords.has(w) ||
        normStu.includes(w) ||
        (w.length >= 4 && Array.from(stuWords).some(sw => sw.startsWith(w.slice(0, 4)) || w.startsWith(sw.slice(0, 4))))
      );
      if (allPresent) return true;
    } else if (varWords.length === 1 && varWords[0].length >= 4) {
      const w = varWords[0];
      const stuWords = normStu.split(/\s+/);
      if (stuWords.some(sw => sw.startsWith(w) || w.startsWith(sw) && sw.length >= w.length - 1)) {
        return true;
      }
    }
  }
  return false;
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
      feedback: ''
    };
  }

  if (qType === 'mcq') {
    const ok =
      normalizeCompactText(studentAns) === normalizeCompactText(correctAns) &&
      normalizeCompactText(studentAns).length > 0;
    return {
      isCorrect: ok,
      marksEarned: ok ? qMarks : 0,
      marksTotal: qMarks,
      matchedKeywords: [],
      missingKeywords: [],
      feedback: ''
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
      (compactStu.length >= 3 && compactAlt.includes(compactStu) && compactStu.length >= compactAlt.length * 0.6)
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
      feedback: 'إجابة صحيحة ومطابقة للكلمات المفتاحية (Answer Keys) ✅'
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
    // Full credit if >= 60% of answer keys are matched OR >= 2 key concepts in longer answers (ignores grammar/phrasing!)
    if (ratio >= 0.6 || (configuredKeywords.length >= 4 && matchedKeywords.length >= 3)) {
      return {
        isCorrect: true,
        marksEarned: qMarks,
        marksTotal: qMarks,
        matchedKeywords,
        missingKeywords,
        feedback: `تم اعتماد الإجابة بالـ Answer Keys (${matchedKeywords.length}/${configuredKeywords.length}) بغض النظر عن الصياغة ✅`
      };
    }

    if (ratio >= 0.34 && matchedKeywords.length >= 1) {
      const partialMarks = Math.max(1, Math.round(qMarks * ratio));
      return {
        isCorrect: false,
        marksEarned: partialMarks,
        marksTotal: qMarks,
        matchedKeywords,
        missingKeywords,
        feedback: `تطابق جزئي مع الكلمات المفتاحية: ذكرت (${matchedKeywords.join(', ')}) وينقص (${missingKeywords.join(', ')})`
      };
    }

    return {
      isCorrect: false,
      marksEarned: 0,
      marksTotal: qMarks,
      matchedKeywords,
      missingKeywords,
      feedback: `لم يتم العثور على الكلمات المفتاحية المطلوبة: ${configuredKeywords.join(', ')}`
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
