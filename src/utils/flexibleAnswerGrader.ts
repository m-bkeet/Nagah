/**
 * Pure local Arabic & English flexible answer grader for NagahHoot and exercises.
 * Zero AI API calls, zero cloud quota usage.
 */

export function normalizeAnswerText(input: string): string {
  return String(input || '')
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

/**
 * Evaluates a short written / fill-blank answer against one or more accepted answers & synonyms.
 * Preserves scientific accuracy while allowing minor spelling errors and reordered words.
 */
export function gradeFlexibleShortAnswer(
  studentAnswer: string,
  acceptedAnswers: string[]
): FlexibleGradeResult {
  const sNorm = normalizeAnswerText(studentAnswer);
  if (!sNorm) {
    return { isCorrect: false, matchType: 'mismatch', scoreRatio: 0 };
  }

  for (let idx = 0; idx < acceptedAnswers.length; idx++) {
    const eNorm = normalizeAnswerText(acceptedAnswers[idx]);
    if (!eNorm) continue;

    if (sNorm === eNorm) {
      return {
        isCorrect: true,
        matchType: idx === 0 ? 'exact' : 'synonym',
        scoreRatio: 1
      };
    }

    if (tokenSetMatches(sNorm, eNorm)) {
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
