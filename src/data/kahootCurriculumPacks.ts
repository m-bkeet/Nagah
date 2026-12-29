import { GRADE4_ICT_TERM1_BANK } from './grade4IctTerm1';
import { PREP1_ICT_TERM1_BANK } from './prep1IctTerm1';
import { PREP2_ICT_TERM1_SUMMARIES, PREP2_ICT_TERM1_BANK } from './prep2IctTerm1';
import { SEC1_ICT_TERM1_SUMMARIES, SEC1_ICT_TERM1_BANK } from './sec1IctTerm1';
import {
  GRADE5_ICT_BANK,
  GRADE6_ICT_BANK,
  PREP3_ICT_2027_BANK
} from './grades56Prep3IctBank';
import { SEC2_BACCALAUREATE_BANK } from './sec2BaccalaureateQuestionBank';

import type { QuestionDraftByType } from '../utils/nagahHootHelpers';

export interface KahootQuestionItem {
  id: string;
  type: 'mcq' | 'true_false' | 'fill_blank' | 'short_answer' | 'word_bank' | 'matching' | 'ordering' | 'puzzle' | 'poll';
  question: string;
  questionAr?: string;
  questionEn?: string;
  options: string[];
  optionsAr?: string[];
  optionsEn?: string[];
  correctIndex: number;
  acceptedAnswers?: string[];
  pairs?: Array<{ left: string; right: string }>;
  orderItems?: string[];
  wordBankWords?: string[];
  wordBankAnswers?: string[];
  timeLimit: number;
  timeLimitCustomized?: boolean;
  pointsType: 'normal' | 'double' | 'no_points';
  useSpeed?: boolean;
  explanation: string;
  explanationAr?: string;
  explanationEn?: string;
  hintAr?: string;
  sourceLabel?: string;
  unitLabel?: string;
  lessonLabel?: string;
  difficulty?: 'easy' | 'medium' | 'hard';
  emojiOrTheme?: string;
  category?: string;
  draftByType?: QuestionDraftByType;
}

export interface KahootGamePackage {
  id: string;
  title: string;
  description: string;
  subject: string;
  grade: string;
  coverEmoji?: string;
  timeLimitDefault: number;
  questions: KahootQuestionItem[];
  createdBy?: string;
  createdAt?: string;
}

export type KahootCurriculumGradeKey =
  | 'grade4'
  | 'grade5'
  | 'grade6'
  | 'prep1'
  | 'prep2'
  | 'prep3'
  | 'sec1'
  | 'sec2'
  | 'general';

export interface KahootLibraryDeck extends KahootGamePackage {
  gradeKey: KahootCurriculumGradeKey;
  deckKind: 'lesson' | 'full_term' | 'general';
  lessonId?: string;
}

interface RawBankItem {
  id: string;
  lessonId: string;
  lessonTitle: string;
  questionType: 'mcq' | 'true_false' | 'fill_blanks' | 'short_answer';
  questionText: string;
  questionTextAr?: string;
  options?: string[];
  optionsAr?: string[];
  correctAnswer: string;
  explanation: string;
  explanationAr?: string;
}

function normalizeBilingualBank(
  bank: Array<Omit<RawBankItem, 'lessonTitle'> & { lessonTitle?: string }>,
  summaries: Array<{ lessonId: string; titleAr?: string; titleEn?: string }>
): RawBankItem[] {
  const titleMap = new Map(summaries.map((s) => [s.lessonId, s.titleAr || s.titleEn || s.lessonId]));
  return bank.map((q) => ({
    ...q,
    lessonTitle: q.lessonTitle || titleMap.get(q.lessonId) || q.lessonId
  }));
}

interface GradeBankConfig {
  gradeKey: Exclude<KahootCurriculumGradeKey, 'general'>;
  gradeLabelAr: string;
  subjectLabelAr: string;
  emoji: string;
  questions: RawBankItem[];
}

const GRADE_CONFIGS: GradeBankConfig[] = [
  {
    gradeKey: 'grade4',
    gradeLabelAr: 'الصف الرابع الابتدائي (ICT 4)',
    subjectLabelAr: 'تكنولوجيا المعلومات — Grade 4',
    emoji: '💻',
    questions: GRADE4_ICT_TERM1_BANK
  },
  {
    gradeKey: 'grade5',
    gradeLabelAr: 'الصف الخامس الابتدائي (ICT 5)',
    subjectLabelAr: 'تكنولوجيا المعلومات — Grade 5',
    emoji: '🌐',
    questions: GRADE5_ICT_BANK
  },
  {
    gradeKey: 'grade6',
    gradeLabelAr: 'الصف السادس الابتدائي (ICT 6)',
    subjectLabelAr: 'تكنولوجيا المعلومات والويب — Grade 6',
    emoji: '🤖',
    questions: GRADE6_ICT_BANK
  },
  {
    gradeKey: 'prep1',
    gradeLabelAr: 'أولى إعدادي لغات (Prep 1)',
    subjectLabelAr: 'تكنولوجيا المعلومات وقواعد البيانات — Prep 1',
    emoji: '🗄️',
    questions: PREP1_ICT_TERM1_BANK
  },
  {
    gradeKey: 'prep2',
    gradeLabelAr: 'تانية إعدادي لغات (Prep 2)',
    subjectLabelAr: 'الأنظمة الذكية والويب — Prep 2',
    emoji: '🧠',
    questions: normalizeBilingualBank(PREP2_ICT_TERM1_BANK, PREP2_ICT_TERM1_SUMMARIES)
  },
  {
    gradeKey: 'prep3',
    gradeLabelAr: 'تالتة إعدادي 2027 (AI & Python)',
    subjectLabelAr: 'الذكاء الاصطناعي وبايثون 2027 — Prep 3',
    emoji: '🐍',
    questions: PREP3_ICT_2027_BANK
  },
  {
    gradeKey: 'sec1',
    gradeLabelAr: 'أولى ثانوي 2027 (Programming & AI)',
    subjectLabelAr: 'البرمجة والذكاء الاصطناعي — Sec 1',
    emoji: '⚡',
    questions: normalizeBilingualBank(SEC1_ICT_TERM1_BANK, SEC1_ICT_TERM1_SUMMARIES)
  },
  {
    gradeKey: 'sec2',
    gradeLabelAr: 'تانية ثانوي بكالوريا (Sec 2 AI)',
    subjectLabelAr: 'البرمجة والذكاء الاصطناعي — Sec 2',
    emoji: '🚀',
    questions: SEC2_BACCALAUREATE_BANK
  }
];

function simpleHash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function toKahootItem(
  q: RawBankItem,
  distractorPool: string[],
  isDoublePoints = false
): KahootQuestionItem | null {
  if (q.questionType === 'true_false') {
    const isTrue = /^true|صواب|صح/i.test(q.correctAnswer.trim());
    return {
      id: `kh-${q.id}`,
      type: 'true_false',
      question: q.questionText,
      questionAr: q.questionTextAr,
      options: ['True ✅ (صواب)', 'False ❌ (خطأ)'],
      optionsAr: ['صواب ✅', 'خطأ ❌'],
      correctIndex: isTrue ? 0 : 1,
      timeLimit: 15,
      pointsType: isDoublePoints ? 'double' : 'normal',
      explanation: q.explanation,
      explanationAr: q.explanationAr,
      emojiOrTheme: isTrue ? '✅' : '⚡'
    };
  }

  if (q.questionType === 'mcq' && Array.isArray(q.options) && q.options.length >= 2) {
    const opts = q.options.slice(0, 4);
    let cIdx = opts.findIndex(
      (o) => o.trim().toLowerCase() === q.correctAnswer.trim().toLowerCase()
    );
    if (cIdx < 0) {
      cIdx = opts.findIndex((o) =>
        o.trim().toLowerCase().includes(q.correctAnswer.trim().toLowerCase())
      );
    }
    return {
      id: `kh-${q.id}`,
      type: 'mcq',
      question: q.questionText,
      questionAr: q.questionTextAr,
      options: opts,
      optionsAr: Array.isArray(q.optionsAr) ? q.optionsAr.slice(0, 4) : undefined,
      correctIndex: Math.max(0, cIdx),
      timeLimit: 20,
      pointsType: isDoublePoints ? 'double' : 'normal',
      explanation: q.explanation,
      explanationAr: q.explanationAr,
      emojiOrTheme: '🎯'
    };
  }

  // Keep real fill_blank / short_answer questions graded by the flexible local Arabic/English grader!
  if (q.questionType === 'fill_blanks' && q.correctAnswer.trim()) {
    const ans = q.correctAnswer.trim();
    return {
      id: `kh-${q.id}`,
      type: 'fill_blank',
      question: q.questionText,
      questionAr: q.questionTextAr,
      options: [ans],
      correctIndex: 0,
      acceptedAnswers: [ans],
      timeLimit: 25,
      pointsType: isDoublePoints ? 'double' : 'normal',
      explanation: q.explanation,
      explanationAr: q.explanationAr,
      emojiOrTheme: '✍️'
    };
  }

  if (q.questionType === 'short_answer' && q.correctAnswer.trim() && q.correctAnswer.trim().length <= 80) {
    const ans = q.correctAnswer.trim();
    return {
      id: `kh-${q.id}`,
      type: 'short_answer',
      question: q.questionText,
      questionAr: q.questionTextAr,
      options: [ans],
      correctIndex: 0,
      acceptedAnswers: [ans],
      timeLimit: 30,
      pointsType: isDoublePoints ? 'double' : 'normal',
      explanation: q.explanation,
      explanationAr: q.explanationAr,
      emojiOrTheme: '📝'
    };
  }

  return null;
}

export function buildAllCurriculumKahootDecks(): KahootLibraryDeck[] {
  const decks: KahootLibraryDeck[] = [];

  for (const cfg of GRADE_CONFIGS) {
    const distractorPool = Array.from(
      new Set(
        cfg.questions
          .flatMap((q) => [...(q.options || []), q.correctAnswer])
          .map((s) => s.trim())
          .filter((s) => s.length >= 2 && s.length <= 42)
      )
    );

    // Group questions by lessonId preserving order
    const byLesson = new Map<string, { title: string; items: RawBankItem[] }>();
    for (const q of cfg.questions) {
      const existing = byLesson.get(q.lessonId);
      if (existing) {
        existing.items.push(q);
      } else {
        byLesson.set(q.lessonId, { title: q.lessonTitle, items: [q] });
      }
    }

    const allGradeKahootQuestions: KahootQuestionItem[] = [];

    // 1) Full-term Finale Deck ("جولة شاملة لكل الدروس") placed first per grade
    let lessonCounter = 0;
    const perLessonDecks: KahootLibraryDeck[] = [];

    byLesson.forEach((group, lessonId) => {
      lessonCounter++;
      const converted: KahootQuestionItem[] = [];
      for (const rawQ of group.items) {
        const item = toKahootItem(rawQ, distractorPool, false);
        if (item) {
          converted.push(item);
          allGradeKahootQuestions.push(item);
        }
      }

      // Add a real matching-pairs question whenever the lesson has 3+ distinct short answers/explanations
      const matchCandidates = group.items
        .filter((rq) => rq.correctAnswer && rq.correctAnswer.trim().length >= 2 && rq.correctAnswer.trim().length <= 45 && !/^(true|false|صواب|خطأ|صح)$/i.test(rq.correctAnswer.trim()))
        .map((rq) => ({
          left: rq.questionText.replace(/\?|\؟/g, '').trim().slice(0, 58),
          right: rq.correctAnswer.trim()
        }));
      const uniqueRight = new Set<string>();
      const pickedPairs: Array<{ left: string; right: string }> = [];
      for (const p of matchCandidates) {
        const key = p.right.toLowerCase();
        if (!uniqueRight.has(key) && pickedPairs.length < 4) {
          uniqueRight.add(key);
          pickedPairs.push(p);
        }
      }
      if (pickedPairs.length >= 3) {
        const matchQ: KahootQuestionItem = {
          id: `kh-match-${cfg.gradeKey}-${lessonId}`,
          type: 'matching',
          question: `صِل كل عبارة بالإجابة الصحيحة (${group.title})`,
          options: pickedPairs.map((p) => p.right),
          correctIndex: 0,
          pairs: pickedPairs,
          timeLimit: 35,
          pointsType: 'normal',
          explanation: pickedPairs.map((p) => `${p.left} ← ${p.right}`).join(' | '),
          emojiOrTheme: '🔗'
        };
        converted.push(matchQ);
        allGradeKahootQuestions.push(matchQ);
      }

      // If a lesson had mostly essay questions, supplement with 1–2 relevant items from the unit
      if (converted.length === 0) {
        const fallback = cfg.questions
          .map((rawQ) => toKahootItem(rawQ, distractorPool, false))
          .filter((x): x is KahootQuestionItem => Boolean(x))
          .slice(0, 4);
        converted.push(...fallback);
      }

      if (converted.length > 0) {
        perLessonDecks.push({
          id: `deck-${cfg.gradeKey}-${lessonId}`,
          gradeKey: cfg.gradeKey,
          deckKind: 'lesson',
          lessonId,
          title: group.title,
          description: `تحدي كاهوت مخصص للدرس (${converted.length} أسئلة تفاعلية) — ${cfg.gradeLabelAr}`,
          subject: cfg.subjectLabelAr,
          grade: cfg.gradeLabelAr,
          coverEmoji: lessonCounter % 2 === 0 ? '⚡' : cfg.emoji,
          timeLimitDefault: 20,
          questions: converted
        });
      }
    });

    // Sample up to 18 varied questions across all lessons for the Full-Term Finale
    const step = Math.max(1, Math.floor(allGradeKahootQuestions.length / 18));
    const sampledFinale = allGradeKahootQuestions
      .filter((_, i) => i % step === 0)
      .slice(0, 18)
      .map((q, idx, arr) => ({
        ...q,
        id: `${q.id}-full-${idx}`,
        pointsType: (idx >= arr.length - 2 ? 'double' : 'normal') as 'normal' | 'double'
      }));

    if (sampledFinale.length > 0) {
      decks.push({
        id: `deck-${cfg.gradeKey}-full-term`,
        gradeKey: cfg.gradeKey,
        deckKind: 'full_term',
        title: `🏆 جولة شاملة لكل الدروس — ${cfg.gradeLabelAr}`,
        description: `مراجعة نهائية كاملة تغطي جميع دروس المنهج (${sampledFinale.length} سؤالاً + آخر سؤالين دبل نقاط 🔥)`,
        subject: cfg.subjectLabelAr,
        grade: cfg.gradeLabelAr,
        coverEmoji: '🏆',
        timeLimitDefault: 20,
        questions: sampledFinale
      });
    }

    decks.push(...perLessonDecks);
  }

  return decks;
}

export const KAHOOT_GRADE_FILTER_OPTIONS: Array<{
  key: 'all' | KahootCurriculumGradeKey;
  label: string;
}> = [
  { key: 'all', label: 'كل الصفوف الدراسية' },
  { key: 'grade4', label: 'الصف الرابع الابتدائي (ICT 4)' },
  { key: 'grade5', label: 'الصف الخامس الابتدائي (ICT 5)' },
  { key: 'grade6', label: 'الصف السادس الابتدائي (ICT 6)' },
  { key: 'prep1', label: 'أولى إعدادي لغات (Prep 1)' },
  { key: 'prep2', label: 'تانية إعدادي لغات (Prep 2)' },
  { key: 'prep3', label: 'تالتة إعدادي 2027 (AI & Python)' },
  { key: 'sec1', label: 'أولى ثانوي 2027 (Programming & AI)' },
  { key: 'sec2', label: 'تانية ثانوي بكالوريا (Sec 2)' },
  { key: 'general', label: 'تحديات عامة ومهارات البرمجة' }
];
