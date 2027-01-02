import React, { useState, useMemo } from 'react';
import {
  Printer,
  CheckCircle2,
  XCircle,
  Sparkles,
  FileText,
  Send,
  RotateCcw,
  GripVertical,
  Zap,
  Award,
  Check,
  X,
  HelpCircle
} from 'lucide-react';
import { evaluateAnswerByKeywords } from '../../utils/examAnswerEvaluator';
import {
  renderHighlightedQuestionText,
  SmartQuestionTranslationBox,
  OptionTranslationBadge
} from '../../utils/examKeywordHighlighter';
import { cleanRedundantExplanation } from '../../data/prebakedBilingualExams';

export type ExamPaperStyle = 'nagah_official' | 'review_violet';

export interface PaperQuestion {
  id: string;
  questionType:
    | 'mcq'
    | 'true_false'
    | 'fill_blanks'
    | 'short_answer'
    | 'scientific_term'
    | 'correct_underlined'
    | string;
  questionText: string;
  questionTextAr?: string;
  questionTextEn?: string;
  options?: string[];
  optionsAr?: string[];
  optionsEn?: string[];
  correctAnswer: string;
  underlinedWord?: string;
  underlinedWordAr?: string;
  keywords?: string[];
  marks?: number;
  explanation?: string;
  explanationAr?: string;
  explanationEn?: string;
  lessonTitle?: string;
  unitNumber?: number;
}

export interface SegmentedPaperSections {
  choose: PaperQuestion[];
  trueFalse: PaperQuestion[];
  complete: PaperQuestion[];
  scientificTerm: PaperQuestion[];
  correctUnderlined: PaperQuestion[];
  answer: PaperQuestion[];
  wordBank: string[];
  totalCount: number;
  totalMarks: number;
}

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];

export type GradePaperThemeKey =
  | 'grade4'
  | 'grade5'
  | 'grade6'
  | 'prep1'
  | 'prep2'
  | 'prep3'
  | 'sec1'
  | 'sec2';

export interface GradePaperTheme {
  key: GradePaperThemeKey;
  labelEn: string;
  labelAr: string;
  colorNameEn: string;
  colorNameAr: string;
  primary: string;
  primaryDark: string;
  primarySoft: string;
  secondary: string;
  secondaryText: string;
  accentBar: string;
  markBg: string;
  letterChooseBg: string;
  letterChooseText: string;
  letterTfBg: string;
  letterTfText: string;
  letterCompleteBg: string;
  letterCompleteText: string;
  borderColor: string;
}

export const GRADE_PAPER_THEMES: Record<GradePaperThemeKey, GradePaperTheme> = {
  grade4: {
    key: 'grade4',
    labelEn: 'Grade 4',
    labelAr: 'الصف الرابع',
    colorNameEn: 'Royal Sky',
    colorNameAr: 'أزرق سماوي',
    primary: '#0284c7',
    primaryDark: '#0369a1',
    primarySoft: '#e0f2fe',
    secondary: '#f5bd00',
    secondaryText: '#0f172a',
    accentBar: '#0284c7',
    markBg: '#9cc079',
    letterChooseBg: '#f6da3c',
    letterChooseText: '#0f172a',
    letterTfBg: '#9ec5f0',
    letterTfText: '#0f172a',
    letterCompleteBg: '#92d050',
    letterCompleteText: '#0f172a',
    borderColor: '#0284c7'
  },
  grade5: {
    key: 'grade5',
    labelEn: 'Grade 5',
    labelAr: 'الصف الخامس',
    colorNameEn: 'Emerald',
    colorNameAr: 'زمردي',
    primary: '#059669',
    primaryDark: '#047857',
    primarySoft: '#d1fae5',
    secondary: '#0d9488',
    secondaryText: '#ffffff',
    accentBar: '#0d9488',
    markBg: '#a7f3d0',
    letterChooseBg: '#6ee7b7',
    letterChooseText: '#064e3b',
    letterTfBg: '#5eead4',
    letterTfText: '#134e4a',
    letterCompleteBg: '#34d399',
    letterCompleteText: '#064e3b',
    borderColor: '#059669'
  },
  grade6: {
    key: 'grade6',
    labelEn: 'Grade 6',
    labelAr: 'الصف السادس',
    colorNameEn: 'Indigo',
    colorNameAr: 'نيلي',
    primary: '#4f46e5',
    primaryDark: '#4338ca',
    primarySoft: '#e0e7ff',
    secondary: '#7c3aed',
    secondaryText: '#ffffff',
    accentBar: '#7c3aed',
    markBg: '#c7d2fe',
    letterChooseBg: '#a5b4fc',
    letterChooseText: '#1e1b4b',
    letterTfBg: '#c4b5fd',
    letterTfText: '#2e1065',
    letterCompleteBg: '#818cf8',
    letterCompleteText: '#ffffff',
    borderColor: '#4f46e5'
  },
  prep1: {
    key: 'prep1',
    labelEn: 'Prep 1',
    labelAr: 'الأول الإعدادي',
    colorNameEn: 'Deep Violet',
    colorNameAr: 'بنفسجي ملكي',
    primary: '#5b2ca0',
    primaryDark: '#4a2287',
    primarySoft: '#f3e8ff',
    secondary: '#e62e6b',
    secondaryText: '#ffffff',
    accentBar: '#e62e6b',
    markBg: '#e9d5ff',
    letterChooseBg: '#d8b4fe',
    letterChooseText: '#3b0764',
    letterTfBg: '#f9a8d4',
    letterTfText: '#831843',
    letterCompleteBg: '#c084fc',
    letterCompleteText: '#3b0764',
    borderColor: '#7c4cc4'
  },
  prep2: {
    key: 'prep2',
    labelEn: 'Prep 2',
    labelAr: 'الثاني الإعدادي',
    colorNameEn: 'Copper & Teal',
    colorNameAr: 'نحاسي وتيل',
    primary: '#b45309',
    primaryDark: '#92400e',
    primarySoft: '#fef3c7',
    secondary: '#0f766e',
    secondaryText: '#ffffff',
    accentBar: '#0f766e',
    markBg: '#fde68a',
    letterChooseBg: '#fcd34d',
    letterChooseText: '#78350f',
    letterTfBg: '#5eead4',
    letterTfText: '#115e59',
    letterCompleteBg: '#fbbf24',
    letterCompleteText: '#78350f',
    borderColor: '#b45309'
  },
  prep3: {
    key: 'prep3',
    labelEn: 'Prep 3',
    labelAr: 'الثالث الإعدادي',
    colorNameEn: 'Cyber Cyan',
    colorNameAr: 'سماوي تقني',
    primary: '#0e7490',
    primaryDark: '#155e75',
    primarySoft: '#cffafe',
    secondary: '#0f172a',
    secondaryText: '#ffffff',
    accentBar: '#0f172a',
    markBg: '#a5f3fc',
    letterChooseBg: '#67e8f9',
    letterChooseText: '#164e63',
    letterTfBg: '#cbd5e1',
    letterTfText: '#0f172a',
    letterCompleteBg: '#22d3ee',
    letterCompleteText: '#083344',
    borderColor: '#0e7490'
  },
  sec1: {
    key: 'sec1',
    labelEn: 'Sec 1',
    labelAr: 'الأول الثانوي',
    colorNameEn: 'Midnight & Fuchsia',
    colorNameAr: 'كحلي وفوشيا',
    primary: '#1e3a8a',
    primaryDark: '#1e3a5f',
    primarySoft: '#dbeafe',
    secondary: '#db2777',
    secondaryText: '#ffffff',
    accentBar: '#db2777',
    markBg: '#bfdbfe',
    letterChooseBg: '#93c5fd',
    letterChooseText: '#1e3a8a',
    letterTfBg: '#f9a8d4',
    letterTfText: '#831843',
    letterCompleteBg: '#60a5fa',
    letterCompleteText: '#1e3a8a',
    borderColor: '#1e3a8a'
  },
  sec2: {
    key: 'sec2',
    labelEn: 'Sec 2 Baccalaureate',
    labelAr: 'الثاني الثانوي بكالوريا',
    colorNameEn: 'Imperial Gold',
    colorNameAr: 'كحلي وذهبي',
    primary: '#0f2b5b',
    primaryDark: '#091b3b',
    primarySoft: '#fef9c3',
    secondary: '#d4af37',
    secondaryText: '#0f172a',
    accentBar: '#b48a1e',
    markBg: '#fde68a',
    letterChooseBg: '#facc15',
    letterChooseText: '#0f172a',
    letterTfBg: '#cbd5e1',
    letterTfText: '#0f2b5b',
    letterCompleteBg: '#eab308',
    letterCompleteText: '#0f172a',
    borderColor: '#0f2b5b'
  }
};

export function detectGradeDisplayInfo(rawInput?: string | null): {
  themeKey: keyof typeof GRADE_PAPER_THEMES;
  enLabel: string;
  arLabel: string;
  explicit: boolean;
} {
  const raw = String(rawInput || '').toLowerCase().trim();
  if (!raw) {
    return { themeKey: 'grade4', enLabel: '', arLabel: '', explicit: false };
  }

  // Sec 2 / Baccalaureate
  if (
    raw.includes('sec2') ||
    raw.includes('sec 2') ||
    raw.includes('2nd sec') ||
    raw.includes('second sec') ||
    raw.includes('s2') ||
    raw.includes('bacc') ||
    raw.includes('بكالوريا') ||
    raw.includes('بكلوريا') ||
    raw.includes('ثاني ثانوي') ||
    raw.includes('الثاني الثانوي') ||
    raw.includes('تانية ثانوي') ||
    raw.includes('٢ ثانوي') ||
    raw.includes('2 ثانوي')
  ) {
    return { themeKey: 'sec2', enLabel: '2nd Sec (Baccalaureate)', arLabel: 'الثاني الثانوي (بكالوريا)', explicit: true };
  }
  if (
    raw.includes('sec1') ||
    raw.includes('sec 1') ||
    raw.includes('1st sec') ||
    raw.includes('first sec') ||
    raw.includes('s1') ||
    raw.includes('أول ثانوي') ||
    raw.includes('الأول الثانوي') ||
    raw.includes('اولى ثانوي') ||
    raw.includes('أولى ثانوي') ||
    raw.includes('١ ثانوي') ||
    raw.includes('1 ثانوي') ||
    raw.includes('qureo')
  ) {
    return { themeKey: 'sec1', enLabel: '1st Sec', arLabel: 'الأول الثانوي', explicit: true };
  }
  if (
    raw.includes('prep3') ||
    raw.includes('prep 3') ||
    raw.includes('3rd prep') ||
    raw.includes('third prep') ||
    raw.includes('p3') ||
    raw.includes('ثالث إعدادي') ||
    raw.includes('ثالث اعدادي') ||
    raw.includes('الثالث الإعدادي') ||
    raw.includes('تالتة اعدادي') ||
    raw.includes('تالتة إعدادي') ||
    raw.includes('٣ إعدادي') ||
    raw.includes('3 إعدادي') ||
    raw.includes('3 اعدادي')
  ) {
    return { themeKey: 'prep3', enLabel: '3rd Prep', arLabel: 'الثالث الإعدادي', explicit: true };
  }
  if (
    raw.includes('prep2') ||
    raw.includes('prep 2') ||
    raw.includes('2nd prep') ||
    raw.includes('second prep') ||
    raw.includes('p2') ||
    raw.includes('ثاني إعدادي') ||
    raw.includes('ثاني اعدادي') ||
    raw.includes('الثاني الإعدادي') ||
    raw.includes('تانية اعدادي') ||
    raw.includes('تانية إعدادي') ||
    raw.includes('٢ إعدادي') ||
    raw.includes('2 إعدادي') ||
    raw.includes('2 اعدادي')
  ) {
    return { themeKey: 'prep2', enLabel: '2nd Prep', arLabel: 'الثاني الإعدادي', explicit: true };
  }
  if (
    raw.includes('prep1') ||
    raw.includes('prep 1') ||
    raw.includes('1st prep') ||
    raw.includes('first prep') ||
    raw.includes('p1') ||
    raw.includes('أولى إعدادي') ||
    raw.includes('اولى إعدادي') ||
    raw.includes('أولى اعدادي') ||
    raw.includes('اولى اعدادي') ||
    raw.includes('الأول الإعدادي') ||
    raw.includes('أول إعدادي') ||
    raw.includes('اول اعدادي') ||
    raw.includes('١ إعدادي') ||
    raw.includes('1 إعدادي') ||
    raw.includes('1 اعدادي') ||
    raw.includes('إعدادي') ||
    raw.includes('اعدادي')
  ) {
    return { themeKey: 'prep1', enLabel: '1st Prep', arLabel: 'الأول الإعدادي', explicit: true };
  }
  if (
    raw.includes('grade6') ||
    raw.includes('grade 6') ||
    raw.includes('primary 6') ||
    raw.includes('primary6') ||
    raw.includes('prim 6') ||
    raw.includes('ict6') ||
    raw.includes('ict-6') ||
    raw.includes('ict 6') ||
    raw.includes('g6') ||
    raw.includes('سادس') ||
    raw.includes('ساتة') ||
    raw.includes('سته') ||
    raw.includes('٦ ابتدائي') ||
    raw.includes('6 ابتدائي') ||
    raw === '6'
  ) {
    return { themeKey: 'grade6', enLabel: 'Grade 6', arLabel: 'الصف السادس الابتدائي', explicit: true };
  }
  if (
    raw.includes('grade5') ||
    raw.includes('grade 5') ||
    raw.includes('primary 5') ||
    raw.includes('primary5') ||
    raw.includes('prim 5') ||
    raw.includes('ict5') ||
    raw.includes('ict-5') ||
    raw.includes('ict 5') ||
    raw.includes('g5') ||
    raw.includes('خامس') ||
    raw.includes('خامسة') ||
    raw.includes('خمسة') ||
    raw.includes('٥ ابتدائي') ||
    raw.includes('5 ابتدائي') ||
    raw === '5'
  ) {
    return { themeKey: 'grade5', enLabel: 'Grade 5', arLabel: 'الصف الخامس الابتدائي', explicit: true };
  }
  if (
    raw.includes('grade4') ||
    raw.includes('grade 4') ||
    raw.includes('primary 4') ||
    raw.includes('primary4') ||
    raw.includes('prim 4') ||
    raw.includes('ict4') ||
    raw.includes('ict-4') ||
    raw.includes('ict 4') ||
    raw.includes('g4') ||
    raw.includes('رابع') ||
    raw.includes('رابعة') ||
    raw.includes('ربعة') ||
    raw.includes('٤ ابتدائي') ||
    raw.includes('4 ابتدائي') ||
    raw === '4'
  ) {
    return { themeKey: 'grade4', enLabel: 'Grade 4', arLabel: 'الصف الرابع الابتدائي', explicit: true };
  }

  // Standalone numeric fallback checks (order matters: 6 > 5 > 4)
  if (/(^|[^\d])6([^\d]|$)/.test(raw)) return { themeKey: 'grade6', enLabel: 'Grade 6', arLabel: 'الصف السادس الابتدائي', explicit: true };
  if (/(^|[^\d])5([^\d]|$)/.test(raw)) return { themeKey: 'grade5', enLabel: 'Grade 5', arLabel: 'الصف الخامس الابتدائي', explicit: true };
  if (/(^|[^\d])4([^\d]|$)/.test(raw)) return { themeKey: 'grade4', enLabel: 'Grade 4', arLabel: 'الصف الرابع الابتدائي', explicit: true };

  return { themeKey: 'grade4', enLabel: String(rawInput || '').trim(), arLabel: String(rawInput || '').trim(), explicit: false };
}

export function resolveGradePaperTheme(gradeKeyOrLabel?: string): GradePaperTheme {
  const info = detectGradeDisplayInfo(gradeKeyOrLabel);
  if (info.explicit) {
    return GRADE_PAPER_THEMES[info.themeKey];
  }
  const raw = String(gradeKeyOrLabel || '').toLowerCase().trim();
  if (!raw) return GRADE_PAPER_THEMES.grade4;

  // Check Sec 2 / Baccalaureate first
  if (
    raw.includes('sec2') ||
    raw.includes('sec 2') ||
    raw.includes('s2') ||
    raw.includes('bacc') ||
    raw.includes('eb') ||
    raw.includes('بكالوريا') ||
    raw.includes('ثاني ثانوي') ||
    raw.includes('الثاني الثانوي') ||
    raw.includes('تانية ثانوي')
  ) {
    return GRADE_PAPER_THEMES.sec2;
  }
  if (
    raw.includes('sec1') ||
    raw.includes('sec 1') ||
    raw.includes('s1') ||
    raw.includes('أول ثانوي') ||
    raw.includes('الأول الثانوي') ||
    raw.includes('اولى ثانوي') ||
    raw.includes('أولى ثانوي') ||
    raw.includes('qureo')
  ) {
    return GRADE_PAPER_THEMES.sec1;
  }
  if (
    raw.includes('prep3') ||
    raw.includes('prep 3') ||
    raw.includes('p3') ||
    raw.includes('ثالث إعدادي') ||
    raw.includes('ثالث اعدادي') ||
    raw.includes('الثالث الإعدادي') ||
    raw.includes('تالتة اعدادي') ||
    raw.includes('تالتة إعدادي')
  ) {
    return GRADE_PAPER_THEMES.prep3;
  }
  if (
    raw.includes('prep2') ||
    raw.includes('prep 2') ||
    raw.includes('p2') ||
    raw.includes('ثاني إعدادي') ||
    raw.includes('ثاني اعدادي') ||
    raw.includes('الثاني الإعدادي') ||
    raw.includes('تانية اعدادي') ||
    raw.includes('تانية إعدادي')
  ) {
    return GRADE_PAPER_THEMES.prep2;
  }
  if (
    raw.includes('prep1') ||
    raw.includes('prep 1') ||
    raw.includes('p1') ||
    raw.includes('أولى إعدادي') ||
    raw.includes('اولى إعدادي') ||
    raw.includes('أولى اعدادي') ||
    raw.includes('اولى اعدادي') ||
    raw.includes('الأول الإعدادي') ||
    raw.includes('أول إعدادي') ||
    raw.includes('إعدادي') ||
    raw.includes('اعدادي')
  ) {
    return GRADE_PAPER_THEMES.prep1;
  }
  if (
    raw.includes('grade6') ||
    raw.includes('grade 6') ||
    raw.includes('ict6') ||
    raw.includes('ict-6') ||
    raw.includes('ict 6') ||
    raw.includes('g6') ||
    raw.includes('سادس') ||
    raw.includes('ساتة') ||
    raw === '6'
  ) {
    return GRADE_PAPER_THEMES.grade6;
  }
  if (
    raw.includes('grade5') ||
    raw.includes('grade 5') ||
    raw.includes('ict5') ||
    raw.includes('ict-5') ||
    raw.includes('ict 5') ||
    raw.includes('g5') ||
    raw.includes('خامس') ||
    raw.includes('خامسة') ||
    raw === '5'
  ) {
    return GRADE_PAPER_THEMES.grade5;
  }
  if (
    raw.includes('grade4') ||
    raw.includes('grade 4') ||
    raw.includes('ict4') ||
    raw.includes('ict-4') ||
    raw.includes('ict 4') ||
    raw.includes('g4') ||
    raw.includes('رابع') ||
    raw.includes('رابعة') ||
    raw === '4'
  ) {
    return GRADE_PAPER_THEMES.grade4;
  }

  // Numeric fallback checks (order matters)
  if (/\b6\b/.test(raw)) return GRADE_PAPER_THEMES.grade6;
  if (/\b5\b/.test(raw)) return GRADE_PAPER_THEMES.grade5;
  if (/\b4\b/.test(raw)) return GRADE_PAPER_THEMES.grade4;

  return GRADE_PAPER_THEMES.grade4;
}

/**
 * Selects a balanced 15-question / 15-mark exam sheet (4 Choose + 4 T/F + 4 Complete + 3 Answer)
 * spreading evenly across available lessons/units (Unit 1 + Unit 2) when the pool is larger.
 */
export function isScientificTermQuestion(q: PaperQuestion): boolean {
  return String(q.questionType || '').toLowerCase().trim() === 'scientific_term';
}

export function isCorrectUnderlinedQuestion(q: PaperQuestion): boolean {
  return String(q.questionType || '').toLowerCase().trim() === 'correct_underlined';
}

export function renderStatementWithRedUnderline(
  statement: string,
  underlinedWord?: string,
  keywords?: string[],
  opts?: { printMode?: boolean }
): React.ReactNode {
  const text = String(statement || '');
  const target = String(underlinedWord || '').trim();
  if (!text || !target) {
    return renderHighlightedQuestionText(text, keywords, opts);
  }
  const lowText = text.toLowerCase();
  const lowTarget = target.toLowerCase();
  const idx = lowText.indexOf(lowTarget);
  if (idx < 0) {
    return renderHighlightedQuestionText(text, keywords, opts);
  }
  const before = text.slice(0, idx);
  const match = text.slice(idx, idx + target.length);
  const after = text.slice(idx + target.length);
  return (
    <>
      {before}
      <span
        className={
          opts?.printMode
            ? 'font-black underline decoration-2 underline-offset-4 decoration-red-600 text-red-700'
            : 'font-black underline decoration-2 underline-offset-4 decoration-red-600 text-red-600 dark:text-red-400 bg-red-50/90 dark:bg-red-950/40 px-1 rounded'
        }
      >
        {match}
      </span>
      {after}
    </>
  );
}

export function isCompletePaperQuestion(q: PaperQuestion): boolean {
  const t = String(q.questionType || '').toLowerCase().trim();
  if (
    t === 'fill_blanks' ||
    t === 'fill_in_blanks' ||
    t === 'fill_in_blank' ||
    t === 'fill_in_the_blanks' ||
    t === 'fill' ||
    t === 'complete' ||
    t === 'word_bank' ||
    t === 'blank'
  ) {
    return true;
  }
  if (t === 'mcq' || t === 'true_false' || t === 'scientific_term' || t === 'correct_underlined') return false;
  const txt = String(q.questionText || '');
  return /(\.{3,}|_{2,}|…{2,})/.test(txt);
}

/**
 * Selects a balanced 15-question / 15-mark exam sheet (4 Choose + 4 T/F + 4 Complete + 3 Answer)
 * when strict15 is enabled, OR preserves ALL questions in the uploaded exam when strict15 is false.
 */
export function buildStandard15MarkPaper(
  allQuestions: PaperQuestion[],
  opts?: { strict15?: boolean; unitFilter?: number | 'all'; extraWordBank?: string[] }
): SegmentedPaperSections {
  const unitFilter = opts?.unitFilter;
  const strict15 = opts?.strict15 !== false;

  const sourcePool =
    unitFilter && unitFilter !== 'all'
      ? allQuestions.filter(q => Number(q.unitNumber) === Number(unitFilter))
      : allQuestions;

  const pool = sourcePool.length >= 4 ? sourcePool : allQuestions;

  const spreadPick = (items: PaperQuestion[], target: number): PaperQuestion[] => {
    if (!strict15) return items;
    if (items.length <= target) return items;
    // Spread across units/lessons evenly
    const byUnit = new Map<string, PaperQuestion[]>();
    items.forEach(item => {
      const key = `${item.unitNumber || 0}-${item.lessonTitle || ''}`;
      if (!byUnit.has(key)) byUnit.set(key, []);
      byUnit.get(key)!.push(item);
    });
    const buckets = Array.from(byUnit.values());
    const result: PaperQuestion[] = [];
    let round = 0;
    while (result.length < target && round < 10) {
      let added = false;
      for (const bucket of buckets) {
        if (bucket[round] && result.length < target) {
          result.push(bucket[round]);
          added = true;
        }
      }
      if (!added) break;
      round++;
    }
    return result;
  };

  const mcqPool = pool.filter(q => String(q.questionType || '').toLowerCase() === 'mcq');
  const tfPool = pool.filter(q => String(q.questionType || '').toLowerCase() === 'true_false');
  const sciTermPool = pool.filter(q => isScientificTermQuestion(q));
  const correctPool = pool.filter(q => isCorrectUnderlinedQuestion(q));
  const fillPool = pool.filter(q => isCompletePaperQuestion(q));
  const ansPool = pool.filter(
    q =>
      String(q.questionType || '').toLowerCase() !== 'mcq' &&
      String(q.questionType || '').toLowerCase() !== 'true_false' &&
      !isScientificTermQuestion(q) &&
      !isCorrectUnderlinedQuestion(q) &&
      !isCompletePaperQuestion(q)
  );

  const choose = spreadPick(mcqPool, 4);
  const trueFalse = spreadPick(tfPool, 4);
  const scientificTerm = strict15 ? spreadPick(sciTermPool, 5) : sciTermPool;
  const correctUnderlined = strict15 ? spreadPick(correctPool, 5) : correctPool;
  const complete = spreadPick(fillPool, 4);
  const answer = spreadPick(ansPool, 3);

  // Build shuffled Word Bank from:
  // 1) extraWordBank (exam-level word bank extracted from PDF)
  // 2) q.options on every complete question (pdfExamParser + Gemini store the box words here!)
  // 3) q.correctAnswer on complete questions (excluding placeholders like "—")
  const bankCandidates: string[] = [];
  const addBankItem = (rawVal?: string) => {
    const cleaned = String(rawVal || '').trim();
    if (!cleaned || cleaned === '—' || cleaned === '-' || cleaned.length > 55) return;
    if (/model answer|إجابة مقالية/i.test(cleaned)) return;
    // Split pipe-delimited variants into primary token only if concise
    if (cleaned.includes('|')) {
      const first = cleaned.split('|')[0].trim();
      if (first && first.length <= 45) bankCandidates.push(first);
      return;
    }
    bankCandidates.push(cleaned);
  };

  if (Array.isArray(opts?.extraWordBank)) {
    opts!.extraWordBank!.forEach(addBankItem);
  }
  complete.forEach(q => {
    if (Array.isArray(q.options)) {
      q.options.forEach(addBankItem);
    }
  });
  complete.forEach(q => {
    addBankItem(q.correctAnswer);
  });

  // Case-insensitive deduplication preserving original display casing
  const seenLower = new Set<string>();
  const uniqueBank: string[] = [];
  for (const w of bankCandidates) {
    const key = w.toLowerCase();
    if (!seenLower.has(key)) {
      seenLower.add(key);
      uniqueBank.push(w);
    }
  }
  // Deterministic gentle shuffle so words aren't in exact question order
  const wordBank = [...uniqueBank].sort((a, b) => a.length - b.length || a.localeCompare(b));

  const totalCount =
    choose.length +
    trueFalse.length +
    scientificTerm.length +
    correctUnderlined.length +
    complete.length +
    answer.length;
  const totalMarks = strict15 && totalCount === 15
    ? 15
    : [...choose, ...trueFalse, ...scientificTerm, ...correctUnderlined, ...complete, ...answer].reduce(
        (sum, q) => sum + (strict15 ? 1 : Number(q.marks) || 1),
        0
      );

  return {
    choose,
    trueFalse,
    scientificTerm,
    correctUnderlined,
    complete,
    answer,
    wordBank,
    totalCount,
    totalMarks
  };
}

interface PrintableInteractiveExamPaperProps {
  title: string;
  subtitle?: string;
  gradeLabel?: string;
  gradeKey?: string;
  groupName?: string;
  extraWordBank?: string[];
  wordBankTranslations?: Record<string, string>;
  highlightedQuestionId?: string | null;
  defaultLanguage?: 'en' | 'ar';
  durationMinutes?: number;
  questions: PaperQuestion[];
  studentName?: string;
  onStudentNameChange?: (name: string) => void;
  studentAnswers: Record<string, string>;
  onAnswerChange: (questionId: string, value: string) => void;
  onSubmitPaper?: () => void;
  onRetake?: () => void;
  onLaunchLab?: () => void;
  isSubmitted?: boolean;
  isPreviewMode?: boolean;
  isSubmitting?: boolean;
  strict15Marks?: boolean;
  defaultStyle?: ExamPaperStyle;
  centerName?: string;
  logoUrl?: string;
  scoreOverride?: { score: number; totalMarks: number; percentage: number; rating?: string } | null;
  reviewByQuestionText?: Record<string, { isCorrect: boolean; correctAnswer?: string; marksEarned?: number; marksTotal?: number; explanation?: string }>;
  reviewByQuestionId?: Record<string, { isCorrect: boolean; correctAnswer?: string; marksEarned?: number; marksTotal?: number; explanation?: string }>;
  language?: 'en' | 'ar';
  onLanguageChange?: (lang: 'en' | 'ar') => void;
  allowBlankPrint?: boolean;
  readOnly?: boolean;
  hideToolbar?: boolean;
  openExplanationsOverride?: Record<string, boolean>;
  onToggleExplanation?: (qId: string) => void;
}

export const PrintableInteractiveExamPaper: React.FC<PrintableInteractiveExamPaperProps> = ({
  title,
  subtitle,
  gradeLabel,
  gradeKey,
  groupName,
  extraWordBank,
  wordBankTranslations,
  highlightedQuestionId = null,
  defaultLanguage = 'en',
  language,
  onLanguageChange,
  durationMinutes = 15,
  questions,
  studentName = '',
  onStudentNameChange,
  studentAnswers,
  onAnswerChange,
  onSubmitPaper,
  onRetake,
  onLaunchLab,
  isSubmitted = false,
  isPreviewMode = false,
  isSubmitting = false,
  strict15Marks = true,
  defaultStyle = 'nagah_official',
  centerName = 'Nagah Training & Consulting',
  logoUrl = '/logo.png',
  scoreOverride = null,
  reviewByQuestionText,
  reviewByQuestionId,
  allowBlankPrint = true,
  readOnly = false,
  hideToolbar = false,
  openExplanationsOverride,
  onToggleExplanation
}) => {
  const [paperStyle, setPaperStyle] = useState<ExamPaperStyle>(defaultStyle);
  const [internalPaperLang, setInternalPaperLang] = useState<'en' | 'ar'>(defaultLanguage);
  const paperLang = language ?? internalPaperLang;
  const handleSetPaperLang = (next: 'en' | 'ar') => {
    setInternalPaperLang(next);
    onLanguageChange?.(next);
  };
  const [selectedBankWord, setSelectedBankWord] = useState<string | null>(null);
  const [draggingWord, setDraggingWord] = useState<string | null>(null);
  const [dragOverQuestionId, setDragOverQuestionId] = useState<string | null>(null);
  const [blankPrintMode, setBlankPrintMode] = useState<boolean>(false);
  const [openExplanations, setOpenExplanations] = useState<Record<string, boolean>>({});
  const [hoveredChoiceKey, setHoveredChoiceKey] = useState<string | null>(null);
  const isExplanationOpen = (qId: string) => Boolean(openExplanations[qId] || openExplanationsOverride?.[qId]);
  const toggleQuestionExplanation = (qId: string) => {
    const next = !isExplanationOpen(qId);
    setOpenExplanations(prev => ({ ...prev, [qId]: next }));
    onToggleExplanation?.(qId);
  };

  // Default is strictly English (Languages / لغات), switchable instantly via EN | عربي toggle
  const isEn = paperLang === 'en';
  const gradeSourceCombined = [gradeKey, gradeLabel, groupName, subtitle, title].filter(Boolean).join(' • ');
  const detectedGrade = useMemo(
    () => detectGradeDisplayInfo(gradeKey || gradeLabel || title || subtitle || groupName),
    [gradeKey, gradeLabel, groupName, subtitle, title]
  );
  const displayGradeLabel = useMemo(() => {
    const direct = detectGradeDisplayInfo(gradeKey || gradeLabel);
    if (direct.explicit) return isEn ? direct.enLabel : direct.arLabel;
    const fromAll = detectGradeDisplayInfo(gradeSourceCombined);
    if (fromAll.explicit) return isEn ? fromAll.enLabel : fromAll.arLabel;
    return String(gradeLabel || gradeKey || '').trim() || (isEn ? '—' : '—');
  }, [gradeKey, gradeLabel, gradeSourceCombined, isEn]);

  const theme = useMemo(
    () => resolveGradePaperTheme(detectedGrade.explicit ? (gradeKey || gradeLabel || title || subtitle || groupName) : gradeSourceCombined),
    [detectedGrade.explicit, gradeKey, gradeLabel, groupName, subtitle, title, gradeSourceCombined]
  );

  const sections = useMemo(() => {
    return buildStandard15MarkPaper(questions, { strict15: strict15Marks, extraWordBank });
  }, [questions, strict15Marks, extraWordBank]);

  const allPaperQuestions = useMemo(
    () => [
      ...sections.choose,
      ...sections.trueFalse,
      ...sections.scientificTerm,
      ...sections.correctUnderlined,
      ...sections.complete,
      ...sections.answer
    ],
    [sections]
  );

  const secNums = useMemo(() => {
    let n = 1;
    const choose = sections.choose.length > 0 ? n++ : 0;
    const trueFalse = sections.trueFalse.length > 0 ? n++ : 0;
    const scientificTerm = sections.scientificTerm.length > 0 ? n++ : 0;
    const correctUnderlined = sections.correctUnderlined.length > 0 ? n++ : 0;
    const complete = sections.complete.length > 0 ? n++ : 0;
    const answer = sections.answer.length > 0 ? n++ : 0;
    return { choose, trueFalse, scientificTerm, correctUnderlined, complete, answer };
  }, [sections]);

  // Local + server-review grading map (respects authoritative answerReview when server stripped keys!)
  const grading = useMemo(() => {
    if (!isSubmitted) return null;
    let earned = 0;
    let total = 0;
    const map: Record<string, { isCorrect: boolean; earned: number; total: number; feedback?: string; correctAnswer?: string; explanation?: string }> = {};
    for (const q of allPaperQuestions) {
      const qMax = strict15Marks ? 1 : Number(q.marks) || 1;
      total += qMax;
      const srvRev = reviewByQuestionId?.[q.id] || reviewByQuestionText?.[q.questionText];
      if (srvRev) {
        const srvTotal = Number(srvRev.marksTotal) || qMax;
        const srvEarned = srvRev.marksEarned !== undefined ? Number(srvRev.marksEarned) : (srvRev.isCorrect ? srvTotal : 0);
        const scaledEarned = strict15Marks ? (srvRev.isCorrect ? 1 : Math.round((srvEarned / Math.max(srvTotal, 1)) * 10) / 10) : srvEarned;
        earned += scaledEarned;
        map[q.id] = {
          isCorrect: Boolean(srvRev.isCorrect),
          earned: Math.round(scaledEarned * 10) / 10,
          total: strict15Marks ? 1 : srvTotal,
          feedback: srvRev.explanation,
          correctAnswer: srvRev.correctAnswer || q.correctAnswer,
          explanation: srvRev.explanation || q.explanation
        };
        continue;
      }
      const ans = (studentAnswers[q.id] || '').trim();
      const evalRes = evaluateAnswerByKeywords({ ...q, marks: qMax }, ans);
      const qEarned = Math.min(qMax, Number(evalRes.marksEarned) || (evalRes.isCorrect ? qMax : 0));
      earned += qEarned;
      map[q.id] = {
        isCorrect: evalRes.isCorrect,
        earned: Math.round(qEarned * 10) / 10,
        total: qMax,
        feedback: evalRes.feedback,
        correctAnswer: q.correctAnswer,
        explanation: q.explanation
      };
    }
    const finalEarned = scoreOverride ? scoreOverride.score : Math.round(earned * 10) / 10;
    const finalTotal = scoreOverride ? scoreOverride.totalMarks : total || 15;
    const pct = scoreOverride ? scoreOverride.percentage : Math.round((finalEarned / Math.max(finalTotal, 1)) * 100);
    const rating =
      scoreOverride?.rating ||
      (pct >= 90 ? (isEn ? 'Excellent' : 'ممتاز') : pct >= 80 ? (isEn ? 'Very Good' : 'جيد جداً') : pct >= 65 ? (isEn ? 'Good' : 'جيد') : pct >= 50 ? (isEn ? 'Pass' : 'مقبول') : isEn ? 'Review' : 'يحتاج مراجعة');
    return { map, earned: finalEarned, total: finalTotal, pct, rating };
  }, [isSubmitted, allPaperQuestions, studentAnswers, strict15Marks, scoreOverride, isEn, reviewByQuestionId, reviewByQuestionText]);

  const answeredCount = useMemo(() => {
    return allPaperQuestions.filter(q => String(studentAnswers[q.id] || '').trim().length > 0).length;
  }, [allPaperQuestions, studentAnswers]);

  const usedWordsSet = useMemo(() => {
    const s = new Set<string>();
    sections.complete.forEach(q => {
      const v = (studentAnswers[q.id] || '').trim().toLowerCase();
      if (v) s.add(v);
    });
    return s;
  }, [sections.complete, studentAnswers]);

  const handlePrintBlank = () => {
    setBlankPrintMode(true);
    setTimeout(() => {
      window.print();
      setTimeout(() => setBlankPrintMode(false), 400);
    }, 80);
  };

  const handlePrintCurrent = () => {
    setBlankPrintMode(false);
    setTimeout(() => {
      window.print();
    }, 60);
  };

  const handleSelectBlank = (qId: string, wordToUse?: string) => {
    if (readOnly || isSubmitted) return;
    const word = wordToUse ?? selectedBankWord;
    if (!word) return;
    onAnswerChange(qId, word);
    setSelectedBankWord(null);
  };

  const isOptionSelected = (q: PaperQuestion, opt: string, optIdx?: number) => {
    const cur = (studentAnswers[q.id] || '').trim().toLowerCase();
    if (!cur) return false;
    if (cur === opt.trim().toLowerCase()) return true;
    if (optIdx !== undefined && optIdx >= 0) {
      const arOpt = String(q.optionsAr?.[optIdx] || '').trim().toLowerCase();
      const enOpt = String(q.optionsEn?.[optIdx] || '').trim().toLowerCase();
      if ((arOpt && cur === arOpt) || (enOpt && cur === enOpt)) return true;
    }
    return false;
  };

  const isTrueSelected = (q: PaperQuestion) => {
    const cur = (studentAnswers[q.id] || '').trim().toLowerCase();
    return cur === 'true' || cur === 'صح' || cur === '✓' || cur === 't';
  };

  const isFalseSelected = (q: PaperQuestion) => {
    const cur = (studentAnswers[q.id] || '').trim().toLowerCase();
    return cur === 'false' || cur === 'خطأ' || cur === 'x' || cur === '✗' || cur === 'f';
  };

  const normalizeTfStoreValue = (q: PaperQuestion, pickTrue: boolean) => {
    const opts = Array.isArray(q.options) ? q.options : [];
    if (opts.length >= 2) {
      return pickTrue ? opts[0] : opts[1];
    }
    return isEn ? (pickTrue ? 'True' : 'False') : pickTrue ? 'صح' : 'خطأ';
  };

  const isViolet = paperStyle === 'review_violet';

  // Option cell tinting matching 2026________4_____1_5584f088.pdf
  const getOfficialOptionTint = (idx: number) => {
    if (idx === 0) return 'bg-[#d8e8c8]'; // soft sage green
    if (idx === 1) return 'bg-[#f8efc8]'; // soft warm yellow
    if (idx === 2) return 'bg-[#dae6f2]'; // soft sky blue
    return 'bg-[#efe6f7]'; // soft lavender
  };

  return (
    <div className="w-full space-y-4">
      {/* Inline Print Styles — clean A4 output with zero app chrome */}
      <style>{`
        @media print {
          body * { visibility: hidden !important; }
          #nagah-printable-exam-sheet, #nagah-printable-exam-sheet * {
            visibility: visible !important;
          }
          #nagah-printable-exam-sheet {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            margin: 0 !important;
            padding: 10mm 12mm !important;
            box-shadow: none !important;
            border: none !important;
            background: #ffffff !important;
            color: #0f172a !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          .nagah-no-print { display: none !important; }
          @page { size: A4 portrait; margin: 6mm; }
        }
      `}</style>

      {/* Non-Print Control Toolbar */}
      {!hideToolbar && (
        <div
          dir={isEn ? 'ltr' : 'rtl'}
          className="nagah-no-print flex flex-wrap items-center justify-between gap-2.5 p-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm"
        >
          {/* Style Template Switcher + Active Grade Color Identity + EN/AR Toggle */}
          <div className="flex items-center gap-2 flex-wrap">
            {/* Grade Color Identity Pill */}
            <span
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[11px] font-black border shadow-2xs"
              style={{
                backgroundColor: theme.primarySoft,
                borderColor: theme.primary,
                color: theme.primaryDark
              }}
              title={isEn ? 'Course Color Identity (shared across all groups)' : 'الهوية اللونية للصف (موحدة لكل مجموعات الدورة)'}
            >
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0 ring-1 ring-black/10"
                style={{ backgroundColor: theme.primary }}
              />
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0 -ml-1 ring-1 ring-white"
                style={{ backgroundColor: theme.secondary }}
              />
              <span>{isEn ? `${theme.labelEn} · ${theme.colorNameEn}` : `${theme.labelAr} · ${theme.colorNameAr}`}</span>
            </span>

            {/* EN | عربي Toggle (English/Languages Default) */}
            <div className="inline-flex items-center rounded-xl border border-slate-300 dark:border-slate-700 overflow-hidden bg-slate-100 dark:bg-slate-800 p-0.5">
              <button
                type="button"
                onClick={() => handleSetPaperLang('en')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-black transition-all cursor-pointer ${
                  isEn
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => handleSetPaperLang('ar')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-black transition-all cursor-pointer ${
                  !isEn
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                }`}
              >
                عربي
              </button>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setPaperStyle('nagah_official')}
                className={`px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold transition-all cursor-pointer border ${
                  paperStyle === 'nagah_official'
                    ? 'text-white shadow-sm'
                    : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-100'
                }`}
                style={
                  paperStyle === 'nagah_official'
                    ? { backgroundColor: theme.primary, borderColor: theme.primary }
                    : undefined
                }
              >
                {isEn ? 'Official Sheet' : 'القالب الرسمي'}
              </button>
              <button
                type="button"
                onClick={() => setPaperStyle('review_violet')}
                className={`px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold transition-all cursor-pointer border ${
                  paperStyle === 'review_violet'
                    ? 'text-white shadow-sm'
                    : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-100'
                }`}
                style={
                  paperStyle === 'review_violet'
                    ? { backgroundColor: theme.accentBar, borderColor: theme.accentBar }
                    : undefined
                }
              >
                {isEn ? 'Booklet Style' : 'قالب المراجعة'}
              </button>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2 flex-wrap">
            {!isSubmitted && (
              <span className="px-2.5 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-[11px] font-bold text-slate-600 dark:text-slate-300 tabular-nums">
                {isEn ? `Answered: ${answeredCount}/${sections.totalCount}` : `تمت الإجابة: ${answeredCount} / ${sections.totalCount}`}
              </span>
            )}
            {allowBlankPrint && (
              <button
                type="button"
                onClick={handlePrintBlank}
                className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-bold flex items-center gap-1.5 cursor-pointer border border-slate-200 dark:border-slate-700"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>{isEn ? 'Blank PDF' : 'طباعة فارغة (PDF)'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={handlePrintCurrent}
              className="px-3 py-1.5 rounded-xl text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-sm hover:opacity-95"
              style={{ backgroundColor: theme.primary }}
            >
              <Printer className="w-3.5 h-3.5" />
              <span>
                {isSubmitted
                  ? isEn ? 'Print Graded PDF' : 'طباعة المصححة (PDF)'
                  : isEn ? 'Print PDF' : 'طباعة الورقة (PDF)'}
              </span>
            </button>
            {onLaunchLab && (
              <button
                type="button"
                onClick={onLaunchLab}
                className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer shadow-sm"
              >
                <Zap className="w-3.5 h-3.5" />
                <span>{isEn ? 'Launch in Lab' : 'تشغيل بالمعمل'}</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* ==================== THE ACTUAL EXAM PAPER SHEET ==================== */}
      <div
        id="nagah-printable-exam-sheet"
        dir={isEn ? 'ltr' : 'rtl'}
        className={`mx-auto max-w-[820px] bg-white text-slate-900 rounded-xl shadow-2xl border border-slate-300 p-4 sm:p-8 print:rounded-none print:shadow-none print:border-0 relative ${
          blankPrintMode ? 'overflow-hidden' : 'overflow-visible'
        }`}
        style={{ fontFamily: isEn ? 'Arial, "Plus Jakarta Sans", sans-serif' : '"Cairo", Arial, sans-serif' }}
      >
        {/* Subtle Red Graded Stamp Overlay on Top Corner when Submitted */}
        {isSubmitted && grading && !blankPrintMode && (
          <div
            className="pointer-events-none absolute top-4 right-4 sm:top-6 sm:right-6 z-20 -rotate-12 border-[3px] border-double rounded-full w-24 h-24 sm:w-28 sm:h-28 flex flex-col items-center justify-center bg-white/80 backdrop-blur-[1px] shadow-sm"
            style={{
              borderColor: grading.pct >= 50 ? '#dc2626' : '#991b1b',
              color: grading.pct >= 50 ? '#dc2626' : '#991b1b'
            }}
          >
            <span className="text-[9px] font-black tracking-widest uppercase">
              {isEn ? 'GRADED' : 'مُصحّح'}
            </span>
            <span className="text-xl sm:text-2xl font-black leading-none tabular-nums">
              {grading.earned}/{grading.total}
            </span>
            <span className="text-[9px] font-extrabold mt-0.5">{grading.rating}</span>
          </div>
        )}

        {/* ---------- HEADER STYLE 1: OFFICIAL NAGAH TEMPLATE (2026________4_____1_5584f088.pdf) ---------- */}
        {!isViolet ? (
          <div className="mb-4">
            <div className="flex items-center justify-between gap-2 sm:gap-4">
              {/* Left Logo */}
              <div className="shrink-0 w-14 h-14 sm:w-20 sm:h-20 flex flex-col items-center justify-center">
                <img
                  src={logoUrl}
                  alt={centerName}
                  onError={e => {
                    (e.currentTarget as HTMLImageElement).src = '/logo.svg';
                  }}
                  className="w-12 h-12 sm:w-16 sm:h-16 object-contain rounded-full"
                />
              </div>

              {/* Center Header Table: Name / Grade / Mark Box (Grade-Themed Identity) */}
              <div
                className="flex-1 min-w-0 border-2 overflow-hidden text-xs sm:text-sm"
                style={{ borderColor: theme.primaryDark }}
              >
                <div className="grid grid-cols-12">
                  {/* Name Label */}
                  <div
                    className="col-span-3 sm:col-span-2 text-white font-black px-2 py-1.5 sm:py-2 border-b border-r flex items-center justify-center"
                    style={{ backgroundColor: theme.primary, borderColor: theme.primaryDark }}
                  >
                    {isEn ? 'Name' : 'الاسم'}
                  </div>
                  {/* Name Value */}
                  <div
                    className="col-span-5 sm:col-span-6 bg-white px-2 py-1 sm:py-1.5 border-b border-r flex items-center"
                    style={{ borderColor: theme.primaryDark }}
                  >
                    {blankPrintMode || readOnly || isSubmitted ? (
                      <span className="font-bold text-slate-900 truncate w-full text-center">
                        {blankPrintMode ? '' : studentName || (isEn ? '..........................' : '..........................')}
                      </span>
                    ) : (
                      <input
                        type="text"
                        value={studentName}
                        onChange={e => onStudentNameChange?.(e.target.value)}
                        placeholder={isEn ? 'Write your name here...' : 'اكتب اسمك هنا...'}
                        className="w-full text-center font-bold text-slate-900 bg-transparent focus:outline-none focus:bg-amber-50 rounded px-1"
                      />
                    )}
                  </div>
                  {/* Mark Box spanning 2 rows */}
                  <div
                    className="col-span-4 sm:col-span-4 row-span-2 px-2 py-1.5 flex flex-col items-center justify-between gap-1"
                    style={{ backgroundColor: theme.markBg }}
                  >
                    <div
                      className="w-16 sm:w-20 h-7 sm:h-8 bg-white border flex items-center justify-center font-black text-base sm:text-lg text-red-600 tabular-nums"
                      style={{ borderColor: theme.primaryDark }}
                    >
                      {!blankPrintMode && isSubmitted && grading ? grading.earned : ''}
                    </div>
                    <div className="flex items-center justify-center gap-2 w-full">
                      <span className="font-bold text-slate-900 text-[11px] sm:text-xs">{isEn ? 'Mark' : 'الدرجة'}</span>
                      <span className="font-black text-red-600 text-base sm:text-lg tabular-nums">
                        {sections.totalMarks}
                      </span>
                    </div>
                  </div>
                  {/* Grade Label */}
                  <div
                    className="col-span-3 sm:col-span-2 font-black px-2 py-1.5 border-r flex items-center justify-center"
                    style={{
                      backgroundColor: theme.secondary,
                      color: theme.secondaryText,
                      borderColor: theme.primaryDark
                    }}
                  >
                    {isEn ? 'Grade' : 'الصف'}
                  </div>
                  {/* Grade Value (+ Group if available) */}
                  <div
                    className="col-span-5 sm:col-span-6 bg-white px-2 py-1.5 border-r flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 font-black text-slate-900 text-[11px] sm:text-xs"
                    style={{ borderColor: theme.primaryDark }}
                  >
                    <span>{displayGradeLabel}</span>
                    {groupName && !blankPrintMode && (
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-300">
                        {groupName}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Right Logo */}
              <div className="shrink-0 w-14 h-14 sm:w-20 sm:h-20 flex flex-col items-center justify-center">
                <img
                  src={logoUrl}
                  alt={centerName}
                  onError={e => {
                    (e.currentTarget as HTMLImageElement).src = '/logo.svg';
                  }}
                  className="w-12 h-12 sm:w-16 sm:h-16 object-contain rounded-full"
                />
              </div>
            </div>

            {/* Center Clock Stamp matching uploaded template */}
            <div className="flex flex-col items-center justify-center mt-2">
              <div className="relative w-28 h-12 flex items-center justify-center">
                <svg viewBox="0 0 120 56" className="w-28 h-12">
                  <ellipse cx="60" cy="28" rx="54" ry="24" fill="#ffffff" stroke={theme.primary} strokeWidth="1.6" strokeDasharray="3 2" />
                  <ellipse cx="60" cy="28" rx="46" ry="19" fill="none" stroke={theme.primaryDark} strokeWidth="1" />
                  <line x1="60" y1="6" x2="60" y2="12" stroke={theme.primaryDark} strokeWidth="1.5" />
                  <line x1="60" y1="44" x2="60" y2="50" stroke={theme.primaryDark} strokeWidth="1.5" />
                  <line x1="10" y1="28" x2="18" y2="28" stroke={theme.primaryDark} strokeWidth="1.5" />
                  <line x1="102" y1="28" x2="110" y2="28" stroke={theme.primaryDark} strokeWidth="1.5" />
                  <line x1="25" y1="12" x2="31" y2="16" stroke={theme.primaryDark} strokeWidth="1.2" />
                  <line x1="95" y1="12" x2="89" y2="16" stroke={theme.primaryDark} strokeWidth="1.2" />
                  <line x1="25" y1="44" x2="31" y2="40" stroke={theme.primaryDark} strokeWidth="1.2" />
                  <line x1="95" y1="44" x2="89" y2="40" stroke={theme.primaryDark} strokeWidth="1.2" />
                  <text x="60" y="34" textAnchor="middle" fill="#dc2626" fontSize="18" fontWeight="900" fontFamily="Arial, sans-serif">
                    {durationMinutes} M
                  </text>
                </svg>
              </div>
              {subtitle && (
                <p className="text-[11px] font-bold text-slate-600 text-center -mt-0.5">{subtitle}</p>
              )}
            </div>
          </div>
        ) : (
          /* ---------- HEADER STYLE 2: BOOKLET REVIEW STYLE (Themed per Grade) ---------- */
          <div className="mb-4 space-y-2">
            <div
              className="text-white px-4 py-3 sm:px-5 sm:py-4 rounded-sm flex items-center justify-between gap-3"
              style={{ backgroundColor: theme.primary }}
            >
              <div className="min-w-0">
                <h1 className="text-lg sm:text-2xl font-black tracking-tight leading-tight">{title}</h1>
                <p className="text-[11px] sm:text-xs text-white/90 mt-1 font-semibold">
                  {subtitle || `${isEn ? 'Grade' : 'الصف'}: ${displayGradeLabel}`} · {isEn ? 'Time' : 'الزمن'}: {durationMinutes} {isEn ? 'min' : 'دقيقة'} · {isEn ? 'Total' : 'الدرجة الكلية'}: {sections.totalMarks} {isEn ? 'marks' : 'درجة'}
                </p>
              </div>
              <img
                src={logoUrl}
                alt={centerName}
                onError={e => { (e.currentTarget as HTMLImageElement).src = '/logo.svg'; }}
                className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-white p-1 shrink-0 object-contain"
              />
            </div>

            <div className="grid grid-cols-12 border text-xs sm:text-sm" style={{ borderColor: theme.borderColor }}>
              <div className="col-span-7 border-b border-r px-3 py-1.5 flex items-center gap-2" style={{ borderColor: theme.borderColor }}>
                <span className="font-black shrink-0" style={{ color: theme.primaryDark }}>{isEn ? 'Student name:' : 'اسم الطالب:'}</span>
                {blankPrintMode || readOnly || isSubmitted ? (
                  <span className="font-bold text-slate-900 truncate">{blankPrintMode ? '................................' : studentName}</span>
                ) : (
                  <input
                    type="text"
                    value={studentName}
                    onChange={e => onStudentNameChange?.(e.target.value)}
                    placeholder="..........................."
                    className="w-full font-bold bg-transparent focus:outline-none focus:bg-slate-50 px-1"
                  />
                )}
              </div>
              <div className="col-span-5 border-b px-3 py-1.5 flex items-center gap-1.5 flex-wrap" style={{ borderColor: theme.borderColor }}>
                <span className="font-black shrink-0" style={{ color: theme.primaryDark }}>{isEn ? 'Class / Grade:' : 'الصف:'}</span>
                <span className="font-bold text-slate-900 truncate">{displayGradeLabel}</span>
                {groupName && !blankPrintMode && (
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-300">
                    {groupName}
                  </span>
                )}
              </div>
              <div className="col-span-7 border-r px-3 py-1.5 flex items-center gap-2" style={{ borderColor: theme.borderColor }}>
                <span className="font-black shrink-0" style={{ color: theme.primaryDark }}>{isEn ? 'Date:' : 'التاريخ:'}</span>
                <span className="font-semibold text-slate-700">{blankPrintMode ? '.... / .... / 2026' : new Date().toLocaleDateString('en-GB')}</span>
              </div>
              <div className="col-span-5 px-3 py-1.5 flex items-center gap-2">
                <span className="font-black shrink-0" style={{ color: theme.primaryDark }}>{isEn ? 'Mark:' : 'الدرجة:'}</span>
                <span className="font-black text-red-600 tabular-nums">
                  {!blankPrintMode && isSubmitted && grading ? grading.earned : '......'} / {sections.totalMarks}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* ==================== SECTION 1: CHOOSE THE CORRECT ANSWER ==================== */}
        {sections.choose.length > 0 && (
          <section className="mb-5">
            <h2
              className={
                isViolet
                  ? 'text-white font-black text-sm sm:text-base px-3 py-1.5 mb-2 flex items-center justify-between'
                  : 'font-black text-sm sm:text-lg mb-1.5 flex items-center justify-between'
              }
              style={isViolet ? { backgroundColor: theme.accentBar } : { color: theme.primaryDark }}
            >
              <span>{isEn ? `${secNums.choose}- Choose the correct answer :-` : `${secNums.choose}- اختر الإجابة الصحيحة :-`}</span>
              <span className="text-xs font-bold opacity-95">
                ({sections.choose.length} {isEn ? 'marks' : 'درجات'})
              </span>
            </h2>

            <div className="border border-slate-700 divide-y divide-slate-700">
              {sections.choose.map((q, idx) => {
                const opts = Array.isArray(q.options) && q.options.length > 0 ? q.options : [];
                const res = grading?.map[q.id];
                return (
                  <div
                    key={q.id}
                    id={`paper-q-${q.id}`}
                    className={`w-full scroll-mt-28 transition-all ${highlightedQuestionId === q.id ? 'ring-4 ring-blue-500/80 ring-inset bg-blue-50/40' : ''}`}
                  >
                    <div className="flex items-stretch border-b border-slate-400">
                      <div
                        className="w-8 sm:w-9 shrink-0 font-black text-xs sm:text-sm flex items-center justify-center border-r border-slate-700"
                        style={{ backgroundColor: theme.letterChooseBg, color: theme.letterChooseText }}
                      >
                        {LETTERS[idx]}
                      </div>
                      <div className="flex-1 px-2.5 py-1.5 text-xs sm:text-[13.5px] font-bold text-slate-900 flex flex-col gap-1">
                        <div className="flex items-center justify-between gap-2">
                          <span>{renderHighlightedQuestionText(q.questionText, q.keywords, { printMode: blankPrintMode })}</span>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {!blankPrintMode && (
                              <button
                                type="button"
                                onClick={() => toggleQuestionExplanation(q.id)}
                                className="nagah-no-print px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-[11px] font-black flex items-center gap-1 cursor-pointer transition-colors shadow-2xs"
                                title={
                                  isSubmitted
                                    ? isEn ? 'Show explanation & key concept' : 'إظهار الشرح والتوضيح'
                                    : isEn ? 'Translate question' : 'ترجمة السؤال بدون كشف الإجابة'
                                }
                              >
                                <HelpCircle className="w-3.5 h-3.5" />
                                <span>
                                  {isSubmitted
                                    ? isExplanationOpen(q.id)
                                      ? isEn ? 'Hide Explanation' : 'إخفاء التوضيح'
                                      : isEn ? '💡 Explanation' : '💡 الشرح والتوضيح'
                                    : isExplanationOpen(q.id)
                                    ? isEn ? 'Hide Translation' : 'إخفاء الترجمة'
                                    : isEn ? '🌐 Translate' : '🌐 ترجمة السؤال'}
                                </span>
                              </button>
                            )}
                            {!blankPrintMode && isSubmitted && res && (
                              <span className={`shrink-0 flex items-center gap-0.5 text-[11px] font-black ${res.isCorrect ? 'text-emerald-700' : 'text-red-600'}`}>
                                {res.isCorrect ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                                <span>{res.earned}/{res.total}</span>
                              </span>
                            )}
                          </div>
                        </div>
                        {!blankPrintMode && isExplanationOpen(q.id) && (
                          <div className="nagah-no-print mt-1.5 animate-in fade-in">
                            <SmartQuestionTranslationBox
                              question={q}
                              showAnswer={Boolean(isSubmitted)}
                              autoFetch={false}
                              compact={true}
                              language={paperLang}
                            />
                          </div>
                        )}
                      </div>
                    </div>
                    <div
                      className={`grid divide-x divide-slate-500 ${
                        opts.length === 4 ? 'grid-cols-2 sm:grid-cols-4' : opts.length === 2 ? 'grid-cols-2' : 'grid-cols-1 sm:grid-cols-3'
                      }`}
                    >
                      {opts.map((opt, oIdx) => {
                        const chosen = !blankPrintMode && isOptionSelected(q, opt, oIdx);
                        const counterpartOpt = String(
                          isEn ? (q.optionsAr?.[oIdx] || '') : (q.optionsEn?.[oIdx] || '')
                        ).trim();
                        const showHoverTrans = Boolean(
                          !blankPrintMode &&
                          counterpartOpt &&
                          counterpartOpt.toLowerCase() !== String(opt || '').trim().toLowerCase()
                        );
                        const effectiveCorrectAns = String(res?.correctAnswer || q.correctAnswer || '').trim();
                        const normOptVal = (s: string) =>
                          String(s || '')
                            .split(/\s+[—–]\s+/)
                            .pop()!
                            .toLowerCase()
                            .replace(/^[a-fأ-و][\)\.\-\:\s]+/i, '')
                            .replace(/[\s\-_.,:;()'"`]/g, '');
                        const letterToIdx: Record<string, number> = { a: 0, b: 1, c: 2, d: 3, e: 4, f: 5, أ: 0, ب: 1, ج: 2, د: 3, ه: 4, و: 5 };
                        const trimmedKeyLow = effectiveCorrectAns.toLowerCase().replace(/[\)\.\s]/g, '');
                        const isIdxMatch =
                          (trimmedKeyLow in letterToIdx && letterToIdx[trimmedKeyLow] === oIdx) ||
                          (/^[0-9]+$/.test(trimmedKeyLow) &&
                            ((Number(trimmedKeyLow) === oIdx && opts.length > oIdx) ||
                              (Number(trimmedKeyLow) === oIdx + 1 && !effectiveCorrectAns.includes('0'))));
                        const isRightOpt =
                          isSubmitted &&
                          effectiveCorrectAns.length > 0 &&
                          (opt.trim().toLowerCase() === effectiveCorrectAns.toLowerCase() ||
                            normOptVal(opt) === normOptVal(effectiveCorrectAns) ||
                            isIdxMatch);
                        const tint = !isViolet ? getOfficialOptionTint(oIdx) : 'bg-slate-50';
                        let cellClass = tint;
                        if (!blankPrintMode && isSubmitted) {
                          if (isRightOpt) cellClass = 'bg-emerald-200 text-emerald-950 ring-2 ring-inset ring-emerald-700';
                          else if (chosen && !res?.isCorrect) cellClass = 'bg-red-200 text-red-950 line-through';
                        } else if (chosen) {
                          cellClass = 'bg-indigo-600 text-white ring-2 ring-inset ring-indigo-900';
                        }

                        const optHoverKey = `mcq-${q.id}-${oIdx}`;
                        return (
                          <button
                            key={oIdx}
                            type="button"
                            disabled={readOnly || isSubmitted}
                            onClick={() => onAnswerChange(q.id, opt)}
                            onPointerEnter={(e) => {
                              if (e.pointerType === 'mouse' && !blankPrintMode) setHoveredChoiceKey(optHoverKey);
                            }}
                            onPointerLeave={(e) => {
                              if (e.pointerType === 'mouse') setHoveredChoiceKey(prev => (prev === optHoverKey ? null : prev));
                            }}
                            title={showHoverTrans ? `${isEn ? 'الترجمة' : 'English'}: ${counterpartOpt}` : undefined}
                            className={`group/opt relative px-2 py-2 sm:py-2 text-xs sm:text-[13px] font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer touch-manipulation select-none disabled:cursor-default ${cellClass}`}
                          >
                            <span className={`w-4 h-4 rounded-full border flex items-center justify-center text-[10px] shrink-0 ${chosen && !isSubmitted ? 'border-white bg-white/20 text-white' : 'border-slate-700/70'}`}>
                              {chosen && !blankPrintMode ? (isSubmitted ? (isRightOpt ? '✓' : '✗') : '●') : String.fromCharCode(97 + oIdx)}
                            </span>
                            <span className="truncate whitespace-normal text-center leading-tight">{opt}</span>
                            {!blankPrintMode && (
                              <OptionTranslationBadge
                                optionText={opt}
                                counterpartText={counterpartOpt}
                                isUiEn={isEn}
                                contextText={q.questionText}
                                hovered={hoveredChoiceKey === optHoverKey}
                              />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* ==================== SECTION 2: TRUE OR FALSE ==================== */}
        {sections.trueFalse.length > 0 && (
          <section className="mb-5">
            <h2
              className={
                isViolet
                  ? 'text-white font-black text-sm sm:text-base px-3 py-1.5 mb-2 flex items-center justify-between'
                  : 'font-black text-sm sm:text-lg mb-1.5 flex items-center justify-between'
              }
              style={isViolet ? { backgroundColor: theme.accentBar } : { color: theme.primary }}
            >
              <span>
                {isEn
                  ? `${secNums.trueFalse}- Put (✓) in front of correct sentence and (✗) in front of wrong one :-`
                  : `${secNums.trueFalse}- ضع علامة (✓) أمام العبارة الصحيحة وعلامة (✗) أمام العبارة الخطأ :-`}
              </span>
              <span className="text-xs font-bold opacity-95">
                ({sections.trueFalse.length} {isEn ? 'marks' : 'درجات'})
              </span>
            </h2>

            <div className="border border-slate-700 divide-y divide-slate-700">
              {sections.trueFalse.map((q, idx) => {
                const pickedT = !blankPrintMode && isTrueSelected(q);
                const pickedF = !blankPrintMode && isFalseSelected(q);
                const res = grading?.map[q.id];
                return (
                  <div
                    key={q.id}
                    id={`paper-q-${q.id}`}
                    className={`flex items-stretch scroll-mt-28 transition-all ${highlightedQuestionId === q.id ? 'ring-4 ring-blue-500/80 ring-inset bg-blue-50/40' : ''}`}
                  >
                    <div
                      className="w-8 sm:w-9 shrink-0 font-black text-xs sm:text-sm flex items-center justify-center border-r border-slate-700"
                      style={{ backgroundColor: theme.letterTfBg, color: theme.letterTfText }}
                    >
                      {LETTERS[idx]}
                    </div>
                    <div className="flex-1 px-2.5 py-1.5 sm:py-2 text-xs sm:text-[13.5px] font-semibold text-slate-900 flex flex-col justify-center gap-1">
                      <div className="flex items-center justify-between gap-2">
                        <span>{renderHighlightedQuestionText(q.questionText, q.keywords, { printMode: blankPrintMode })}</span>
                        {!blankPrintMode && (
                          <button
                            type="button"
                            onClick={() => toggleQuestionExplanation(q.id)}
                            className="nagah-no-print shrink-0 px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-[11px] font-black flex items-center gap-1 cursor-pointer transition-colors shadow-2xs"
                            title={
                              isSubmitted
                                ? isEn ? 'Show explanation & key concept' : 'إظهار الشرح والتوضيح'
                                : isEn ? 'Translate question' : 'ترجمة السؤال بدون كشف الإجابة'
                            }
                          >
                            <HelpCircle className="w-3.5 h-3.5" />
                            <span>
                              {isSubmitted
                                ? isExplanationOpen(q.id)
                                  ? isEn ? 'Hide Explanation' : 'إخفاء التوضيح'
                                  : isEn ? '💡 Explanation' : '💡 الشرح والتوضيح'
                                : isExplanationOpen(q.id)
                                ? isEn ? 'Hide Translation' : 'إخفاء الترجمة'
                                : isEn ? '🌐 Translate' : '🌐 ترجمة السؤال'}
                            </span>
                          </button>
                        )}
                      </div>
                      {!blankPrintMode && isExplanationOpen(q.id) && (
                        <div className="nagah-no-print mt-1.5 animate-in fade-in">
                          <SmartQuestionTranslationBox
                            question={q}
                            showAnswer={Boolean(isSubmitted)}
                            autoFetch={false}
                            compact={true}
                            language={paperLang}
                          />
                        </div>
                      )}
                      {!blankPrintMode && isSubmitted && res && !res.isCorrect && (() => {
                        const cleanExp = cleanRedundantExplanation(res.explanation || q.explanation || '', q.questionTextAr, q.questionTextEn);
                        return (
                          <span className="text-[11px] font-bold text-emerald-700 mt-0.5">
                            {isEn ? 'Correct:' : 'الإجابة الصحيحة:'} {res.correctAnswer || q.correctAnswer} {cleanExp ? `— ${cleanExp}` : ''}
                          </span>
                        );
                      })()}
                    </div>
                    {/* Right Answer Box (click ✓ or ✗ directly!) */}
                    <div className="w-24 sm:w-28 shrink-0 border-l border-slate-700 flex items-center justify-center gap-1.5 px-1.5 bg-slate-50/70">
                      {blankPrintMode ? (
                        <span className="text-slate-400 font-bold text-xs">( &nbsp;&nbsp;&nbsp;&nbsp; )</span>
                      ) : (
                        <>
                          <button
                            type="button"
                            disabled={readOnly || isSubmitted}
                            onClick={() => onAnswerChange(q.id, normalizeTfStoreValue(q, true))}
                            onPointerEnter={(e) => {
                              if (e.pointerType === 'mouse') setHoveredChoiceKey(`tf-t-${q.id}`);
                            }}
                            onPointerLeave={(e) => {
                              if (e.pointerType === 'mouse') setHoveredChoiceKey(prev => (prev === `tf-t-${q.id}` ? null : prev));
                            }}
                            className={`group/opt relative w-9 h-8 sm:w-8 sm:h-7 rounded border font-black text-sm flex items-center justify-center cursor-pointer touch-manipulation select-none transition-all disabled:cursor-default ${
                              pickedT
                                ? isSubmitted
                                  ? res?.isCorrect
                                    ? 'bg-emerald-600 text-white border-emerald-700'
                                    : 'bg-red-600 text-white border-red-700'
                                  : 'bg-emerald-600 text-white border-emerald-800 shadow-xs'
                                : 'bg-white text-slate-700 border-slate-400 hover:bg-emerald-50'
                            }`}
                            title={isEn ? 'True (✓) — صح' : 'صح (✓) — True'}
                          >
                            <Check className="w-4 h-4 stroke-[3]" />
                            <OptionTranslationBadge
                              optionText={isEn ? 'True' : 'صح'}
                              counterpartText={isEn ? 'صح (صواب)' : 'True (✓)'}
                              isUiEn={isEn}
                              hovered={hoveredChoiceKey === `tf-t-${q.id}`}
                            />
                          </button>
                          <button
                            type="button"
                            disabled={readOnly || isSubmitted}
                            onClick={() => onAnswerChange(q.id, normalizeTfStoreValue(q, false))}
                            onPointerEnter={(e) => {
                              if (e.pointerType === 'mouse') setHoveredChoiceKey(`tf-f-${q.id}`);
                            }}
                            onPointerLeave={(e) => {
                              if (e.pointerType === 'mouse') setHoveredChoiceKey(prev => (prev === `tf-f-${q.id}` ? null : prev));
                            }}
                            className={`group/opt relative w-9 h-8 sm:w-8 sm:h-7 rounded border font-black text-sm flex items-center justify-center cursor-pointer touch-manipulation select-none transition-all disabled:cursor-default ${
                              pickedF
                                ? isSubmitted
                                  ? res?.isCorrect
                                    ? 'bg-emerald-600 text-white border-emerald-700'
                                    : 'bg-red-600 text-white border-red-700'
                                  : 'bg-red-600 text-white border-red-800 shadow-xs'
                                : 'bg-white text-slate-700 border-slate-400 hover:bg-red-50'
                            }`}
                            title={isEn ? 'False (✗) — خطأ' : 'خطأ (✗) — False'}
                          >
                            <X className="w-4 h-4 stroke-[3]" />
                            <OptionTranslationBadge
                              optionText={isEn ? 'False' : 'خطأ'}
                              counterpartText={isEn ? 'خطأ' : 'False (✗)'}
                              isUiEn={isEn}
                              hovered={hoveredChoiceKey === `tf-f-${q.id}`}
                            />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* ==================== SECTION 3: READ AND COMPLETE + WORD BANK ==================== */}
        {sections.complete.length > 0 && (
          <section className="mb-5">
            <h2
              className={
                isViolet
                  ? 'text-white font-black text-sm sm:text-base px-3 py-1.5 mb-2 flex items-center justify-between'
                  : 'font-black text-sm sm:text-lg mb-1.5 flex items-center justify-between'
              }
              style={isViolet ? { backgroundColor: theme.accentBar } : { color: theme.primaryDark }}
            >
              <span>{isEn ? `${secNums.complete}- Read and complete :-` : `${secNums.complete}- اقرأ وأكمل الجمل التالية :-`}</span>
              <span className="text-xs font-bold opacity-95">
                ({sections.complete.length} {isEn ? 'marks' : 'درجات'})
              </span>
            </h2>

            {/* Interactive Shared Word Bank (Grade-Themed: Drag & Drop OR Tap-to-Place) */}
            {sections.wordBank.length > 0 && (
              <div
                className="mb-3 p-3 rounded-xl border-2 border-dashed flex flex-wrap items-center gap-2 shadow-2xs"
                style={{ borderColor: theme.primary, backgroundColor: theme.primarySoft }}
              >
                <span className="text-[11px] sm:text-xs font-black mr-1 ml-1 inline-flex items-center gap-1.5" style={{ color: theme.primaryDark }}>
                  <span>🧩</span>
                  <span>{isEn ? 'Word Bank (Drag & drop or tap a word):' : 'بنك الكلمات (اسحب الكلمة وأفلتها في المربع أو اضغط عليها):'}</span>
                </span>
                {sections.wordBank.map((word, wIdx) => {
                  const isUsed = !blankPrintMode && usedWordsSet.has(word.trim().toLowerCase());
                  const isSelected = selectedBankWord === word;
                  const isDraggingThis = draggingWord === word;
                  const wordCounterpart = String(
                    wordBankTranslations?.[word] || wordBankTranslations?.[word.toLowerCase()] || ''
                  ).trim();
                  const showWordTrans = Boolean(
                    !blankPrintMode &&
                    wordCounterpart &&
                    wordCounterpart.toLowerCase() !== word.trim().toLowerCase()
                  );
                  const wbHoverKey = `paper-wb-${wIdx}-${word}`;
                  return (
                    <button
                      key={wIdx}
                      type="button"
                      draggable={!readOnly && !isSubmitted && !blankPrintMode}
                      onDragStart={e => {
                        setDraggingWord(word);
                        setSelectedBankWord(null);
                        try {
                          e.dataTransfer.effectAllowed = 'copyMove';
                          e.dataTransfer.setData('text/plain', word);
                        } catch {}
                      }}
                      onDragEnd={() => {
                        setDraggingWord(null);
                        setDragOverQuestionId(null);
                      }}
                      onClick={() => {
                        if (readOnly || isSubmitted || blankPrintMode) return;
                        setSelectedBankWord(prev => (prev === word ? null : word));
                      }}
                      onPointerEnter={(e) => {
                        if (e.pointerType === 'mouse' && !blankPrintMode) setHoveredChoiceKey(wbHoverKey);
                      }}
                      onPointerLeave={(e) => {
                        if (e.pointerType === 'mouse') setHoveredChoiceKey(prev => (prev === wbHoverKey ? null : prev));
                      }}
                      disabled={readOnly || isSubmitted}
                      title={showWordTrans ? `${isEn ? 'الترجمة' : 'English'}: ${wordCounterpart}` : undefined}
                      className={`group/wb relative px-3 py-1.5 rounded-full text-xs sm:text-[13px] font-extrabold border-2 inline-flex items-center gap-1 transition-all select-none touch-manipulation cursor-grab active:cursor-grabbing disabled:cursor-default ${
                        isSelected
                          ? 'text-white scale-105 shadow-md'
                          : isDraggingThis
                          ? 'opacity-50 scale-95'
                          : isUsed
                          ? 'bg-white/60 text-slate-400 border-slate-300 line-through'
                          : 'bg-white hover:scale-105 shadow-xs'
                      }`}
                      style={
                        isSelected
                          ? { backgroundColor: theme.primaryDark, borderColor: theme.primaryDark }
                          : !isUsed
                          ? { color: theme.primaryDark, borderColor: theme.primary }
                          : undefined
                      }
                    >
                      {!readOnly && !isSubmitted && !blankPrintMode && (
                        <GripVertical className="w-3.5 h-3.5 opacity-60 nagah-no-print" />
                      )}
                      <span>{word}</span>
                      {!blankPrintMode && (
                        <OptionTranslationBadge
                          optionText={word}
                          counterpartText={wordCounterpart}
                          isUiEn={isEn}
                          hovered={hoveredChoiceKey === wbHoverKey}
                          groupHoverClass="group-hover/wb:opacity-100 group-focus-visible/wb:opacity-100"
                        />
                      )}
                    </button>
                  );
                })}
                {!blankPrintMode && !readOnly && !isSubmitted && (selectedBankWord || draggingWord) && (
                  <span className="nagah-no-print text-[11px] font-black mx-1 animate-pulse" style={{ color: theme.primaryDark }}>
                    {draggingWord
                      ? isEn ? '⬇️ Drop inside any answer box below!' : '⬇️ أفلت الكلمة داخل خانة الإجابة!'
                      : isEn ? '← Tap any blank box to place!' : '← اضغط على خانة الإجابة لوضع الكلمة!'}
                  </span>
                )}
              </div>
            )}

            <div className="border border-slate-700 divide-y divide-slate-700">
              {sections.complete.map((q, idx) => {
                const val = blankPrintMode ? '' : studentAnswers[q.id] || '';
                const res = grading?.map[q.id];
                const isDragOverThis = dragOverQuestionId === q.id;
                const canDropHere = !blankPrintMode && !readOnly && !isSubmitted;
                const handleDropWord = (e: React.DragEvent) => {
                  e.preventDefault();
                  e.stopPropagation();
                  if (!canDropHere) return;
                  let dropped = '';
                  try {
                    dropped = e.dataTransfer?.getData('text/plain') || '';
                  } catch {}
                  const finalWord = (dropped || draggingWord || '').trim();
                  if (finalWord) {
                    onAnswerChange(q.id, finalWord);
                  }
                  setDraggingWord(null);
                  setDragOverQuestionId(null);
                  setSelectedBankWord(null);
                };
                return (
                  <div
                    key={q.id}
                    id={`paper-q-${q.id}`}
                    onDragOver={e => {
                      if (!canDropHere) return;
                      e.preventDefault();
                      try { e.dataTransfer.dropEffect = 'copy'; } catch {}
                      if (dragOverQuestionId !== q.id) setDragOverQuestionId(q.id);
                    }}
                    onDragLeave={() => {
                      if (dragOverQuestionId === q.id) setDragOverQuestionId(null);
                    }}
                    onDrop={handleDropWord}
                    className={`flex items-stretch scroll-mt-28 transition-all ${
                      highlightedQuestionId === q.id
                        ? 'ring-4 ring-blue-500/80 ring-inset bg-blue-50/40'
                        : isDragOverThis
                        ? 'bg-emerald-50/80'
                        : ''
                    }`}
                  >
                    <div
                      className="w-8 sm:w-9 shrink-0 font-black text-xs sm:text-sm flex items-center justify-center border-r border-slate-700"
                      style={{ backgroundColor: theme.letterCompleteBg, color: theme.letterCompleteText }}
                    >
                      {LETTERS[idx]}
                    </div>
                    <div className="flex-1 px-2.5 py-1.5 sm:py-2 text-xs sm:text-[13.5px] font-semibold text-slate-900 flex flex-col justify-center gap-1">
                      <div className="flex items-center justify-between gap-2">
                        <span>{renderHighlightedQuestionText(q.questionText, q.keywords, { printMode: blankPrintMode })}</span>
                        {!blankPrintMode && (
                          <button
                            type="button"
                            onClick={() => toggleQuestionExplanation(q.id)}
                            className="nagah-no-print shrink-0 px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-[11px] font-black flex items-center gap-1 cursor-pointer transition-colors shadow-2xs"
                            title={
                              isSubmitted
                                ? isEn ? 'Show explanation & key concept' : 'إظهار الشرح والتوضيح'
                                : isEn ? 'Translate question' : 'ترجمة السؤال بدون كشف الإجابة'
                            }
                          >
                            <HelpCircle className="w-3.5 h-3.5" />
                            <span>
                              {isSubmitted
                                ? isExplanationOpen(q.id)
                                  ? isEn ? 'Hide Explanation' : 'إخفاء التوضيح'
                                  : isEn ? '💡 Explanation' : '💡 الشرح والتوضيح'
                                : isExplanationOpen(q.id)
                                ? isEn ? 'Hide Translation' : 'إخفاء الترجمة'
                                : isEn ? '🌐 Translate' : '🌐 ترجمة السؤال'}
                            </span>
                          </button>
                        )}
                      </div>
                      {!blankPrintMode && isExplanationOpen(q.id) && (
                        <div className="nagah-no-print mt-1.5 animate-in fade-in">
                          <SmartQuestionTranslationBox
                            question={q}
                            showAnswer={Boolean(isSubmitted)}
                            autoFetch={false}
                            compact={true}
                            language={paperLang}
                          />
                        </div>
                      )}
                      {!blankPrintMode && isSubmitted && res && !res.isCorrect && (
                        <span className="text-[11px] font-bold text-emerald-700 mt-0.5">
                          {isEn ? 'Model answer:' : 'الإجابة النموذجية:'} {res.correctAnswer || q.correctAnswer}
                        </span>
                      )}
                    </div>
                    {/* Drop / Tap / Type Target Box */}
                    <div
                      onDragOver={e => {
                        if (!canDropHere) return;
                        e.preventDefault();
                        try { e.dataTransfer.dropEffect = 'copy'; } catch {}
                        if (dragOverQuestionId !== q.id) setDragOverQuestionId(q.id);
                      }}
                      onDrop={handleDropWord}
                      onClick={() => {
                        if (canDropHere && selectedBankWord) handleSelectBlank(q.id, selectedBankWord);
                      }}
                      className={`w-40 sm:w-48 shrink-0 border-l border-slate-700 px-1.5 py-1 flex items-center justify-center gap-1 transition-all ${
                        !blankPrintMode && isSubmitted
                          ? res?.isCorrect
                            ? 'bg-emerald-100'
                            : 'bg-red-100'
                          : isDragOverThis
                          ? 'bg-emerald-100 ring-2 ring-inset ring-emerald-600 scale-[1.01]'
                          : draggingWord && canDropHere
                          ? 'bg-sky-50 ring-2 ring-inset ring-dashed ring-sky-400'
                          : selectedBankWord && canDropHere
                          ? 'bg-emerald-50 ring-2 ring-inset ring-emerald-500 cursor-pointer'
                          : 'bg-white'
                      }`}
                    >
                      {blankPrintMode ? (
                        <span className="text-slate-300 text-xs">..................</span>
                      ) : readOnly || isSubmitted ? (
                        <div className="flex items-center justify-between w-full gap-1 px-1">
                          <span className="font-bold text-xs text-slate-900 truncate">{val || '—'}</span>
                          {isSubmitted && res && (
                            res.isCorrect ? (
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            ) : (
                              <XCircle className="w-3.5 h-3.5 text-red-600 shrink-0" />
                            )
                          )}
                        </div>
                      ) : (
                        <>
                          <input
                            type="text"
                            value={val}
                            onDragOver={e => {
                              e.preventDefault();
                              try { e.dataTransfer.dropEffect = 'copy'; } catch {}
                              if (dragOverQuestionId !== q.id) setDragOverQuestionId(q.id);
                            }}
                            onDrop={handleDropWord}
                            onChange={e => onAnswerChange(q.id, e.target.value)}
                            placeholder={
                              isDragOverThis || draggingWord
                                ? isEn ? 'Drop here!' : 'أفلت هنا!'
                                : selectedBankWord
                                ? isEn ? 'Tap to place' : 'اضغط للوضع'
                                : isEn ? 'Drag / type...' : 'اسحب أو اكتب...'
                            }
                            className="w-full text-center font-extrabold text-xs sm:text-[13px] text-emerald-950 bg-transparent focus:outline-none placeholder:text-slate-400"
                          />
                          {val && (
                            <button
                              type="button"
                              onClick={e => {
                                e.stopPropagation();
                                onAnswerChange(q.id, '');
                              }}
                              title={isEn ? 'Clear word' : 'إزالة الكلمة'}
                              className="nagah-no-print w-4 h-4 rounded-full bg-slate-200 hover:bg-rose-500 hover:text-white text-slate-600 text-[10px] font-black flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                            >
                              ×
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* ==================== SCIENTIFIC TERM SECTION ==================== */}
        {sections.scientificTerm.length > 0 && (
          <section className="mb-5">
            <h2
              className={
                isViolet
                  ? 'text-white font-black text-sm sm:text-base px-3 py-1.5 mb-2 flex items-center justify-between'
                  : 'font-black text-sm sm:text-lg mb-1.5 flex items-center justify-between'
              }
              style={isViolet ? { backgroundColor: '#0f766e' } : { color: '#0f766e' }}
            >
              <span>
                {isEn
                  ? `${secNums.scientificTerm}- Write the scientific term :-`
                  : `${secNums.scientificTerm}- اكتب المصطلح العلمي الدال على العبارة :-`}
              </span>
              <span className="text-xs font-bold opacity-95">
                ({sections.scientificTerm.length} {isEn ? 'marks' : 'درجات'})
              </span>
            </h2>

            <div className="border border-slate-700 divide-y divide-slate-700">
              {sections.scientificTerm.map((q, idx) => {
                const val = blankPrintMode ? '' : studentAnswers[q.id] || '';
                const res = grading?.map[q.id];
                const primaryKey = String(res?.correctAnswer || q.correctAnswer || '').split('|')[0].trim();
                return (
                  <div
                    key={q.id}
                    id={`paper-q-${q.id}`}
                    className={`p-2.5 sm:p-3 space-y-2 scroll-mt-28 transition-all ${highlightedQuestionId === q.id ? 'ring-4 ring-blue-500/80 ring-inset bg-blue-50/40' : ''}`}
                  >
                    <div className="flex items-start justify-between gap-2 text-xs sm:text-[13.5px] font-bold text-slate-900">
                      <span>
                        <span className="font-black text-teal-800">{idx + 1}-</span>{' '}
                        {renderHighlightedQuestionText(q.questionText, q.keywords, { printMode: blankPrintMode })}
                      </span>
                      {!blankPrintMode && (
                        <button
                          type="button"
                          onClick={() => toggleQuestionExplanation(q.id)}
                          className="nagah-no-print shrink-0 px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-[11px] font-black flex items-center gap-1 cursor-pointer transition-colors"
                          title={isSubmitted ? (isEn ? 'Show explanation' : 'إظهار الشرح') : (isEn ? 'Translate' : 'ترجمة السؤال')}
                        >
                          <HelpCircle className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">{isSubmitted ? (isEn ? 'Explain' : 'الشرح') : (isEn ? 'Translate' : 'ترجمة')}</span>
                        </button>
                      )}
                    </div>

                    {!blankPrintMode && openExplanations[q.id] && (
                      <div className="nagah-no-print">
                        <SmartQuestionTranslationBox
                          question={{
                            ...q,
                            correctAnswer: res?.correctAnswer || q.correctAnswer,
                            explanation: res?.explanation || q.explanation
                          }}
                          showAnswer={isSubmitted}
                          autoFetch={false}
                          language={isEn ? 'en' : 'ar'}
                        />
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                      {blankPrintMode ? (
                        <span className="text-xs font-bold text-slate-700 tracking-wide">
                          ( .................................................. )
                        </span>
                      ) : (
                        <input
                          type="text"
                          dir={isEn ? 'ltr' : 'rtl'}
                          disabled={isSubmitted || readOnly}
                          value={val}
                          onChange={(e) => onAnswerChange?.(q.id, e.target.value)}
                          placeholder={isEn ? 'Write the scientific term...' : 'اكتب المصطلح العلمي هنا...'}
                          className={`flex-1 min-w-[200px] max-w-md px-3 py-1.5 rounded-lg border-2 text-xs sm:text-sm font-bold transition-colors focus:outline-none ${
                            isSubmitted && res
                              ? res.isCorrect
                                ? 'border-emerald-500 bg-emerald-50 text-emerald-900'
                                : 'border-rose-500 bg-rose-50 text-rose-900'
                              : 'border-teal-300 bg-white focus:border-teal-600 text-slate-900'
                          }`}
                        />
                      )}
                      {isSubmitted && res && (
                        <span className={`text-[11px] font-black inline-flex items-center gap-1 ${res.isCorrect ? 'text-emerald-700' : 'text-rose-700'}`}>
                          {res.isCorrect ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                          {!res.isCorrect && primaryKey ? `${isEn ? 'Answer:' : 'الإجابة:'} ${primaryKey}` : ''}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* ==================== CORRECT THE UNDERLINED WORDS SECTION ==================== */}
        {sections.correctUnderlined.length > 0 && (
          <section className="mb-5">
            <h2
              className={
                isViolet
                  ? 'text-white font-black text-sm sm:text-base px-3 py-1.5 mb-2 flex items-center justify-between'
                  : 'font-black text-sm sm:text-lg mb-1.5 flex items-center justify-between'
              }
              style={isViolet ? { backgroundColor: '#be123c' } : { color: '#be123c' }}
            >
              <span>
                {isEn
                  ? `${secNums.correctUnderlined}- Correct the underlined words :-`
                  : `${secNums.correctUnderlined}- صوّب الكلمة التي تحتها خط :-`}
              </span>
              <span className="text-xs font-bold opacity-95">
                ({sections.correctUnderlined.length} {isEn ? 'marks' : 'درجات'})
              </span>
            </h2>

            <div className="border border-slate-700 divide-y divide-slate-700">
              {sections.correctUnderlined.map((q, idx) => {
                const val = blankPrintMode ? '' : studentAnswers[q.id] || '';
                const res = grading?.map[q.id];
                const primaryKey = String(res?.correctAnswer || q.correctAnswer || '').split('|')[0].trim();
                const targetUnderlined = isEn
                  ? q.underlinedWord
                  : (q.underlinedWordAr || q.underlinedWord);
                return (
                  <div
                    key={q.id}
                    id={`paper-q-${q.id}`}
                    className={`p-2.5 sm:p-3 space-y-2 scroll-mt-28 transition-all ${highlightedQuestionId === q.id ? 'ring-4 ring-blue-500/80 ring-inset bg-blue-50/40' : ''}`}
                  >
                    <div className="flex items-start justify-between gap-2 text-xs sm:text-[13.5px] font-bold text-slate-900">
                      <span>
                        <span className="font-black text-rose-800">{idx + 1}-</span>{' '}
                        {renderStatementWithRedUnderline(q.questionText, targetUnderlined, q.keywords, { printMode: blankPrintMode })}
                      </span>
                      {!blankPrintMode && (
                        <button
                          type="button"
                          onClick={() => toggleQuestionExplanation(q.id)}
                          className="nagah-no-print shrink-0 px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-[11px] font-black flex items-center gap-1 cursor-pointer transition-colors"
                          title={isSubmitted ? (isEn ? 'Show explanation' : 'إظهار الشرح') : (isEn ? 'Translate' : 'ترجمة السؤال')}
                        >
                          <HelpCircle className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">{isSubmitted ? (isEn ? 'Explain' : 'الشرح') : (isEn ? 'Translate' : 'ترجمة')}</span>
                        </button>
                      )}
                    </div>

                    {!blankPrintMode && openExplanations[q.id] && (
                      <div className="nagah-no-print">
                        <SmartQuestionTranslationBox
                          question={{
                            ...q,
                            correctAnswer: res?.correctAnswer || q.correctAnswer,
                            explanation: res?.explanation || q.explanation
                          }}
                          showAnswer={isSubmitted}
                          autoFetch={false}
                          language={isEn ? 'en' : 'ar'}
                        />
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                      {blankPrintMode ? (
                        <span className="text-xs font-bold text-slate-700 tracking-wide">
                          ( .................................................. )
                        </span>
                      ) : (
                        <input
                          type="text"
                          dir={isEn ? 'ltr' : 'rtl'}
                          disabled={isSubmitted || readOnly}
                          value={val}
                          onChange={(e) => onAnswerChange?.(q.id, e.target.value)}
                          placeholder={isEn ? 'Write the correct word...' : 'اكتب التصحيح الصحيح هنا...'}
                          className={`flex-1 min-w-[200px] max-w-md px-3 py-1.5 rounded-lg border-2 text-xs sm:text-sm font-bold transition-colors focus:outline-none ${
                            isSubmitted && res
                              ? res.isCorrect
                                ? 'border-emerald-500 bg-emerald-50 text-emerald-900'
                                : 'border-rose-500 bg-rose-50 text-rose-900'
                              : 'border-rose-300 bg-white focus:border-rose-600 text-slate-900'
                          }`}
                        />
                      )}
                      {isSubmitted && res && (
                        <span className={`text-[11px] font-black inline-flex items-center gap-1 ${res.isCorrect ? 'text-emerald-700' : 'text-rose-700'}`}>
                          {res.isCorrect ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                          {!res.isCorrect && primaryKey ? `${isEn ? 'Correct:' : 'التصحيح:'} ${primaryKey}` : ''}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* ==================== SECTION 4: ANSWER THE FOLLOWING QUESTIONS ==================== */}
        {sections.answer.length > 0 && (
          <section className="mb-3">
            <h2
              className={
                isViolet
                  ? 'text-white font-black text-sm sm:text-base px-3 py-1.5 mb-2 flex items-center justify-between'
                  : 'text-[#dc2626] font-black text-sm sm:text-lg mb-2 flex items-center justify-between'
              }
              style={isViolet ? { backgroundColor: theme.accentBar } : undefined}
            >
              <span>{isEn ? `${secNums.answer}- Answer the following questions :-` : `${secNums.answer}- أجب عن الأسئلة التالية :-`}</span>
              <span className={isViolet ? 'text-xs font-bold opacity-95' : 'text-xs font-bold text-red-700'}>
                ({sections.answer.length} {isEn ? 'marks' : 'درجات'})
              </span>
            </h2>

            <div className="space-y-3.5 px-1">
              {sections.answer.map((q, idx) => {
                const val = blankPrintMode ? '' : studentAnswers[q.id] || '';
                const res = grading?.map[q.id];
                return (
                  <div
                    key={q.id}
                    id={`paper-q-${q.id}`}
                    className={`space-y-1 scroll-mt-28 rounded-lg p-1.5 -mx-1.5 transition-all ${highlightedQuestionId === q.id ? 'ring-4 ring-blue-500/80 bg-blue-50/40' : ''}`}
                  >
                    <div className="flex items-start justify-between gap-2 text-xs sm:text-[13.5px] font-bold text-slate-900">
                        <span>
                          <span className="font-black text-slate-950">{LETTERS[idx]})</span> {renderHighlightedQuestionText(q.questionText, q.keywords, { printMode: blankPrintMode })}
                        </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {!blankPrintMode && (
                          <button
                            type="button"
                            onClick={() => toggleQuestionExplanation(q.id)}
                            className="nagah-no-print px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-[11px] font-black flex items-center gap-1 cursor-pointer transition-colors shadow-2xs"
                            title={
                              isSubmitted
                                ? isEn ? 'Show explanation & key concept' : 'إظهار الشرح والتوضيح'
                                : isEn ? 'Translate question' : 'ترجمة السؤال بدون كشف الإجابة'
                            }
                          >
                            <HelpCircle className="w-3.5 h-3.5" />
                            <span>
                              {isSubmitted
                                ? isExplanationOpen(q.id)
                                  ? isEn ? 'Hide Explanation' : 'إخفاء التوضيح'
                                  : isEn ? '💡 Explanation' : '💡 الشرح والتوضيح'
                                : isExplanationOpen(q.id)
                                ? isEn ? 'Hide Translation' : 'إخفاء الترجمة'
                                : isEn ? '🌐 Translate' : '🌐 ترجمة السؤال'}
                            </span>
                          </button>
                        )}
                        {!blankPrintMode && isSubmitted && res && (
                          <span className={`shrink-0 text-[11px] font-black flex items-center gap-1 ${res.isCorrect ? 'text-emerald-700' : 'text-amber-700'}`}>
                            {res.isCorrect ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Sparkles className="w-3.5 h-3.5" />}
                            <span>{res.earned}/{res.total}</span>
                          </span>
                        )}
                      </div>
                    </div>
                    {!blankPrintMode && isExplanationOpen(q.id) && (
                      <div className="nagah-no-print mt-1.5 animate-in fade-in">
                        <SmartQuestionTranslationBox
                          question={q}
                          showAnswer={Boolean(isSubmitted)}
                          autoFetch={false}
                          compact={true}
                          language={paperLang}
                        />
                      </div>
                    )}
                    {blankPrintMode ? (
                      <div className="space-y-4 pt-2 pb-1">
                        <div className="border-b border-dotted border-slate-500 w-full h-3" />
                        <div className="border-b border-dotted border-slate-500 w-full h-3" />
                      </div>
                    ) : readOnly || isSubmitted ? (
                      <div className={`p-2 rounded border-b-2 text-xs sm:text-sm font-semibold min-h-[38px] ${
                        isSubmitted
                          ? res?.isCorrect
                            ? 'bg-emerald-50/70 border-emerald-500 text-emerald-950'
                            : 'bg-amber-50/70 border-amber-500 text-slate-900'
                          : 'bg-slate-50 border-slate-400'
                      }`}>
                        {val || <span className="text-slate-400 italic">{isEn ? 'No answer written' : 'لم تتم كتابة إجابة'}</span>}
                      </div>
                    ) : (
                      <textarea
                        rows={2}
                        value={val}
                        onChange={e => onAnswerChange(q.id, e.target.value)}
                        placeholder={isEn ? 'Write your answer on the line...' : 'اكتب إجابتك هنا...'}
                        className="w-full px-2 py-1.5 text-xs sm:text-sm font-semibold text-slate-900 bg-transparent border-0 border-b-2 border-dotted border-slate-500 focus:border-blue-600 focus:bg-blue-50/30 focus:outline-none leading-7 resize-y"
                      />
                    )}
                    {!blankPrintMode && isSubmitted && res && (
                      <p className="text-[11px] font-semibold text-emerald-800 bg-emerald-50/80 border border-emerald-200 rounded px-2 py-1">
                        <strong>{isEn ? 'Model Answer Key:' : 'مفتاح الإجابة النموذجية:'}</strong> {res.correctAnswer || q.correctAnswer}
                        {Array.isArray(q.keywords) && q.keywords.length > 0 && (
                          <span className="text-emerald-700"> · ({isEn ? 'Keywords:' : 'الكلمات المفتاحية:'} {q.keywords.join(', ')})</span>
                        )}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Footer (Grade-Themed Accent) */}
        <div
          className="mt-5 pt-2.5 border-t-2 flex items-center justify-between text-[11px] font-bold text-slate-600"
          style={{ borderColor: theme.primary }}
        >
          <span>{centerName} · {isEn ? theme.labelEn : theme.labelAr}</span>
          <span className="font-black text-xs" style={{ color: theme.accentBar }}>
            {isEn ? 'Good luck! ★' : 'مع أطيب التمنيات بالتوفيق والنجاح ★'}
          </span>
          <span className="tabular-nums">
            {sections.totalCount} {isEn ? 'Questions' : 'سؤال'} · {sections.totalMarks} {isEn ? 'Marks' : 'درجة'}
          </span>
        </div>
      </div>

      {/* Bottom Submit / Retake Bar (Hidden on print) */}
      {!hideToolbar && (onSubmitPaper || (isSubmitted && onRetake)) && (
        <div
          dir={isEn ? 'ltr' : 'rtl'}
          className="nagah-no-print mx-auto max-w-[820px] flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-lg"
        >
          {isSubmitted && grading ? (
            <>
              <div className="flex items-center gap-2.5">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center font-black"
                  style={{ backgroundColor: theme.primarySoft, color: theme.primaryDark }}
                >
                  <Award className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-sm font-black text-slate-900 dark:text-white">
                    {isEn
                      ? `Final Score: ${grading.earned} / ${grading.total} (${grading.pct}%)`
                      : `النتيجة النهائية: ${grading.earned} / ${grading.total} (${grading.pct}%)`}
                  </p>
                  <p className="text-[11px] font-bold text-slate-500">
                    {isEn ? `Grade: ${grading.rating}` : `التقدير: ${grading.rating}`}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handlePrintCurrent}
                  className="px-4 py-2 rounded-xl text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer hover:opacity-95"
                  style={{ backgroundColor: theme.primary }}
                >
                  <Printer className="w-4 h-4" />
                  <span>{isEn ? 'Print Graded Sheet' : 'طباعة الورقة المصححة'}</span>
                </button>
                {onRetake && (
                  <button
                    type="button"
                    onClick={onRetake}
                    className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>{isEn ? 'Retake' : 'إعادة الحل'}</span>
                  </button>
                )}
              </div>
            </>
          ) : (
            <>
              <div className="text-xs font-bold text-slate-600 dark:text-slate-300">
                {isPreviewMode
                  ? isEn
                    ? 'Preview Mode: try answering, print a blank/solved PDF, or auto-grade without saving.'
                    : 'وضع المعاينة: يمكنك تجربة الحل وطباعة الورقة أو التصحيح الفوري دون تسجيل درجات.'
                  : isEn
                    ? 'Complete all 4 sections (Choose · ✓/✗ · Complete · Answer), then submit for instant grading.'
                    : 'راجع جميع الأقسام الأربعة (اختر · صح/خطأ · أكمل · أجب) ثم اضغط تصحيح وتسليم الورقة.'}
              </div>
              {onSubmitPaper && (
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={onSubmitPaper}
                  className="px-5 py-2.5 rounded-xl text-white text-sm font-black flex items-center gap-2 shadow-md cursor-pointer disabled:opacity-60 hover:opacity-95"
                  style={{ backgroundColor: theme.primary }}
                >
                  <Send className="w-4 h-4" />
                  <span>
                    {isSubmitting
                      ? isEn ? 'Grading...' : 'جاري التصحيح...'
                      : isEn ? 'Submit & Auto-Grade' : 'تصحيح وتسليم الورقة الآن'}
                  </span>
                </button>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
};
