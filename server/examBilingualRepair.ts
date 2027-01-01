import {
  cleanRedundantExplanation,
  enrichQuestionWithPrebakedBilingual,
  normBilingualStemKey
} from '../src/data/prebakedBilingualExams';

export function deduplicateExamQuestionsList<T extends Record<string, any>>(questions: T[]): T[] {
  if (!Array.isArray(questions) || questions.length <= 1) return Array.isArray(questions) ? questions : [];
  const seen = new Map<string, number>();
  const out: T[] = [];

  for (const rawQ of questions) {
    if (!rawQ) continue;
    const stemKey =
      normBilingualStemKey(rawQ.questionTextEn || rawQ.questionText || rawQ.questionTextAr) ||
      String(rawQ.id || '');
    if (!stemKey) {
      out.push(rawQ);
      continue;
    }

    const existingIdx = seen.get(stemKey);
    if (existingIdx === undefined) {
      seen.set(stemKey, out.length);
      out.push(rawQ);
    } else {
      // Keep whichever duplicate carries richer bilingual / answer metadata
      const prev = out[existingIdx];
      const prevScore =
        (prev.correctAnswer ? 4 : 0) +
        (prev.questionTextAr ? 2 : 0) +
        (Array.isArray(prev.optionsAr) && prev.optionsAr.length > 0 ? 2 : 0) +
        (prev.explanationAr ? 1 : 0);
      const nextScore =
        (rawQ.correctAnswer ? 4 : 0) +
        (rawQ.questionTextAr ? 2 : 0) +
        (Array.isArray(rawQ.optionsAr) && rawQ.optionsAr.length > 0 ? 2 : 0) +
        (rawQ.explanationAr ? 1 : 0);
      if (nextScore > prevScore) {
        out[existingIdx] = { ...prev, ...rawQ };
      }
    }
  }
  return out;
}

function ratingFromPct(pct: number): 'ممتاز' | 'جيد جداً' | 'جيد' | 'مقبول' | 'راسب' {
  if (pct >= 90) return 'ممتاز';
  if (pct >= 80) return 'جيد جداً';
  if (pct >= 65) return 'جيد';
  if (pct >= 50) return 'مقبول';
  return 'راسب';
}

export function repairAndEnrichExamsAndResults(dbData: any): {
  changed: boolean;
  dedupedQuestionsRemoved: number;
  enrichedQuestions: number;
  reconciledExams: number;
  repairedResults: number;
  dirtyCollections: ('exams' | 'questions' | 'examResults')[];
} {
  if (!dbData || typeof dbData !== 'object') {
    return {
      changed: false,
      dedupedQuestionsRemoved: 0,
      enrichedQuestions: 0,
      reconciledExams: 0,
      repairedResults: 0,
      dirtyCollections: []
    };
  }

  let dedupedQuestionsRemoved = 0;
  let enrichedQuestions = 0;
  let reconciledExams = 0;
  let repairedResults = 0;
  const dirty = new Set<'exams' | 'questions' | 'examResults'>();

  const rawQuestions: any[] = Array.isArray(dbData.questions) ? dbData.questions : [];
  const rawExams: any[] = Array.isArray(dbData.exams) ? dbData.exams : [];
  const rawResults: any[] = Array.isArray(dbData.examResults) ? dbData.examResults : [];

  // 1) Group & deduplicate questions per examId, and enrich every question with pre-baked AR/EN data
  const seenPerExam = new Map<string, Set<string>>();
  const cleanedQuestions: any[] = [];

  for (const q of rawQuestions) {
    if (!q) continue;
    const examKey = String(q.examId || 'unassigned').trim();
    if (!seenPerExam.has(examKey)) seenPerExam.set(examKey, new Set<string>());
    const stemKey =
      normBilingualStemKey(q.questionTextEn || q.questionText || q.questionTextAr) ||
      String(q.id || Math.random());

    const examSet = seenPerExam.get(examKey)!;
    if (examSet.has(stemKey)) {
      dedupedQuestionsRemoved++;
      dirty.add('questions');
      continue;
    }
    examSet.add(stemKey);

    const enriched = enrichQuestionWithPrebakedBilingual(q);
    if (
      enriched.questionTextAr !== q.questionTextAr ||
      enriched.questionTextEn !== q.questionTextEn ||
      enriched.explanation !== q.explanation ||
      JSON.stringify(enriched.optionsAr || []) !== JSON.stringify(q.optionsAr || [])
    ) {
      enrichedQuestions++;
      dirty.add('questions');
    }
    cleanedQuestions.push(enriched);
  }

  if (dedupedQuestionsRemoved > 0 || enrichedQuestions > 0) {
    dbData.questions = cleanedQuestions;
  }

  // 2) Reconcile exam.totalMarks & passingMarks with sum of unique question marks
  const qsByExamId = new Map<string, any[]>();
  for (const q of cleanedQuestions) {
    const eid = String(q?.examId || '').trim();
    if (!eid) continue;
    if (!qsByExamId.has(eid)) qsByExamId.set(eid, []);
    qsByExamId.get(eid)!.push(q);
  }

  const examTotalById = new Map<string, number>();
  for (const exam of rawExams) {
    if (!exam?.id) continue;
    const eid = String(exam.id).trim();
    const qs = qsByExamId.get(eid) || [];
    if (qs.length > 0) {
      const qSum = Math.round(qs.reduce((sum, q) => sum + (Number(q.marks) || 1), 0) * 10) / 10;
      if (qSum > 0) {
        examTotalById.set(eid, qSum);
        if (Math.abs((Number(exam.totalMarks) || 0) - qSum) > 0.01) {
          exam.totalMarks = qSum;
          exam.passingMarks = Math.max(1, Math.round(qSum * 0.6));
          reconciledExams++;
          dirty.add('exams');
        }
        continue;
      }
    }
    if (Number(exam.totalMarks) > 0) {
      examTotalById.set(eid, Number(exam.totalMarks));
    }
  }

  // 3) Fix corrupted historical examResults (e.g., 40/20 = 200%, 26/15 = 173%) + clean answerReview explanations
  for (const r of rawResults) {
    if (!r) continue;
    const eid = String(r.examId || '').trim();
    const examTotal = examTotalById.get(eid) || Number(r.totalMarks) || 0;
    let rowModified = false;

    if (Array.isArray(r.answerReview) && r.answerReview.length > 0) {
      const seenReview = new Set<string>();
      const dedupReview: any[] = [];
      for (const item of r.answerReview) {
        if (!item) continue;
        const rk = normBilingualStemKey(item.questionText) || String(item.questionId || dedupReview.length);
        if (seenReview.has(rk)) {
          rowModified = true;
          continue;
        }
        seenReview.add(rk);

        const prebaked = enrichQuestionWithPrebakedBilingual({
          id: item.questionId,
          questionText: item.questionText,
          questionType: item.questionType,
          correctAnswer: item.correctAnswer,
          explanation: item.explanation
        });
        const cleanExp = cleanRedundantExplanation(
          prebaked.explanationAr || item.explanation,
          prebaked.questionTextAr,
          prebaked.questionTextEn
        );
        dedupReview.push({
          ...item,
          questionNumber: dedupReview.length + 1,
          ...(prebaked.questionTextAr ? { questionTextAr: prebaked.questionTextAr } : {}),
          ...(prebaked.questionTextEn ? { questionTextEn: prebaked.questionTextEn } : {}),
          ...(cleanExp ? { explanation: cleanExp, explanationAr: cleanExp } : {}),
          ...(prebaked.explanationEn ? { explanationEn: prebaked.explanationEn } : {})
        });
      }

      if (dedupReview.length !== r.answerReview.length) {
        r.answerReview = dedupReview;
        const uniqueEarned = Math.round(dedupReview.reduce((s, it) => s + (Number(it.marksEarned) || 0), 0) * 10) / 10;
        const uniqueTotal = Math.round(dedupReview.reduce((s, it) => s + (Number(it.marksTotal) || 0), 0) * 10) / 10;
        if (uniqueTotal > 0) {
          r.score = Math.min(uniqueTotal, uniqueEarned);
          r.totalMarks = uniqueTotal;
          r.percentage = Math.min(100, Math.round((r.score / uniqueTotal) * 100));
          r.rating = ratingFromPct(r.percentage);
        }
        rowModified = true;
      } else {
        r.answerReview = dedupReview;
      }
    }

    const currScore = Number(r.score) || 0;
    const currTotal = examTotal > 0 ? examTotal : (Number(r.totalMarks) || 100);
    const currPct = Number(r.percentage) || 0;

    if (currScore > currTotal || currPct > 100 || (r.totalMarks && Math.abs(Number(r.totalMarks) - currTotal) > 0.01 && currScore > currTotal)) {
      const reviewSum = Array.isArray(r.answerReview) && r.answerReview.length > 0
        ? r.answerReview.reduce((s: number, it: any) => s + (Number(it.marksTotal) || 0), 0)
        : 0;
      const denom = Math.max(reviewSum, Number(r.totalMarks) || currTotal, currScore, 1);
      const scaledScore = Math.min(currTotal, Math.round((currScore / denom) * currTotal * 10) / 10);
      r.score = scaledScore;
      r.totalMarks = currTotal;
      r.percentage = Math.min(100, Math.round((scaledScore / Math.max(currTotal, 1)) * 100));
      r.rating = ratingFromPct(r.percentage);

      if (Array.isArray(r.answerReview) && r.answerReview.length > 0) {
        const perQ = Math.round((currTotal / r.answerReview.length) * 100) / 100;
        r.answerReview = r.answerReview.map((it: any) => ({
          ...it,
          marksTotal: perQ,
          marksEarned: it.isCorrect ? perQ : Math.min(perQ, Number(it.marksEarned) || 0)
        }));
      }
      rowModified = true;
    }

    if (rowModified) {
      repairedResults++;
      dirty.add('examResults');
    }
  }

  return {
    changed: dirty.size > 0,
    dedupedQuestionsRemoved,
    enrichedQuestions,
    reconciledExams,
    repairedResults,
    dirtyCollections: Array.from(dirty)
  };
}
