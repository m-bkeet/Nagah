export interface SmartQuestionTimerInput {
  prompt?: string;
  options?: Array<string | number>;
  type?: string;
  difficulty?: string | number;
  baseSeconds?: number;
  minSeconds?: number;
  maxSeconds?: number;
}

export interface GroupProgressSnapshot {
  groupTotalPoints: number;
  todayTotalPoints: number;
  studentTodayPoints: number;
  studentRank: number | null;
  totalRankedStudents: number;
  gapToFirst: number;
  leaderName?: string;
  leaderPoints?: number;
}

const HARD_TYPES = new Set([
  'short_answer',
  'complete',
  'fill_blank',
  'ordering',
  'order',
  'matching',
  'match',
  'code_output',
  'debug',
  'explain'
]);

const MEDIUM_TYPES = new Set([
  'mcq',
  'multiple_choice',
  'multi_select',
  'poll'
]);

/**
 * Calculates a balanced smart question timer based on prompt length, word count,
 * option count/length, question type complexity, and difficulty level.
 */
export function computeSmartQuestionSeconds(input: SmartQuestionTimerInput): number {
  const promptText = String(input.prompt || '').trim();
  const wordsCount = promptText ? promptText.split(/\s+/).filter(Boolean).length : 0;
  const charCount = promptText.length;

  const options = Array.isArray(input.options) ? input.options : [];
  const optionsTextLen = options.reduce((sum, opt) => sum + String(opt || '').trim().length, 0);

  const normalizedType = String(input.type || 'mcq').toLowerCase().trim();
  const normalizedDifficulty = String(input.difficulty || 'medium').toLowerCase().trim();

  // Base reading + comprehension allowance
  let seconds = input.baseSeconds ?? 14;

  // Reading length factor (words & characters)
  seconds += Math.min(18, Math.ceil(wordsCount * 0.45));
  seconds += Math.min(8, Math.floor(charCount / 65));

  // Options complexity factor
  if (options.length > 0) {
    seconds += Math.min(10, Math.ceil(options.length * 1.2) + Math.floor(optionsTextLen / 55));
  }

  // Question cognitive depth / format factor
  if (HARD_TYPES.has(normalizedType)) {
    seconds += 12;
  } else if (MEDIUM_TYPES.has(normalizedType)) {
    seconds += 4;
  } else if (normalizedType === 'true_false' || normalizedType === 'boolean') {
    seconds -= 2;
  }

  // Difficulty / level multiplier
  if (
    normalizedDifficulty === 'hard' ||
    normalizedDifficulty === 'advanced' ||
    normalizedDifficulty === 'challenge' ||
    normalizedDifficulty === '3'
  ) {
    seconds += 10;
  } else if (
    normalizedDifficulty === 'easy' ||
    normalizedDifficulty === 'beginner' ||
    normalizedDifficulty === '1'
  ) {
    seconds -= 3;
  }

  const minSec = input.minSeconds ?? 12;
  const maxSec = input.maxSeconds ?? 65;
  return Math.max(minSec, Math.min(maxSec, Math.round(seconds)));
}

export function buildGroupProgressSnapshot(params: {
  students: Array<{ code?: string; id?: string; name?: string; points?: number }>;
  todayPointsByCode?: Record<string, number>;
  spotlightCode?: string;
}): GroupProgressSnapshot {
  const list = Array.isArray(params.students) ? params.students : [];
  const todayMap = params.todayPointsByCode || {};
  const spotlightKey = String(params.spotlightCode || '').trim();

  const sorted = [...list]
    .map((s) => ({
      code: String(s.code || s.id || '').trim(),
      name: String(s.name || 'طالب').trim(),
      points: Number(s.points || 0)
    }))
    .sort((a, b) => b.points - a.points || a.name.localeCompare(b.name, 'ar'));

  const groupTotalPoints = sorted.reduce((sum, s) => sum + Math.max(0, s.points), 0);
  const todayTotalPoints = Object.values(todayMap).reduce((sum, val) => sum + Math.max(0, Number(val || 0)), 0);

  const leader = sorted[0];
  const leaderPoints = leader ? leader.points : 0;
  const idx = spotlightKey ? sorted.findIndex((s) => s.code === spotlightKey) : -1;
  const studentPoints = idx >= 0 ? sorted[idx].points : 0;

  return {
    groupTotalPoints,
    todayTotalPoints,
    studentTodayPoints: spotlightKey ? Number(todayMap[spotlightKey] || 0) : 0,
    studentRank: idx >= 0 ? idx + 1 : null,
    totalRankedStudents: sorted.length,
    gapToFirst: idx >= 0 ? Math.max(0, leaderPoints - studentPoints) : 0,
    leaderName: leader?.name,
    leaderPoints
  };
}
