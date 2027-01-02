import { Exam, ExamQuestion } from '../types';
import {
  RevisionPack,
  RevisionExamModel,
  buildInteractiveExamPayloadForModel
} from '../data/revisionPacksRegistry';

const EXAMS_VAULT_KEY = 'nagah_local_exams_vault_v1';
const QUESTIONS_VAULT_KEY = 'nagah_local_exam_questions_vault_v1';
const DELETED_EXAM_IDS_KEY = 'nagah_deleted_exam_ids_v1';

function readJsonSafe<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJsonSafe(key: string, value: unknown): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function getDeterministicRevisionModelId(
  gradeKey: string,
  modelNumber: number,
  category?: 'guided' | 'revision'
): string {
  const safeGrade = String(gradeKey || 'gen').trim().toLowerCase().replace(/[^a-z0-9_-]/g, '');
  if (category === 'guided') {
    return `rev-${safeGrade}-guided-model-${Number(modelNumber) || 1}`;
  }
  return `rev-${safeGrade}-model-${Number(modelNumber) || 1}`;
}

export function getDeletedExamIdSet(): Set<string> {
  const arr = readJsonSafe<string[]>(DELETED_EXAM_IDS_KEY, []);
  return new Set(Array.isArray(arr) ? arr.map((id) => String(id)) : []);
}

export function markExamDeletedLocally(examId: string): void {
  if (!examId) return;
  const set = getDeletedExamIdSet();
  set.add(String(examId));
  writeJsonSafe(DELETED_EXAM_IDS_KEY, Array.from(set).slice(-300));
  const current = readJsonSafe<Exam[]>(EXAMS_VAULT_KEY, []);
  if (Array.isArray(current)) {
    writeJsonSafe(
      EXAMS_VAULT_KEY,
      current.filter((e) => e && String(e.id) !== String(examId))
    );
  }
  const qMap = readJsonSafe<Record<string, ExamQuestion[]>>(QUESTIONS_VAULT_KEY, {});
  if (qMap && qMap[examId]) {
    delete qMap[examId];
    writeJsonSafe(QUESTIONS_VAULT_KEY, qMap);
  }
}

export function loadLocalExamsVault(): Exam[] {
  const list = readJsonSafe<Exam[]>(EXAMS_VAULT_KEY, []);
  const deleted = getDeletedExamIdSet();
  return Array.isArray(list)
    ? list.filter((e) => e && e.id && !deleted.has(String(e.id)))
    : [];
}

export function saveExamsToLocalVault(exams: Exam[]): Exam[] {
  const deleted = getDeletedExamIdSet();
  const existing = loadLocalExamsVault();
  const byId = new Map<string, Exam>();
  const byTitleGroup = new Map<string, string>();

  const register = (ex: Exam) => {
    if (!ex || !ex.id || deleted.has(String(ex.id))) return;
    const titleKey = `${String(ex.title || '').trim().toLowerCase()}::${ex.courseId || ''}::${ex.groupId || ''}`;
    const existingSameTitleId = byTitleGroup.get(titleKey);
    if (existingSameTitleId && existingSameTitleId !== ex.id) {
      // Prefer real server exam ID over temporary rev- ID if titles match in the same group
      if (existingSameTitleId.startsWith('rev-') && !String(ex.id).startsWith('rev-')) {
        byId.delete(existingSameTitleId);
      } else if (!existingSameTitleId.startsWith('rev-') && String(ex.id).startsWith('rev-')) {
        return;
      }
    }
    byId.set(String(ex.id), { ...(byId.get(String(ex.id)) || {}), ...ex });
    byTitleGroup.set(titleKey, String(ex.id));
  };

  existing.forEach(register);
  (Array.isArray(exams) ? exams : []).forEach(register);

  const merged = Array.from(byId.values()).slice(0, 260);
  writeJsonSafe(EXAMS_VAULT_KEY, merged);
  return merged;
}

export function saveLocalExamQuestions(examId: string, questions: ExamQuestion[]): void {
  if (!examId || !Array.isArray(questions) || questions.length === 0) return;
  const qMap = readJsonSafe<Record<string, ExamQuestion[]>>(QUESTIONS_VAULT_KEY, {});
  qMap[examId] = questions;
  // Keep vault compact (most recent 80 exams)
  const keys = Object.keys(qMap);
  if (keys.length > 80) {
    keys.slice(0, keys.length - 80).forEach((k) => delete qMap[k]);
  }
  writeJsonSafe(QUESTIONS_VAULT_KEY, qMap);
}

export function loadLocalExamQuestions(examId: string): ExamQuestion[] {
  if (!examId) return [];
  const qMap = readJsonSafe<Record<string, ExamQuestion[]>>(QUESTIONS_VAULT_KEY, {});
  const list = qMap?.[examId];
  return Array.isArray(list) ? list : [];
}

/**
 * Builds deterministic Exam + ExamQuestion[] entries for every official revision model in a pack
 * so all 10 models appear immediately in Exams tabs even when cloud Firestore quota is exhausted.
 */
export function buildBuiltInRevisionModelsExams(
  pack: RevisionPack,
  ctx: {
    courseId: string;
    courseName?: string;
    groupId?: string;
    groupName?: string;
    branchId?: string;
    trainerId?: string;
  }
): Array<{ exam: Exam; questions: ExamQuestion[]; model: RevisionExamModel }> {
  const today = new Date().toISOString().split('T')[0];
  return pack.models.map((model) => {
    const detId = model.deterministicId || getDeterministicRevisionModelId(pack.gradeKey, model.modelNumber, model.category);
    const built = buildInteractiveExamPayloadForModel(model, {
      courseId: ctx.courseId,
      groupId: ctx.groupId,
      branchId: ctx.branchId || 'branch-1',
      trainerId: ctx.trainerId
    });
    const exam: Exam = {
      id: detId,
      title: built.exam.title,
      branchId: built.exam.branchId || 'branch-1',
      courseId: built.exam.courseId,
      courseName: ctx.courseName || pack.gradeLabel,
      groupId: ctx.groupId || undefined,
      groupName: ctx.groupName || undefined,
      trainerId: ctx.trainerId || undefined,
      examDate: today,
      totalMarks: built.exam.totalMarks,
      passingMarks: built.exam.passingMarks,
      durationMinutes: built.exam.durationMinutes,
      status: 'scheduled',
      examType: 'theory',
      instructions: built.exam.instructions,
      questionsCount: built.questions.length,
      policy: built.exam.policy,
      ...( {
        language: built.exam.language || 'en',
        grade: pack.gradeLabel,
        gradeLabel: pack.gradeLabel,
        gradeKey: pack.gradeKey,
        revisionModelNumber: model.modelNumber,
        ...(model.category ? { modelCategory: model.category } : {}),
        ...(model.categoryLabelAr ? { categoryLabelAr: model.categoryLabelAr } : {}),
        isBuiltInRevisionModel: true
      } as any )
    };
    const questions: ExamQuestion[] = built.questions.map((q: any, idx: number) => ({
      id: `${detId}-q-${idx + 1}`,
      examId: detId,
      questionType: q.questionType,
      questionText: q.questionText,
      options: q.options,
      correctAnswer: q.correctAnswer,
      marks: q.marks,
      explanation: q.explanation,
      lessonTitle: q.lessonTitle,
      unitNumber: q.unitNumber,
      ...(q.questionTextEn ? { questionTextEn: q.questionTextEn } : {}),
      ...(q.questionTextAr ? { questionTextAr: q.questionTextAr } : {}),
      ...(q.optionsEn ? { optionsEn: q.optionsEn } : {}),
      ...(q.optionsAr ? { optionsAr: q.optionsAr } : {}),
      ...(q.correctAnswerEn ? { correctAnswerEn: q.correctAnswerEn } : {}),
      ...(q.correctAnswerAr ? { correctAnswerAr: q.correctAnswerAr } : {}),
      ...(q.underlinedWord ? { underlinedWord: q.underlinedWord } : {}),
      ...(q.underlinedWordAr ? { underlinedWordAr: q.underlinedWordAr } : {}),
      ...(Array.isArray(q.keywords) && q.keywords.length > 0 ? { keywords: q.keywords } : {}),
      ...(q.questionTranslationAr ? { questionTranslationAr: q.questionTranslationAr } : {}),
      ...(q.sourceRef ? { sourceRef: q.sourceRef } : {})
    } as ExamQuestion));

    return { exam, questions, model };
  });
}

/**
 * Merges server exams with locally vaulted exams and built-in revision models for the active grade.
 * Guarantees created exams and all 10 official grade models NEVER vanish if Firestore quota fails.
 */
export function mergeServerAndLocalExams(
  serverExams: Exam[],
  options?: {
    pack?: RevisionPack | null;
    courseId?: string;
    courseName?: string;
    groupId?: string;
    groupName?: string;
    branchId?: string;
    trainerId?: string;
    includeCachedVault?: boolean;
    packs?: Array<{
      pack: RevisionPack;
      courseId: string;
      courseName?: string;
      groupId?: string;
      groupName?: string;
      branchId?: string;
      trainerId?: string;
    }>;
  }
): Exam[] {
  const deleted = getDeletedExamIdSet();
  const safeServer = (Array.isArray(serverExams) ? serverExams : []).filter(
    (e) => e && e.id && !deleted.has(String(e.id))
  );

  // Persist fresh server exams into local vault immediately
  if (safeServer.length > 0) {
    saveExamsToLocalVault(safeServer);
  }

  const byId = new Map<string, Exam>();
  const titleMap = new Map<string, Exam>();

  const putExam = (ex: Exam, preferIncoming = false) => {
    if (!ex || !ex.id || deleted.has(String(ex.id))) return;
    const id = String(ex.id);
    const existing = byId.get(id);
    if (!existing || preferIncoming) {
      byId.set(id, { ...(existing || {}), ...ex });
    }
    const normTitle = String(ex.title || '').trim().toLowerCase();
    if (normTitle) {
      const prevByTitle = titleMap.get(normTitle);
      if (!prevByTitle || preferIncoming) {
        titleMap.set(normTitle, byId.get(id)!);
      }
    }
  };

  // 1. Server exams first (authoritative when present)
  safeServer.forEach((ex) => putExam(ex, true));

  // 2. Local vault exams (restores any exams created locally when cloud Firestore failed/quota exceeded)
  if (options?.includeCachedVault !== false) {
    const cached = loadLocalExamsVault();
    cached.forEach((ex) => {
      if (!byId.has(String(ex.id))) {
        const normTitle = String(ex.title || '').trim().toLowerCase();
        // Avoid duplicating an exam that already came back from server under a real ID
        if (String(ex.id).startsWith('rev-') && normTitle && titleMap.has(normTitle)) return;
        putExam(ex, false);
      }
    });
  }

  // 3. Built-in official revision models (single active pack OR all grade packs!)
  const packsToMerge: Array<{
    pack: RevisionPack;
    courseId: string;
    courseName?: string;
    groupId?: string;
    groupName?: string;
    branchId?: string;
    trainerId?: string;
  }> = [];

  if (options?.pack && options.courseId) {
    packsToMerge.push({
      pack: options.pack,
      courseId: options.courseId,
      courseName: options.courseName,
      groupId: options.groupId,
      groupName: options.groupName,
      branchId: options.branchId,
      trainerId: options.trainerId
    });
  }
  if (Array.isArray(options?.packs) && options.packs.length > 0) {
    packsToMerge.push(...options.packs);
  }

  for (const cfg of packsToMerge) {
    if (!cfg?.pack || !cfg?.courseId) continue;
    const builtIns = buildBuiltInRevisionModelsExams(cfg.pack, {
      courseId: cfg.courseId,
      courseName: cfg.courseName,
      groupId: cfg.groupId,
      groupName: cfg.groupName,
      branchId: cfg.branchId,
      trainerId: cfg.trainerId
    });
    for (const entry of builtIns) {
      const normTitle = entry.exam.title.trim().toLowerCase();
      // Always keep local questions available in vault for instant preview/broadcast
      saveLocalExamQuestions(entry.exam.id, entry.questions);
      // If a real server exam with the exact same title already exists, keep it; otherwise include built-in model!
      const existingSameTitle = Array.from(byId.values()).find(
        (ex) => String(ex.title || '').trim().toLowerCase() === normTitle
      );
      if (!existingSameTitle) {
        putExam(entry.exam, false);
      } else if (loadLocalExamQuestions(existingSameTitle.id).length === 0) {
        saveLocalExamQuestions(
          existingSameTitle.id,
          entry.questions.map((q) => ({ ...q, examId: existingSameTitle.id }))
        );
      }
    }
  }

  return Array.from(byId.values());
}

/**
 * Extracts natural model number from titles like "Grade 6 ICT Final Revision - Model 10" -> 10
 */
export function extractModelNumberFromTitle(title?: string): number | null {
  if (!title) return null;
  const m = String(title).match(/(?:model|نموذج)\s*#?\s*(\d+)/i);
  if (!m) return null;
  const num = Number(m[1]);
  return Number.isFinite(num) ? num : null;
}
