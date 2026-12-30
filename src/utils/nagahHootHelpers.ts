/**
 * Shared NagahHoot helpers for adaptive question timing, non-destructive
 * question-type switching, round IDs, and local word-bank grading.
 * Used identically by server/labWs.ts and frontend studio/player components.
 */

import { normalizeAnswerText } from './flexibleAnswerGrader';

export type NagahHootQuestionType =
  | 'mcq'
  | 'true_false'
  | 'fill_blank'
  | 'short_answer'
  | 'word_bank'
  | 'matching'
  | 'ordering'
  | 'puzzle'
  | 'poll';

export interface QuestionDraftByType {
  mcq?: { options: string[]; correctIndex: number };
  true_false?: { options: string[]; correctIndex: number };
  fill_blank?: { acceptedAnswers: string[] };
  short_answer?: { acceptedAnswers: string[] };
  word_bank?: { wordBankWords: string[]; wordBankAnswers: string[] };
  matching?: { pairs: Array<{ left: string; right: string }> };
  ordering?: { orderItems: string[] };
  puzzle?: { orderItems: string[] };
  poll?: { options: string[] };
}

export interface AdaptiveTimeInput {
  type?: string;
  question?: string;
  options?: string[];
  pairs?: Array<{ left: string; right: string }>;
  orderItems?: string[];
  wordBankWords?: string[];
  wordBankAnswers?: string[];
  difficulty?: 'easy' | 'medium' | 'hard';
}

/**
 * Builds a deterministic, collision-proof round identifier tying together
 * roomId, questionIndex, and monotonic questionEpoch.
 */
export function buildNagahHootRoundId(roomId: string, questionIndex: number, epoch: number): string {
  return `${String(roomId || 'room')}::q${Number(questionIndex) || 0}::e${Number(epoch) || 0}`;
}

/**
 * Computes an adaptive recommended answer time (in seconds) based on
 * question type, complexity, text length, and element count.
 * Never crushes matching/ordering/word_bank into a flat 15s window.
 */
export function computeRecommendedQuestionTime(q: AdaptiveTimeInput): number {
  const type = String(q.type || 'mcq');
  const qLen = String(q.question || '').trim().length;
  const textExtra = qLen > 140 ? 8 : qLen > 85 ? 5 : qLen > 45 ? 2 : 0;
  const diffExtra = q.difficulty === 'hard' ? 6 : q.difficulty === 'easy' ? -2 : 0;

  let base = 20;
  switch (type) {
    case 'true_false':
      base = 14 + Math.min(4, textExtra);
      break;
    case 'poll':
      base = 18 + Math.min(6, textExtra);
      break;
    case 'mcq': {
      const avgOptLen =
        Array.isArray(q.options) && q.options.length > 0
          ? q.options.reduce((s, o) => s + String(o || '').length, 0) / q.options.length
          : 0;
      const optExtra = avgOptLen > 38 ? 6 : avgOptLen > 20 ? 3 : 0;
      base = 18 + textExtra + optExtra;
      break;
    }
    case 'fill_blank':
    case 'short_answer':
      base = 24 + textExtra;
      break;
    case 'word_bank': {
      const blanks = Math.max(1, Array.isArray(q.wordBankAnswers) ? q.wordBankAnswers.length : 1);
      const poolSize = Array.isArray(q.wordBankWords) ? q.wordBankWords.length : blanks + 2;
      base = 22 + blanks * 6 + Math.min(8, Math.max(0, poolSize - blanks) * 2) + Math.min(6, textExtra);
      break;
    }
    case 'matching': {
      const pairCount = Math.max(2, Array.isArray(q.pairs) ? q.pairs.length : 3);
      base = 20 + pairCount * 7 + Math.min(6, textExtra);
      break;
    }
    case 'ordering':
    case 'puzzle': {
      const itemCount = Math.max(2, Array.isArray(q.orderItems) ? q.orderItems.length : 3);
      base = 20 + itemCount * 5 + Math.min(6, textExtra);
      break;
    }
    default:
      base = 20 + textExtra;
  }

  const raw = Math.round(base + diffExtra);
  return Math.max(10, Math.min(90, raw));
}

/**
 * Resolves the effective answer duration for a question, honoring custom/per-question
 * limits and adaptive complexity for rich question types without letting a flat
 * global 15s default crush matching/ordering/word_bank questions.
 */
export function resolveEffectiveAnswerSeconds(
  q: (AdaptiveTimeInput & { timeLimit?: number; timeLimitCustomized?: boolean }) | null | undefined,
  phaseAnswerSec?: number,
  defaultTimeLimit?: number
): number {
  if (!q) {
    return Math.max(5, Math.min(120, Number(phaseAnswerSec) || Number(defaultTimeLimit) || 20));
  }
  const recommended = computeRecommendedQuestionTime(q);
  const qLimit = Number(q.timeLimit);
  const isComplex =
    q.type === 'matching' ||
    q.type === 'ordering' ||
    q.type === 'puzzle' ||
    q.type === 'word_bank';

  if (q.timeLimitCustomized && Number.isFinite(qLimit) && qLimit >= 5) {
    return Math.max(5, Math.min(120, Math.round(qLimit)));
  }
  if (Number.isFinite(qLimit) && qLimit >= 5) {
    // For complex types (matching/ordering/puzzle/word_bank) the saved limit may come
    // from an older version before pair/item-count timing existed. Unless the trainer
    // explicitly customized it, never let it fall below the recommended count-based time
    // so pairs/item counts are fully respected and the question is not locked early.
    if (isComplex && recommended > qLimit) {
      return Math.max(5, Math.min(120, recommended));
    }
    return Math.max(5, Math.min(120, Math.round(qLimit)));
  }
  if (isComplex) {
    return Math.max(recommended, Number(phaseAnswerSec) || 20);
  }
  return Math.max(5, Math.min(120, Number(phaseAnswerSec) || Number(defaultTimeLimit) || recommended));
}

/**
 * Non-destructive question-type transition.
 * Snapshots the outgoing type's fields inside `draftByType` and restores any
 * previously authored data for `nextType`, ensuring zero data loss when a
 * trainer experiments across question types.
 */
export function switchQuestionTypeNonDestructively<T extends {
  type: NagahHootQuestionType;
  question: string;
  options: string[];
  correctIndex: number;
  acceptedAnswers?: string[];
  pairs?: Array<{ left: string; right: string }>;
  orderItems?: string[];
  wordBankWords?: string[];
  wordBankAnswers?: string[];
  timeLimit: number;
  timeLimitCustomized?: boolean;
  draftByType?: QuestionDraftByType;
}>(item: T, nextType: NagahHootQuestionType): T {
  const prevType = item.type;
  if (prevType === nextType) return item;

  const draft: QuestionDraftByType = { ...(item.draftByType || {}) };

  // 1) Snapshot current type payload before switching
  if (prevType === 'mcq') {
    draft.mcq = {
      options: Array.isArray(item.options) ? [...item.options] : [],
      correctIndex: Number(item.correctIndex) || 0
    };
  } else if (prevType === 'true_false') {
    draft.true_false = {
      options: Array.isArray(item.options) && item.options.length === 2 ? [...item.options] : ['صح (صواب)', 'خطأ'],
      correctIndex: item.correctIndex === 1 ? 1 : 0
    };
  } else if (prevType === 'fill_blank' || prevType === 'short_answer') {
    draft[prevType] = {
      acceptedAnswers: Array.isArray(item.acceptedAnswers) ? [...item.acceptedAnswers] : []
    };
  } else if (prevType === 'word_bank') {
    draft.word_bank = {
      wordBankWords: Array.isArray(item.wordBankWords) ? [...item.wordBankWords] : [],
      wordBankAnswers: Array.isArray(item.wordBankAnswers) ? [...item.wordBankAnswers] : []
    };
  } else if (prevType === 'matching') {
    draft.matching = {
      pairs: Array.isArray(item.pairs) ? item.pairs.map((p) => ({ ...p })) : []
    };
  } else if (prevType === 'ordering' || prevType === 'puzzle') {
    draft[prevType] = {
      orderItems: Array.isArray(item.orderItems) ? [...item.orderItems] : []
    };
  } else if (prevType === 'poll') {
    draft.poll = {
      options: Array.isArray(item.options) ? [...item.options] : []
    };
  }

  // 2) Restore saved draft for target type if available, else build safe non-destructive defaults
  let updated: T = { ...item, type: nextType, draftByType: draft };

  if (nextType === 'true_false') {
    const saved = draft.true_false;
    updated = {
      ...updated,
      options: saved?.options?.length === 2 ? [...saved.options] : ['صح (صواب)', 'خطأ'],
      correctIndex: saved ? (saved.correctIndex === 1 ? 1 : 0) : (item.correctIndex === 1 ? 1 : 0)
    };
  } else if (nextType === 'fill_blank' || nextType === 'short_answer') {
    const saved = draft[nextType] || draft.fill_blank || draft.short_answer;
    const derived =
      saved?.acceptedAnswers?.filter(Boolean).length
        ? [...saved.acceptedAnswers]
        : item.acceptedAnswers?.filter(Boolean).length
        ? [...item.acceptedAnswers]
        : [item.options?.[item.correctIndex] || ''].filter(Boolean);
    updated = {
      ...updated,
      acceptedAnswers: derived.length > 0 ? derived : ['']
    };
  } else if (nextType === 'word_bank') {
    const saved = draft.word_bank;
    if (saved && saved.wordBankAnswers.length > 0) {
      updated = {
        ...updated,
        wordBankAnswers: [...saved.wordBankAnswers],
        wordBankWords: [...saved.wordBankWords]
      };
    } else {
      const seedAnswer =
        (item.acceptedAnswers || []).find((s) => s.trim()) ||
        (item.options?.[item.correctIndex] || '').trim() ||
        'الإجابة الصحيحة';
      const distractors = (item.options || [])
        .filter((o, i) => i !== item.correctIndex && o.trim() && o.trim() !== seedAnswer)
        .slice(0, 3);
      const words = Array.from(
        new Set([seedAnswer, ...distractors, ...(distractors.length < 2 ? ['بديل 1', 'بديل 2'] : [])])
      );
      updated = {
        ...updated,
        wordBankAnswers: [seedAnswer],
        wordBankWords: words
      };
    }
  } else if (nextType === 'matching') {
    const saved = draft.matching;
    updated = {
      ...updated,
      pairs:
        saved?.pairs && saved.pairs.length >= 2
          ? saved.pairs.map((p) => ({ ...p }))
          : item.pairs && item.pairs.length >= 2
          ? item.pairs.map((p) => ({ ...p }))
          : [
              { left: 'العنصر 1', right: 'المطابق 1' },
              { left: 'العنصر 2', right: 'المطابق 2' },
              { left: 'العنصر 3', right: 'المطابق 3' }
            ]
    };
  } else if (nextType === 'ordering' || nextType === 'puzzle') {
    const saved = draft[nextType] || draft.ordering || draft.puzzle;
    updated = {
      ...updated,
      orderItems:
        saved?.orderItems && saved.orderItems.length >= 2
          ? [...saved.orderItems]
          : item.orderItems && item.orderItems.length >= 2
          ? [...item.orderItems]
          : ['الخطوة الأولى', 'الخطوة الثانية', 'الخطوة الثالثة']
    };
  } else if (nextType === 'poll') {
    const saved = draft.poll || draft.mcq;
    const opts =
      saved?.options && saved.options.length >= 2
        ? [...saved.options]
        : item.options && item.options.length >= 2 && prevType !== 'true_false'
        ? [...item.options]
        : ['موافق بشدة', 'موافق', 'محايد', 'أحتاج مراجعة'];
    updated = {
      ...updated,
      options: opts,
      correctIndex: 0
    };
  } else {
    // mcq
    const saved = draft.mcq;
    const opts =
      saved?.options && saved.options.length >= 2
        ? [...saved.options]
        : item.options && item.options.length >= 4
        ? item.options.slice(0, 4)
        : ['الاختيار 1', 'الاختيار 2', 'الاختيار 3', 'الاختيار 4'];
    updated = {
      ...updated,
      options: opts,
      correctIndex: Math.min(saved ? saved.correctIndex : item.correctIndex || 0, Math.max(0, opts.length - 1))
    };
  }

  // Update adaptive time limit automatically if trainer didn't pin a manual duration
  if (!updated.timeLimitCustomized) {
    updated.timeLimit = computeRecommendedQuestionTime(updated);
  }

  return updated;
}

/**
 * Evaluates a word-bank drag/tap answer against expected ordered blank answers.
 */
export function gradeWordBankAnswer(
  submittedWords: string[],
  expectedAnswers: string[],
  allowPartial = true
): { correctCount: number; total: number; isCorrect: boolean; isPartial: boolean; scoreRatio: number } {
  const expected = (expectedAnswers || []).map((w) => String(w || '').trim()).filter(Boolean);
  const total = expected.length;
  if (total === 0) {
    return { correctCount: 0, total: 0, isCorrect: false, isPartial: false, scoreRatio: 0 };
  }
  const submitted = Array.isArray(submittedWords) ? submittedWords : [];
  let correctCount = 0;
  for (let i = 0; i < total; i++) {
    if (normalizeAnswerText(submitted[i] || '') === normalizeAnswerText(expected[i])) {
      correctCount++;
    }
  }
  const isCorrect = correctCount === total;
  const scoreRatio = allowPartial ? correctCount / total : isCorrect ? 1 : 0;
  const isPartial = !isCorrect && scoreRatio > 0;
  return { correctCount, total, isCorrect, isPartial, scoreRatio };
}
