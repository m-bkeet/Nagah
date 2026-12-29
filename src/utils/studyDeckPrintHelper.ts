import { BookletPackId } from './bookletPrintHelper';
import {
  GRADE4_UNIT1_SUMMARIES,
  GRADE4_UNIT2_SUMMARIES,
  GRADE4_ICT_TERM1_BANK
} from '../data/grade4IctTerm1';
import {
  PREP1_TERM1_SUMMARIES,
  PREP1_ICT_TERM1_BANK
} from '../data/prep1IctTerm1';
import {
  GRADE5_ICT_SUMMARIES,
  GRADE5_ICT_BANK,
  GRADE6_ICT_SUMMARIES,
  GRADE6_ICT_BANK,
  PREP3_ICT_2027_SUMMARIES,
  PREP3_ICT_2027_BANK
} from '../data/grades56Prep3IctBank';
import {
  SEC2_BILINGUAL_LESSON_SUMMARIES,
  SEC2_BACCALAUREATE_BANK
} from '../data/sec2BaccalaureateQuestionBank';
import {
  PREP2_ICT_TERM1_SUMMARIES,
  PREP2_ICT_TERM1_BANK
} from '../data/prep2IctTerm1';
import {
  SEC1_ICT_TERM1_SUMMARIES,
  SEC1_ICT_TERM1_BANK
} from '../data/sec1IctTerm1';

export interface UnifiedStudyQuestion {
  id: string;
  lessonId: string;
  questionType: 'mcq' | 'true_false' | 'fill_blanks' | 'short_answer';
  questionText: string;
  options?: string[];
  correctAnswer: string;
  keywords?: string[];
  marks: number;
  explanation: string;
}

export interface UnifiedStudyLesson {
  lessonId: string;
  modelNumber: number;
  unitNumber: number;
  titleEn: string;
  titleAr: string;
  keyPointsEn: string[];
  keyPointsAr: string[];
  keyTerms: Array<{ term: string; meaningAr: string }>;
  mcq: UnifiedStudyQuestion[];
  trueFalse: UnifiedStudyQuestion[];
  fillBlanks: UnifiedStudyQuestion[];
  shortAnswer: UnifiedStudyQuestion[];
  wordBank: string[];
}

export interface DailyRevisionSlot {
  dateLabel: string;
  dayAr: string;
  lessonRange: string;
  focusTitle: string;
  lessonIds: string[];
}

export interface UnifiedGradeStudyData {
  packId: BookletPackId;
  gradeLabelAr: string;
  gradeLabelEn: string;
  totalLessons: number;
  lessons: UnifiedStudyLesson[];
  revisionPlan: DailyRevisionSlot[];
}

const escapeHtml = (v: unknown) =>
  String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const shortenForBank = (ans: string): string => {
  const clean = String(ans || '').trim();
  if (!clean) return '';
  return clean.split(/[;(]/)[0].trim();
};

const toShortHintWords = (ans: string): string => {
  const words = shortenForBank(ans).split(/\s+/).filter(Boolean);
  return words.length <= 4 ? words.join(' ') : words.slice(0, 4).join(' ');
};

export function getUnifiedGradeStudyData(packId: BookletPackId): UnifiedGradeStudyData {
  let rawSummaries: Array<{
    lessonId: string;
    unitNumber?: number;
    titleEn: string;
    titleAr: string;
    keyPointsEn?: string[];
    keyPointsAr?: string[];
    keyTerms?: Array<{ term: string; meaningAr: string }>;
  }> = [];
  let rawBank: Array<{
    id: string;
    lessonId: string;
    unitNumber?: number;
    questionType: string;
    questionText: string;
    options?: string[];
    correctAnswer: string;
    keywords?: string[];
    marks?: number;
    explanation?: string;
  }> = [];
  let gradeLabelAr = 'الصف الرابع الابتدائي';
  let gradeLabelEn = 'Grade 4 ICT';

  if (packId === 'prep1_full') {
    gradeLabelAr = 'الصف الأول الإعدادي';
    gradeLabelEn = 'Prep 1 ICT';
    rawSummaries = PREP1_TERM1_SUMMARIES.map((s) => ({
      lessonId: s.lessonId,
      unitNumber: s.lessonNumber <= 5 ? 1 : 2,
      titleEn: s.titleEn,
      titleAr: s.titleAr,
      keyPointsEn: s.keyPointsEn,
      keyPointsAr: s.keyPointsAr,
      keyTerms: []
    }));
    rawBank = PREP1_ICT_TERM1_BANK;
  } else if (packId === 'grade5_full') {
    gradeLabelAr = 'الصف الخامس الابتدائي';
    gradeLabelEn = 'Grade 5 ICT';
    rawSummaries = GRADE5_ICT_SUMMARIES;
    rawBank = GRADE5_ICT_BANK;
  } else if (packId === 'grade6_full') {
    gradeLabelAr = 'الصف السادس الابتدائي';
    gradeLabelEn = 'Grade 6 ICT';
    rawSummaries = GRADE6_ICT_SUMMARIES;
    rawBank = GRADE6_ICT_BANK;
  } else if (packId === 'prep2_full') {
    gradeLabelAr = 'الصف الثاني الإعدادي';
    gradeLabelEn = 'Prep 2 ICT & Web Design';
    rawSummaries = PREP2_ICT_TERM1_SUMMARIES;
    rawBank = PREP2_ICT_TERM1_BANK;
  } else if (packId === 'prep3_full') {
    gradeLabelAr = 'الصف الثالث الإعدادي';
    gradeLabelEn = 'Prep 3 ICT & Python';
    rawSummaries = PREP3_ICT_2027_SUMMARIES;
    rawBank = PREP3_ICT_2027_BANK;
  } else if (packId === 'sec1_full') {
    gradeLabelAr = 'الصف الأول الثانوي';
    gradeLabelEn = 'Sec 1 Programming & AI';
    rawSummaries = SEC1_ICT_TERM1_SUMMARIES;
    rawBank = SEC1_ICT_TERM1_BANK;
  } else if (packId === 'sec2_full') {
    gradeLabelAr = 'الصف الثاني الثانوي (بكالوريا)';
    gradeLabelEn = 'Sec 2 Baccalaureate';
    rawSummaries = SEC2_BILINGUAL_LESSON_SUMMARIES.map((m) => ({
      lessonId: m.lessonId,
      unitNumber: m.unitNumber,
      titleEn: m.titleEn,
      titleAr: m.titleAr,
      keyPointsEn: m.lines.map((l) => l.en),
      keyPointsAr: m.lines.map((l) => l.ar),
      keyTerms: m.keyTerms
    }));
    rawBank = SEC2_BACCALAUREATE_BANK;
  } else {
    gradeLabelAr = 'الصف الرابع الابتدائي';
    gradeLabelEn = 'Grade 4 ICT';
    rawSummaries = [...GRADE4_UNIT1_SUMMARIES, ...GRADE4_UNIT2_SUMMARIES];
    rawBank = GRADE4_ICT_TERM1_BANK;
  }

  const normalizedBank: UnifiedStudyQuestion[] = rawBank.map((q) => ({
    id: q.id,
    lessonId: q.lessonId,
    questionType: (q.questionType === 'mcq' ||
    q.questionType === 'true_false' ||
    q.questionType === 'fill_blanks' ||
    q.questionType === 'short_answer'
      ? q.questionType
      : 'short_answer') as UnifiedStudyQuestion['questionType'],
    questionText: q.questionText,
    options: Array.isArray(q.options) ? q.options : undefined,
    correctAnswer: String(q.correctAnswer || ''),
    keywords: q.keywords,
    marks: Number(q.marks) || 1,
    explanation: String(q.explanation || '')
  }));

  const lessons: UnifiedStudyLesson[] = rawSummaries.map((s, idx) => {
    let qs = normalizedBank.filter((q) => q.lessonId === s.lessonId);
    // If a lesson has fewer than 3 questions, supplement carefully from adjacent questions in same bank without duplicates
    if (qs.length < 2 && normalizedBank.length > 0) {
      const start = (idx * 3) % normalizedBank.length;
      const extras = normalizedBank.slice(start, start + 3).filter((e) => !qs.some((x) => x.id === e.id));
      qs = [...qs, ...extras];
    }

    const mcq = qs.filter((q) => q.questionType === 'mcq');
    const trueFalse = qs.filter((q) => q.questionType === 'true_false');
    const fillBlanks = qs.filter((q) => q.questionType === 'fill_blanks');
    const shortAnswer = qs.filter((q) => q.questionType === 'short_answer');

    // Keep word bank crisp & shuffled deterministically
    const baseWords = fillBlanks.map((q) => shortenForBank(q.correctAnswer)).filter(Boolean);
    const distractors = normalizedBank
      .filter((q) => q.questionType === 'fill_blanks' && q.lessonId !== s.lessonId)
      .map((q) => shortenForBank(q.correctAnswer))
      .filter((w) => w && !baseWords.includes(w))
      .slice(0, 2);
    const wordBank = Array.from(new Set([...baseWords, ...distractors])).sort((a, b) =>
      a.localeCompare(b)
    );

    const keyPointsEn = s.keyPointsEn && s.keyPointsEn.length > 0
      ? s.keyPointsEn
      : qs.slice(0, 3).map((q) => `${q.questionText.replace(/_{2,}/g, q.correctAnswer)}${q.explanation ? ` (${q.explanation})` : ''}`);

    return {
      lessonId: s.lessonId,
      modelNumber: idx + 1,
      unitNumber: Number(s.unitNumber) || (idx < Math.ceil(rawSummaries.length / 2) ? 1 : 2),
      titleEn: s.titleEn,
      titleAr: s.titleAr,
      keyPointsEn,
      keyPointsAr: s.keyPointsAr || [],
      keyTerms: s.keyTerms || [],
      mcq,
      trueFalse,
      fillBlanks,
      shortAnswer,
      wordBank
    };
  });

  // Build dynamic revision plan aligned with official exams (Prep 1: Saturday, Prep 2: Sunday 4-6 PM)
  const isPrep1 = packId === 'prep1_full';
  const calendarDays = isPrep1
    ? [
        { dateLabel: '23 ديسمبر', dayAr: 'الأربعاء' },
        { dateLabel: '24 ديسمبر', dayAr: 'الخميس' },
        { dateLabel: '25 ديسمبر', dayAr: 'الجمعة' },
        { dateLabel: '26 ديسمبر', dayAr: 'السبت' },
        { dateLabel: '27 ديسمبر', dayAr: 'الأحد' },
        { dateLabel: '28 ديسمبر', dayAr: 'الإثنين' },
        { dateLabel: '29 ديسمبر', dayAr: 'الثلاثاء' },
        { dateLabel: '30 ديسمبر', dayAr: 'الأربعاء' },
        { dateLabel: '31 ديسمبر', dayAr: 'الخميس' },
        { dateLabel: '1 يناير', dayAr: 'الجمعة (ليلة الامتحان)' }
      ]
    : [
        { dateLabel: '23 ديسمبر', dayAr: 'الأربعاء' },
        { dateLabel: '24 ديسمبر', dayAr: 'الخميس' },
        { dateLabel: '25 ديسمبر', dayAr: 'الجمعة' },
        { dateLabel: '26 ديسمبر', dayAr: 'السبت' },
        { dateLabel: '27 ديسمبر', dayAr: 'الأحد' },
        { dateLabel: '28 ديسمبر', dayAr: 'الإثنين' },
        { dateLabel: '29 ديسمبر', dayAr: 'الثلاثاء' },
        { dateLabel: '30 ديسمبر', dayAr: 'الأربعاء' },
        { dateLabel: '31 ديسمبر', dayAr: 'الخميس' },
        { dateLabel: '1 يناير', dayAr: 'الجمعة' },
        { dateLabel: '2 يناير', dayAr: 'السبت (ليلة الامتحان)' }
      ];

  const studyDaysCount = isPrep1 ? 7 : 8; // Cover all lessons first, final 3 days = full review + mock exams + night-before prep
  const perDay = Math.max(1, Math.ceil(lessons.length / studyDaysCount));
  const revisionPlan: DailyRevisionSlot[] = calendarDays.map((d, i) => {
    if (i < studyDaysCount) {
      const start = i * perDay;
      const slice = lessons.slice(start, start + perDay);
      if (slice.length > 0) {
        return {
          ...d,
          lessonRange: slice.length === 1 ? `درس ${slice[0].modelNumber}` : `دروس ${slice[0].modelNumber}–${slice[slice.length - 1].modelNumber}`,
          focusTitle: slice.map((l) => l.titleAr.replace(/^الدرس\s*[\d-]+\s*:\s*/, '')).join(' + '),
          lessonIds: slice.map((l) => l.lessonId)
        };
      }
    }
    if (i === calendarDays.length - 3) {
      return {
        ...d,
        lessonRange: 'مراجعة شاملة',
        focusTitle: 'قراءة ملخص الـ 3 صفحات + حفظ المصطلحات الإنجليزية كاملة',
        lessonIds: []
      };
    }
    if (i === calendarDays.length - 2) {
      return {
        ...d,
        lessonRange: 'نموذج 1',
        focusTitle: 'حل نموذج امتحان 1 بوضع الاختبار + تصحيح الأخطاء',
        lessonIds: []
      };
    }
    return {
      ...d,
      lessonRange: 'ليلة الامتحان',
      focusTitle: isPrep1
        ? 'مراجعة ليلة الامتحان (امتحان السبت 2 يناير) + حل نموذج 2 ونقاط الضعف'
        : 'مراجعة ليلة الامتحان (امتحان الأحد 3 يناير) + حل نموذج 2 ونقاط الضعف',
      lessonIds: []
    };
  });

  return {
    packId,
    gradeLabelAr,
    gradeLabelEn,
    totalLessons: lessons.length,
    lessons,
    revisionPlan
  };
}

/**
 * Generates a guaranteed 3-page A4 PDF summary for the entire Term 1 syllabus.
 * Page 1: First half / Unit 1 | Page 2: Second half / Unit 2 | Page 3: Key Terms + Revision Checklist (Dec 21-31)
 */
export function buildThreePageSummaryHtml(
  packId: BookletPackId,
  opts?: { centerName?: string; authorName?: string }
): string {
  const data = getUnifiedGradeStudyData(packId);
  const centerName = escapeHtml(opts?.centerName || 'مركز النجاح للتدريب والاستشارات');
  const authorName = escapeHtml(opts?.authorName || 'د. محمد رمضان بخيت');
  const mid = Math.ceil(data.lessons.length / 2);
  const part1 = data.lessons.slice(0, mid);
  const part2 = data.lessons.slice(mid);
  const allTerms = data.lessons.flatMap((l) => l.keyTerms).slice(0, 18);

  const renderLessonCard = (l: UnifiedStudyLesson) => {
    const isPairedBilingual = l.keyPointsEn.length > 0 && l.keyPointsAr.length === l.keyPointsEn.length;
    return `
    <div class="l-card">
      <div class="l-head">
        <span class="l-num">L${l.modelNumber}</span>
        <div>
          <div class="l-en">${escapeHtml(l.titleEn)}</div>
          <div class="l-ar" dir="rtl">${escapeHtml(l.titleAr)}</div>
        </div>
      </div>
      ${
        isPairedBilingual
          ? `<div style="display:flex;flex-direction:column;gap:3px;">
              ${l.keyPointsEn
                .slice(0, 4)
                .map(
                  (enPt, idx) => `
                <div style="border-bottom:1px dashed #e2e8f0;padding-bottom:2px;">
                  <div style="font-size:9px;color:#0f172a;">• ${escapeHtml(enPt)}</div>
                  <div dir="rtl" style="font-size:8.6px;color:#0f766e;font-weight:600;margin-top:1px;">↳ ${escapeHtml(l.keyPointsAr[idx] || '')}</div>
                </div>`
                )
                .join('')}
            </div>`
          : `<ul class="l-pts">
              ${l.keyPointsEn.slice(0, 4).map((p) => `<li>${escapeHtml(p)}</li>`).join('')}
            </ul>
            ${l.keyPointsAr.length ? `<div class="l-ar-note" dir="rtl">${l.keyPointsAr.slice(0, 2).map((p) => escapeHtml(p)).join(' • ')}</div>` : ''}`
      }
    </div>
  `;
  };

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(data.gradeLabelEn)} — 3-Page Term 1 Summary</title>
  <style>
    @page { size: A4 portrait; margin: 8mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    body { margin: 0; font-family: 'Segoe UI', Tahoma, Arial, sans-serif; color: #0f172a; font-size: 9.8px; line-height: 1.38; }
    .pg { page-break-after: always; break-after: page; display: flex; flex-direction: column; min-height: 277mm; justify-content: space-between; }
    .pg:last-child { page-break-after: auto; break-after: auto; }
    .hdr { background: linear-gradient(135deg, #1e3a8a, #0f766e); color: #fff; padding: 9px 14px; border-radius: 10px; display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; }
    .hdr h1 { margin: 0; font-size: 14px; }
    .hdr span { font-size: 10px; opacity: 0.92; font-weight: 700; }
    .grid2 { display: grid; grid-template-columns: repeat(2, 1fr); gap: 7px; flex: 1; align-content: start; }
    .l-card { border: 1.2px solid #cbd5e1; border-radius: 8px; padding: 6px 8px; background: #fff; break-inside: avoid; }
    .l-head { display: flex; align-items: center; gap: 6px; border-bottom: 1px solid #e2e8f0; padding-bottom: 4px; margin-bottom: 4px; }
    .l-num { background: #1e3a8a; color: #fff; font-weight: 900; font-size: 9px; padding: 2px 6px; border-radius: 5px; flex-shrink: 0; }
    .l-en { font-weight: 800; color: #1e3a8a; font-size: 9.8px; }
    .l-ar { font-weight: 700; color: #0f766e; font-size: 9px; }
    .l-pts { margin: 0; padding-left: 14px; }
    .l-pts li { margin-bottom: 2px; }
    .l-ar-note { margin-top: 4px; background: #f8fafc; border-right: 3px solid #0f766e; padding: 3px 6px; font-size: 8.8px; color: #334155; border-radius: 3px; }
    .terms-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; margin-bottom: 8px; }
    .t-chip { border: 1px solid #93c5fd; background: #eff6ff; border-radius: 7px; padding: 5px 7px; }
    .t-chip strong { color: #1e3a8a; display: block; font-size: 9.8px; }
    .t-chip span { color: #334155; font-size: 8.8px; }
    .plan-tbl { width: 100%; border-collapse: collapse; margin-top: 6px; font-size: 9.5px; }
    .plan-tbl th { background: #1e3a8a; color: #fff; padding: 5px 7px; text-align: right; }
    .plan-tbl td { border: 1px solid #cbd5e1; padding: 4px 7px; text-align: right; }
    .plan-tbl tr:nth-child(even) { background: #f8fafc; }
    .sec-bar { background: #0f766e; color: #fff; padding: 5px 10px; border-radius: 6px; font-weight: 800; font-size: 10.5px; margin: 6px 0; }
    .ftr { border-top: 1px solid #cbd5e1; margin-top: 6px; padding-top: 4px; display: flex; justify-content: space-between; font-size: 9px; color: #475569; }
  </style>
</head>
<body>
  <!-- PAGE 1 -->
  <div class="pg">
    <div>
      <div class="hdr">
        <div>
          <h1>${escapeHtml(data.gradeLabelEn)} — Complete Term 1 Summary (1 / 3)</h1>
          <span dir="rtl">${centerName} · ملخص الترم الأول الكامل في 3 صفحات — ${escapeHtml(data.gradeLabelAr)}</span>
        </div>
        <span>Page 1 of 3</span>
      </div>
      <div class="grid2">${part1.map(renderLessonCard).join('')}</div>
    </div>
    <div class="ftr"><span>Prepared by ${authorName}</span><span>${escapeHtml(data.gradeLabelEn)} · Part 1</span></div>
  </div>

  <!-- PAGE 2 -->
  <div class="pg">
    <div>
      <div class="hdr">
        <div>
          <h1>${escapeHtml(data.gradeLabelEn)} — Complete Term 1 Summary (2 / 3)</h1>
          <span dir="rtl">${centerName} · تابع ملخص الدروس — ${escapeHtml(data.gradeLabelAr)}</span>
        </div>
        <span>Page 2 of 3</span>
      </div>
      <div class="grid2">${part2.map(renderLessonCard).join('')}</div>
    </div>
    <div class="ftr"><span>Prepared by ${authorName}</span><span>${escapeHtml(data.gradeLabelEn)} · Part 2</span></div>
  </div>

  <!-- PAGE 3 -->
  <div class="pg">
    <div>
      <div class="hdr">
        <div>
          <h1>${escapeHtml(data.gradeLabelEn)} — Key Terms &amp; Exam Plan (3 / 3)</h1>
          <span dir="rtl">${centerName} · المصطلحات وخطة المراجعة حتى ليلة الامتحان</span>
        </div>
        <span>Page 3 of 3</span>
      </div>
      ${allTerms.length > 0 ? `
        <div class="sec-bar" dir="rtl">أهم المصطلحات المتوقعة في الامتحان (Key Exam Glossary)</div>
        <div class="terms-grid">
          ${allTerms.map((t) => `<div class="t-chip"><strong>${escapeHtml(t.term)}</strong><span dir="rtl">${escapeHtml(t.meaningAr)}</span></div>`).join('')}
        </div>
      ` : ''}
      <div class="sec-bar" dir="rtl">خطة المراجعة اليومية حتى ليلة الامتحان (أولى إعدادي: 2 يناير · رابعة/خامسة/سادسة: 3 يناير)</div>
      <table class="plan-tbl" dir="rtl">
        <thead>
          <tr><th style="width:18%;">التاريخ</th><th style="width:14%;">اليوم</th><th style="width:18%;">النطاق</th><th>موضوع المراجعة والمهام</th><th style="width:8%;">تم؟</th></tr>
        </thead>
        <tbody>
          ${data.revisionPlan.map((r) => `
            <tr>
              <td><strong>${escapeHtml(r.dateLabel)}</strong></td>
              <td>${escapeHtml(r.dayAr)}</td>
              <td>${escapeHtml(r.lessonRange)}</td>
              <td>${escapeHtml(r.focusTitle)}</td>
              <td style="text-align:center;">☐</td>
            </tr>`).join('')}
        </tbody>
      </table>
    </div>
    <div class="ftr"><span>Prepared by ${authorName}</span><span dir="rtl">بالتوفيق والتفوق الدائم — ${centerName}</span></div>
  </div>
</body>
</html>`;
}

/**
 * Prints the per-lesson practice workbook (1 clean A4 page per lesson: Model X — Lesson Y)
 * Exact requested section order:
 * 1) Choose   2) True or False   3) Complete (with Word Bank above)   4) Answer (2-4 words)
 */
export function buildLessonWorkbookHtml(
  packId: BookletPackId,
  opts?: { studentName?: string; includeAnswerKey?: boolean; centerName?: string; authorName?: string; lessonId?: string }
): string {
  const data = getUnifiedGradeStudyData(packId);
  const centerName = escapeHtml(opts?.centerName || 'مركز النجاح للتدريب والاستشارات');
  const authorName = escapeHtml(opts?.authorName || 'د. محمد رمضان بخيت');
  const studentLine = opts?.studentName ? escapeHtml(opts.studentName) : '..................................';
  const lessons = opts?.lessonId ? data.lessons.filter((l) => l.lessonId === opts.lessonId) : data.lessons;

  const pagesHtml = lessons
    .map((l) => {
      const totalQs = l.mcq.length + l.trueFalse.length + l.fillBlanks.length + l.shortAnswer.length;
      return `
      <div class="wb-page">
        <div>
          <div class="wb-hdr">
            <div>
              <h1>Model (${l.modelNumber}) — ${escapeHtml(l.titleEn)}</h1>
              <p dir="rtl">${centerName} · ${escapeHtml(data.gradeLabelAr)} — ورقة مراجعة: ${escapeHtml(l.titleAr)}</p>
            </div>
            <div class="score-pill">Score: ___ / ${totalQs}</div>
          </div>
          <div class="meta-bar">
            <span>Student: ${studentLine}</span>
            <span>Grade: ${escapeHtml(data.gradeLabelEn)}</span>
            <span>Mode: Practice / Review</span>
          </div>

          ${l.mcq.length ? `
            <div class="sec">
              <div class="sec-h">1. Choose the correct answer:</div>
              ${l.mcq.map((q, i) => `
                <div class="q-row">
                  <strong>${i + 1}.</strong> ${escapeHtml(q.questionText)}
                  ${q.options?.length ? `<div class="opts">${q.options.map((o, oi) => `<span>${String.fromCharCode(65 + oi)}) ${escapeHtml(o)}</span>`).join('')}</div>` : ''}
                </div>`).join('')}
            </div>` : ''}

          ${l.trueFalse.length ? `
            <div class="sec">
              <div class="sec-h">2. Put (True) or (False):</div>
              ${l.trueFalse.map((q, i) => `
                <div class="q-row">
                  <span class="tf">( &nbsp; True &nbsp; / &nbsp; False &nbsp; )</span>
                  <strong>${i + 1}.</strong> ${escapeHtml(q.questionText)}
                </div>`).join('')}
            </div>` : ''}

          ${l.fillBlanks.length ? `
            <div class="sec">
              <div class="sec-h">3. Complete using the Word Bank:</div>
              <div class="wb-box"><strong>Word Bank:</strong> ${l.wordBank.map((w) => `<span class="chip">${escapeHtml(w)}</span>`).join(' ')}</div>
              ${l.fillBlanks.map((q, i) => `<div class="q-row"><strong>${i + 1}.</strong> ${escapeHtml(q.questionText)}</div>`).join('')}
            </div>` : ''}

          ${l.shortAnswer.length ? `
            <div class="sec">
              <div class="sec-h">4. Answer briefly (2–4 words):</div>
              ${l.shortAnswer.map((q, i) => `
                <div class="q-row">
                  <strong>${i + 1}.</strong> ${escapeHtml(q.questionText)}
                  <div class="ans-line">Answer: ........................................................................................</div>
                </div>`).join('')}
            </div>` : ''}
        </div>
        <div class="ftr"><span>Prepared by ${authorName}</span><span>${escapeHtml(data.gradeLabelEn)} · Model ${l.modelNumber}</span></div>
      </div>`;
    })
    .join('');

  const answerKeyHtml = opts?.includeAnswerKey
    ? `
      <div class="wb-page">
        <div>
          <div class="wb-hdr" style="background:linear-gradient(135deg,#065f46,#0f766e);">
            <div>
              <h1>Model Answer Key — ${escapeHtml(data.gradeLabelEn)}</h1>
              <p dir="rtl">نموذج الإجابة المختصر والمعتمد لكل درس (${escapeHtml(data.gradeLabelAr)})</p>
            </div>
          </div>
          ${lessons.map((l) => `
            <div class="ak-block">
              <div class="ak-title">Model (${l.modelNumber}) — ${escapeHtml(l.titleEn)}</div>
              <div class="ak-list">
                ${[
                  ...l.mcq.map((q, i) => `Choose ${i + 1}: <b>${escapeHtml(q.correctAnswer)}</b>`),
                  ...l.trueFalse.map((q, i) => `T/F ${i + 1}: <b>${escapeHtml(q.correctAnswer)}</b>`),
                  ...l.fillBlanks.map((q, i) => `Complete ${i + 1}: <b>${escapeHtml(shortenForBank(q.correctAnswer))}</b>`),
                  ...l.shortAnswer.map((q, i) => `Answer ${i + 1}: <b>${escapeHtml(toShortHintWords(q.correctAnswer))}</b>`)
                ].join(' &nbsp;|&nbsp; ')}
              </div>
            </div>`).join('')}
        </div>
        <div class="ftr"><span>Prepared by ${authorName}</span><span dir="rtl">${centerName}</span></div>
      </div>`
    : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(data.gradeLabelEn)} — Lesson Review Workbook</title>
  <style>
    @page { size: A4 portrait; margin: 9mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    body { margin: 0; font-family: 'Segoe UI', Tahoma, Arial, sans-serif; color: #0f172a; font-size: 10.5px; line-height: 1.48; }
    .wb-page { page-break-after: always; break-after: page; display: flex; flex-direction: column; justify-content: space-between; min-height: 276mm; }
    .wb-page:last-child { page-break-after: auto; break-after: auto; }
    .wb-hdr { background: linear-gradient(135deg, #1e3a8a, #2563eb); color: #fff; border-radius: 10px; padding: 9px 14px; display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; }
    .wb-hdr h1 { margin: 0; font-size: 13.5px; }
    .wb-hdr p { margin: 2px 0 0; font-size: 10px; opacity: 0.92; }
    .score-pill { background: #fff; color: #1e3a8a; font-weight: 900; padding: 5px 12px; border-radius: 8px; font-size: 11px; flex-shrink: 0; }
    .meta-bar { display: flex; justify-content: space-between; border: 1px solid #cbd5e1; border-radius: 7px; padding: 5px 10px; font-weight: 700; margin-bottom: 9px; background: #f8fafc; font-size: 10px; }
    .sec { margin-bottom: 9px; }
    .sec-h { background: #eff6ff; color: #1e3a8a; border-left: 4px solid #1e3a8a; padding: 4px 10px; font-weight: 800; font-size: 11px; margin-bottom: 5px; border-radius: 4px; }
    .wb-box { border: 1.5px dashed #2563eb; background: #f0f9ff; padding: 6px 10px; border-radius: 8px; margin-bottom: 6px; }
    .chip { display: inline-block; background: #fff; border: 1px solid #93c5fd; color: #1e3a8a; font-weight: 800; padding: 1px 8px; border-radius: 99px; margin: 2px 4px 2px 0; font-size: 10px; }
    .q-row { border-bottom: 1px solid #e2e8f0; padding: 5px 4px; break-inside: avoid; }
    .opts { display: grid; grid-template-columns: repeat(2, 1fr); gap: 3px 16px; margin-top: 3px; padding-left: 14px; color: #1e293b; }
    .tf { float: right; font-weight: 700; color: #334155; }
    .ans-line { margin-top: 5px; color: #64748b; padding-left: 14px; }
    .ak-block { border-bottom: 1px solid #cbd5e1; padding: 5px 2px; break-inside: avoid; }
    .ak-title { font-weight: 800; color: #065f46; font-size: 10.5px; }
    .ak-list { font-size: 9.8px; color: #1e293b; margin-top: 2px; }
    .ftr { border-top: 1px solid #cbd5e1; padding-top: 4px; display: flex; justify-content: space-between; font-size: 9px; color: #475569; margin-top: 8px; }
  </style>
</head>
<body>
  ${pagesHtml}
  ${answerKeyHtml}
</body>
</html>`;
}
