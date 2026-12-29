import React, { useMemo, useState, useEffect } from 'react';
import {
  BookOpen,
  Printer,
  Play,
  CheckCircle2,
  XCircle,
  Calendar,
  Trophy,
  ChevronLeft,
  ChevronRight,
  X,
  RotateCcw,
  GraduationCap,
  Check
} from 'lucide-react';
import { BookletPackId, detectBookletPackForStudent, printHtmlAsA4Iframe } from '../../utils/bookletPrintHelper';
import {
  getUnifiedGradeStudyData,
  buildThreePageSummaryHtml,
  buildLessonWorkbookHtml,
  UnifiedStudyLesson,
  UnifiedStudyQuestion
} from '../../utils/studyDeckPrintHelper';

interface GradeStudyAndPracticeHubProps {
  student?: {
    fullName?: string;
    code?: string;
    grade?: string;
    stage?: string;
    schoolGrade?: string;
    courseName?: string;
    groupName?: string;
  } | null;
  authorName?: string;
  onToast?: (msg: string, type?: 'success' | 'error' | 'info') => void;
  defaultSection?: 'summary' | 'practice' | 'plan';
}

type SavedLessonResult = {
  bestScore: number;
  total: number;
  pct: number;
  lastDate: string;
};

const normalizeText = (s: string) =>
  String(s || '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const shortenBankWord = (ans: string) => String(ans || '').split(/[;(]/)[0].trim();

const checkShortAnswerMatch = (q: UnifiedStudyQuestion, studentAns: string): boolean => {
  const cleanStu = normalizeText(studentAns);
  if (!cleanStu) return false;
  const cleanCorrect = normalizeText(shortenBankWord(q.correctAnswer));
  if (!cleanCorrect) return false;
  if (cleanStu === cleanCorrect || cleanStu.includes(cleanCorrect) || cleanCorrect.includes(cleanStu)) return true;
  if (Array.isArray(q.keywords) && q.keywords.length > 0) {
    return q.keywords.some((kw) => cleanStu.includes(normalizeText(kw)));
  }
  const tokens = cleanCorrect.split(' ').filter((w) => w.length >= 4);
  if (tokens.length === 0) return false;
  const hits = tokens.filter((t) => cleanStu.includes(t)).length;
  return hits >= Math.max(1, Math.ceil(tokens.length / 2));
};

export const GradeStudyAndPracticeHub: React.FC<GradeStudyAndPracticeHubProps> = ({
  student,
  authorName = 'د. محمد رمضان بخيت',
  onToast,
  defaultSection = 'summary'
}) => {
  const profile = useMemo(() => detectBookletPackForStudent(student || {}), [student]);
  const packId: BookletPackId = profile.packId;
  const studyData = useMemo(() => getUnifiedGradeStudyData(packId), [packId]);

  const storageKey = `nagah_study_progress_${student?.code || 'guest'}_${packId}`;
  const [section, setSection] = useState<'summary' | 'practice' | 'plan'>(defaultSection);
  const [selectedLessonIdx, setSelectedLessonIdx] = useState(0);
  const [quizMode, setQuizMode] = useState<'practice' | 'exam'>('practice');
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [activeBlankId, setActiveBlankId] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [slideOpen, setSlideOpen] = useState(false);
  const [slideIdx, setSlideIdx] = useState(0);
  const [progress, setProgress] = useState<Record<string, SavedLessonResult>>(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      setProgress(raw ? JSON.parse(raw) : {});
    } catch {
      setProgress({});
    }
    setSelectedLessonIdx(0);
    setAnswers({});
    setSubmitted(false);
    setActiveBlankId(null);
  }, [storageKey]);

  const activeLesson: UnifiedStudyLesson | undefined = studyData.lessons[selectedLessonIdx] || studyData.lessons[0];

  const allLessonQuestions: UnifiedStudyQuestion[] = useMemo(() => {
    if (!activeLesson) return [];
    return [
      ...activeLesson.mcq,
      ...activeLesson.trueFalse,
      ...activeLesson.fillBlanks,
      ...activeLesson.shortAnswer
    ];
  }, [activeLesson]);

  const evaluateQuestion = (q: UnifiedStudyQuestion, val: string): boolean => {
    const clean = String(val || '').trim();
    if (!clean) return false;
    if (q.questionType === 'mcq' || q.questionType === 'true_false') {
      return normalizeText(clean) === normalizeText(q.correctAnswer);
    }
    if (q.questionType === 'fill_blanks') {
      return normalizeText(clean) === normalizeText(shortenBankWord(q.correctAnswer));
    }
    return checkShortAnswerMatch(q, clean);
  };

  const liveScore = useMemo(() => {
    let correct = 0;
    for (const q of allLessonQuestions) {
      if (evaluateQuestion(q, answers[q.id] || '')) correct++;
    }
    return {
      correct,
      total: allLessonQuestions.length,
      pct: allLessonQuestions.length > 0 ? Math.round((correct / allLessonQuestions.length) * 100) : 0
    };
  }, [allLessonQuestions, answers]);

  const masteredCount = useMemo(
    () => Object.values(progress).filter((p) => p.pct >= 70).length,
    [progress]
  );

  const handleSelectLesson = (idx: number) => {
    setSelectedLessonIdx(idx);
    setAnswers({});
    setSubmitted(false);
    const l = studyData.lessons[idx];
    setActiveBlankId(l?.fillBlanks?.[0]?.id || null);
  };

  const handleFinishLesson = () => {
    if (!activeLesson) return;
    setSubmitted(true);
    const prev = progress[activeLesson.lessonId];
    const shouldUpdate = !prev || liveScore.correct >= prev.bestScore;
    if (shouldUpdate) {
      const next = {
        ...progress,
        [activeLesson.lessonId]: {
          bestScore: liveScore.correct,
          total: liveScore.total,
          pct: liveScore.pct,
          lastDate: new Date().toISOString().split('T')[0]
        }
      };
      setProgress(next);
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {}
    }

    // Sync practice score to server (with Offline Outbox fallback) so Trainer & Admin see results
    const attemptPayload = {
      idempotencyKey: `practice:${student?.code || 'guest'}:${packId}:${activeLesson.lessonId}:${liveScore.correct}:${liveScore.total}:${new Date().toISOString().slice(0, 16)}`,
      studentId: (student as any)?.id,
      studentCode: student?.code || 'guest',
      studentName: student?.fullName,
      groupId: (student as any)?.groupId,
      branchId: (student as any)?.branchId,
      gradeKey: packId.replace(/_full$/, ''),
      packId,
      lessonId: activeLesson.lessonId,
      lessonTitle: activeLesson.titleAr,
      score: liveScore.correct,
      totalQuestions: liveScore.total,
      source: 'home'
    };
    const token =
      typeof localStorage !== 'undefined'
        ? localStorage.getItem('nagah_auth_token') || localStorage.getItem('token') || ''
        : '';
    if (typeof fetch !== 'undefined' && student?.code) {
      fetch('/api/practice/record-attempt', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Idempotency-Key': attemptPayload.idempotencyKey,
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify(attemptPayload)
      }).catch(async () => {
        try {
          const { offlineSyncQueue } = await import('../../services/offlineSyncQueue');
          offlineSyncQueue.enqueue('/api/practice/record-attempt', 'POST', attemptPayload, {
            idempotencyKey: attemptPayload.idempotencyKey,
            entity: 'grade'
          });
        } catch {}
      });
    }

    onToast?.(
      `تم حفظ ومزامنة نتيجتك في Model (${activeLesson.modelNumber}): ${liveScore.correct}/${liveScore.total} (${liveScore.pct}%)`,
      liveScore.pct >= 70 ? 'success' : 'info'
    );
  };

  const handleResetLesson = () => {
    setAnswers({});
    setSubmitted(false);
    setActiveBlankId(activeLesson?.fillBlanks?.[0]?.id || null);
  };

  const handlePrintThreePages = () => {
    const html = buildThreePageSummaryHtml(packId, { authorName });
    printHtmlAsA4Iframe(html, `${studyData.gradeLabelAr} - ملخص 3 صفحات`);
  };

  const handlePrintSingleLesson = () => {
    if (!activeLesson) return;
    const html = buildLessonWorkbookHtml(packId, {
      lessonId: activeLesson.lessonId,
      studentName: student?.fullName,
      includeAnswerKey: true,
      authorName
    });
    printHtmlAsA4Iframe(html, `Model ${activeLesson.modelNumber} - ${activeLesson.titleAr}`);
  };

  const handlePrintFullWorkbook = () => {
    const html = buildLessonWorkbookHtml(packId, {
      studentName: student?.fullName,
      includeAnswerKey: true,
      authorName
    });
    printHtmlAsA4Iframe(html, `${studyData.gradeLabelAr} - مذكرة مراجعة الدروس`);
  };

  const showInstantFeedback = (qId: string) =>
    submitted || (quizMode === 'practice' && Boolean((answers[qId] || '').trim()));

  const totalSlides = studyData.lessons.length;
  const currentSlide = studyData.lessons[slideIdx] || studyData.lessons[0];

  return (
    <div className="space-y-4">
      {/* Compact Header & Unified 3-Mode Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-4 shadow-sm space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white">
                مركز المراجعة والمذاكرة — {studyData.gradeLabelAr}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {studyData.totalLessons} درس كامل · أتقنت {masteredCount}/{studyData.totalLessons} · خطة المراجعة حتى ليلة الامتحان
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={handlePrintThreePages}
              className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-black flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>طباعة الملخص PDF</span>
            </button>
            <button
              type="button"
              onClick={() => { setSlideIdx(0); setSlideOpen(true); }}
              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-black flex items-center gap-1.5 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              <span>عرض تقديمي</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-1.5 bg-slate-100 dark:bg-slate-950 p-1 rounded-2xl">
          {[
            { id: 'summary' as const, label: 'الملخص والعرض', icon: BookOpen },
            { id: 'practice' as const, label: 'تدريب واختبار الدروس', icon: Trophy },
            { id: 'plan' as const, label: 'خطة 21–31 ديسمبر', icon: Calendar }
          ].map((tab) => {
            const Icon = tab.icon;
            const active = section === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSection(tab.id)}
                className={`py-2 px-2 rounded-xl text-[11px] font-black flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  active
                    ? 'bg-white dark:bg-slate-800 text-indigo-700 dark:text-indigo-300 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* SECTION 1: 3-PAGE SUMMARY & SLIDES */}
      {section === 'summary' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-4 sm:p-5 space-y-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
            <span className="text-xs font-black text-slate-800 dark:text-slate-200">
              ملخص الترم الأول الموحد ({studyData.totalLessons} درس — متاح PDF للطباعة أو عرض شرائح على الموبايل واللابتوب)
            </span>
            <button
              type="button"
              onClick={handlePrintFullWorkbook}
              className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-[11px] font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-indigo-600" />
              <span>طباعة مذكرة الأسئلة الكاملة ({studyData.totalLessons} صفحة + الإجابات)</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {studyData.lessons.map((l, idx) => {
              const saved = progress[l.lessonId];
              return (
                <div
                  key={l.lessonId}
                  className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="inline-block px-2 py-0.5 rounded-md bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 text-[10px] font-black mb-1">
                        Model {l.modelNumber}
                      </span>
                      <h4 className="text-xs font-black text-slate-900 dark:text-white leading-snug">{l.titleAr}</h4>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold" dir="ltr">{l.titleEn}</p>
                    </div>
                    {saved && (
                      <span className={`shrink-0 px-2 py-0.5 rounded-lg text-[10px] font-black font-mono ${saved.pct >= 70 ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300' : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'}`}>
                        {saved.pct}%
                      </span>
                    )}
                  </div>
                  <div className="space-y-1.5 text-[11px]">
                    {Array.from({ length: Math.min(3, Math.max(l.keyPointsEn.length, l.keyPointsAr.length)) }).map((_, i) => (
                      <div key={i} className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 space-y-0.5">
                        {l.keyPointsEn[i] && (
                          <div className="text-slate-800 dark:text-slate-200 font-semibold leading-snug" dir="ltr">
                            • {l.keyPointsEn[i]}
                          </div>
                        )}
                        {l.keyPointsAr[i] && (
                          <div className="text-indigo-700 dark:text-indigo-300 font-bold leading-snug" dir="rtl">
                            {l.keyPointsAr[i]}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                  <div className="flex items-center gap-1.5 pt-1 flex-wrap">
                    <button
                      type="button"
                      onClick={() => { handleSelectLesson(idx); setSection('practice'); }}
                      className="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-black cursor-pointer"
                    >
                      حل أسئلة الدرس
                    </button>
                    <button
                      type="button"
                      onClick={() => { setSlideIdx(idx); setSlideOpen(true); }}
                      className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-[10px] font-bold cursor-pointer"
                    >
                      عرض كشريحة
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SECTION 2: LESSON-BY-LESSON PRACTICE & EXAM WORKBOOK */}
      {section === 'practice' && activeLesson && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-4 sm:p-5 space-y-4 shadow-sm">
          {/* Lesson pills strip */}
          <div className="flex overflow-x-auto gap-1.5 pb-1">
            {studyData.lessons.map((l, idx) => {
              const saved = progress[l.lessonId];
              const isSelected = idx === selectedLessonIdx;
              return (
                <button
                  key={l.lessonId}
                  type="button"
                  onClick={() => handleSelectLesson(idx)}
                  className={`shrink-0 px-3 py-1.5 rounded-xl text-[11px] font-black border flex items-center gap-1 cursor-pointer transition-all ${
                    isSelected
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                      : saved && saved.pct >= 70
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-700/50'
                      : 'bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800'
                  }`}
                >
                  {saved && saved.pct >= 70 && <Check className="w-3 h-3" />}
                  <span>Model {l.modelNumber}</span>
                </button>
              );
            })}
          </div>

          {/* Model Header + Mode Toggle + Print */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
            <div>
              <h4 className="text-sm font-black text-slate-900 dark:text-white">
                Model ({activeLesson.modelNumber}) — {activeLesson.titleAr}
              </h4>
              <p className="text-[11px] text-slate-500 font-semibold" dir="ltr">{activeLesson.titleEn}</p>
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <div className="flex bg-slate-100 dark:bg-slate-950 p-0.5 rounded-xl text-[11px] font-black">
                <button
                  type="button"
                  onClick={() => { setQuizMode('practice'); setSubmitted(false); }}
                  className={`px-2.5 py-1 rounded-lg cursor-pointer ${quizMode === 'practice' ? 'bg-white dark:bg-slate-800 text-emerald-700 dark:text-emerald-300 shadow-xs' : 'text-slate-500'}`}
                >
                  وضع التدريب
                </button>
                <button
                  type="button"
                  onClick={() => { setQuizMode('exam'); setSubmitted(false); }}
                  className={`px-2.5 py-1 rounded-lg cursor-pointer ${quizMode === 'exam' ? 'bg-white dark:bg-slate-800 text-indigo-700 dark:text-indigo-300 shadow-xs' : 'text-slate-500'}`}
                >
                  وضع الاختبار
                </button>
              </div>
              <button
                type="button"
                onClick={handlePrintSingleLesson}
                className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>طباعة الورقة A4</span>
              </button>
            </div>
          </div>

          {/* 1. CHOOSE (MCQ) */}
          {activeLesson.mcq.length > 0 && (
            <div className="space-y-2.5" dir="ltr">
              <div className="px-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 border-l-4 border-indigo-600 text-indigo-900 dark:text-indigo-200 text-xs font-black">
                1. Choose the correct answer:
              </div>
              {activeLesson.mcq.map((q, idx) => {
                const chosen = answers[q.id] || '';
                const reveal = showInstantFeedback(q.id);
                const isOk = evaluateQuestion(q, chosen);
                return (
                  <div
                    key={q.id}
                    className={`p-3 rounded-2xl border text-xs space-y-2 ${
                      reveal
                        ? isOk
                          ? 'bg-emerald-50/70 dark:bg-emerald-950/20 border-emerald-300 dark:border-emerald-700'
                          : 'bg-rose-50/70 dark:bg-rose-950/20 border-rose-300 dark:border-rose-700'
                        : 'bg-slate-50 dark:bg-slate-950/60 border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <div className="font-bold text-slate-900 dark:text-white flex items-start gap-2">
                      <span>{idx + 1}.</span>
                      <span className="flex-1">{q.questionText}</span>
                      {reveal && (isOk ? <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" /> : <XCircle className="w-4 h-4 text-rose-600 shrink-0" />)}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                      {(q.options || []).map((opt) => {
                        const isPicked = chosen === opt;
                        const isRightOpt = normalizeText(opt) === normalizeText(q.correctAnswer);
                        return (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: opt }))}
                            className={`text-left px-3 py-2 rounded-xl border text-[11px] font-semibold cursor-pointer transition-all ${
                              reveal && isRightOpt
                                ? 'bg-emerald-600 text-white border-emerald-600'
                                : reveal && isPicked && !isRightOpt
                                ? 'bg-rose-600 text-white border-rose-600'
                                : isPicked
                                ? 'bg-indigo-600 text-white border-indigo-600'
                                : 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-indigo-400'
                            }`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                    {reveal && q.explanation && (
                      <div className="text-[11px] text-slate-700 dark:text-slate-300 bg-white/80 dark:bg-slate-900 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700" dir="auto">
                        {isOk ? '✓ ' : `✓ Correct: ${q.correctAnswer} — `}{q.explanation}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* 2. TRUE OR FALSE */}
          {activeLesson.trueFalse.length > 0 && (
            <div className="space-y-2.5" dir="ltr">
              <div className="px-3 py-1.5 rounded-xl bg-teal-50 dark:bg-teal-950/50 border-l-4 border-teal-600 text-teal-900 dark:text-teal-200 text-xs font-black">
                2. Put (True) or (False):
              </div>
              {activeLesson.trueFalse.map((q, idx) => {
                const chosen = answers[q.id] || '';
                const reveal = showInstantFeedback(q.id);
                const isOk = evaluateQuestion(q, chosen);
                return (
                  <div
                    key={q.id}
                    className={`p-3 rounded-2xl border text-xs space-y-2 ${
                      reveal
                        ? isOk
                          ? 'bg-emerald-50/70 dark:bg-emerald-950/20 border-emerald-300 dark:border-emerald-700'
                          : 'bg-rose-50/70 dark:bg-rose-950/20 border-rose-300 dark:border-rose-700'
                        : 'bg-slate-50 dark:bg-slate-950/60 border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <span className="font-bold text-slate-900 dark:text-white">{idx + 1}. {q.questionText}</span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {['True', 'False'].map((val) => {
                          const isPicked = normalizeText(chosen) === normalizeText(val);
                          const isRight = normalizeText(q.correctAnswer) === normalizeText(val);
                          return (
                            <button
                              key={val}
                              type="button"
                              onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: val }))}
                              className={`px-3 py-1 rounded-lg border text-[11px] font-black cursor-pointer ${
                                reveal && isRight
                                  ? 'bg-emerald-600 text-white border-emerald-600'
                                  : reveal && isPicked && !isRight
                                  ? 'bg-rose-600 text-white border-rose-600'
                                  : isPicked
                                  ? 'bg-indigo-600 text-white border-indigo-600'
                                  : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700'
                              }`}
                            >
                              {val}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    {reveal && q.explanation && (
                      <div className="text-[11px] text-slate-700 dark:text-slate-300 bg-white/80 dark:bg-slate-900 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700" dir="auto">
                        {isOk ? '✓ ' : `✓ Correct: ${q.correctAnswer} — `}{q.explanation}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* 3. COMPLETE (WITH INTERACTIVE WORD BANK ABOVE) */}
          {activeLesson.fillBlanks.length > 0 && (
            <div className="space-y-2.5" dir="ltr">
              <div className="px-3 py-1.5 rounded-xl bg-sky-50 dark:bg-sky-950/50 border-l-4 border-sky-600 text-sky-900 dark:text-sky-200 text-xs font-black">
                3. Complete using the Word Bank (اضغط على السؤال ثم اختر الكلمة من البنك):
              </div>
              <div className="p-3 rounded-2xl border-2 border-dashed border-sky-400 bg-sky-50/70 dark:bg-sky-950/30 flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-black text-sky-900 dark:text-sky-200 mr-1">Word Bank:</span>
                {activeLesson.wordBank.map((word) => {
                  const used = activeLesson.fillBlanks.some((q) => answers[q.id] === word);
                  return (
                    <button
                      key={word}
                      type="button"
                      onClick={() => {
                        const targetId = activeBlankId || activeLesson.fillBlanks.find((q) => !answers[q.id])?.id || activeLesson.fillBlanks[0]?.id;
                        if (targetId) {
                          setAnswers((prev) => ({ ...prev, [targetId]: word }));
                          const nextEmpty = activeLesson.fillBlanks.find((q) => q.id !== targetId && !answers[q.id]);
                          if (nextEmpty) setActiveBlankId(nextEmpty.id);
                        }
                      }}
                      className={`px-3 py-1 rounded-full text-[11px] font-black border cursor-pointer transition-all ${
                        used
                          ? 'bg-sky-600 text-white border-sky-600 opacity-80'
                          : 'bg-white dark:bg-slate-900 text-sky-800 dark:text-sky-200 border-sky-300 dark:border-sky-700 hover:bg-sky-100'
                      }`}
                    >
                      {word}
                    </button>
                  );
                })}
              </div>
              {activeLesson.fillBlanks.map((q, idx) => {
                const chosen = answers[q.id] || '';
                const reveal = showInstantFeedback(q.id);
                const isOk = evaluateQuestion(q, chosen);
                const isActive = activeBlankId === q.id;
                return (
                  <div
                    key={q.id}
                    onClick={() => setActiveBlankId(q.id)}
                    className={`p-3 rounded-2xl border text-xs space-y-2 cursor-pointer ${
                      reveal
                        ? isOk
                          ? 'bg-emerald-50/70 dark:bg-emerald-950/20 border-emerald-300 dark:border-emerald-700'
                          : 'bg-rose-50/70 dark:bg-rose-950/20 border-rose-300 dark:border-rose-700'
                        : isActive
                        ? 'bg-sky-50/50 dark:bg-sky-950/20 border-sky-500 ring-1 ring-sky-400/50'
                        : 'bg-slate-50 dark:bg-slate-950/60 border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <div className="font-bold text-slate-900 dark:text-white flex items-center justify-between gap-2">
                      <span>{idx + 1}. {q.questionText}</span>
                      {chosen && (
                        <span className="shrink-0 px-2 py-0.5 rounded-lg bg-white dark:bg-slate-900 border border-sky-300 text-sky-700 dark:text-sky-300 font-black text-[11px]">
                          {chosen}
                        </span>
                      )}
                    </div>
                    {reveal && (
                      <div className="text-[11px] text-slate-700 dark:text-slate-300" dir="auto">
                        {isOk ? '✓ Correct! ' : `✓ Answer: ${shortenBankWord(q.correctAnswer)} — `}{q.explanation}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* 4. SHORT ANSWER (2-4 WORDS) */}
          {activeLesson.shortAnswer.length > 0 && (
            <div className="space-y-2.5" dir="ltr">
              <div className="px-3 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/50 border-l-4 border-amber-500 text-amber-900 dark:text-amber-200 text-xs font-black">
                4. Answer briefly (2–4 words max):
              </div>
              {activeLesson.shortAnswer.map((q, idx) => {
                const val = answers[q.id] || '';
                const reveal = submitted;
                const isOk = evaluateQuestion(q, val);
                return (
                  <div
                    key={q.id}
                    className={`p-3 rounded-2xl border text-xs space-y-2 ${
                      reveal
                        ? isOk
                          ? 'bg-emerald-50/70 dark:bg-emerald-950/20 border-emerald-300 dark:border-emerald-700'
                          : 'bg-rose-50/70 dark:bg-rose-950/20 border-rose-300 dark:border-rose-700'
                        : 'bg-slate-50 dark:bg-slate-950/60 border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <div className="font-bold text-slate-900 dark:text-white">{idx + 1}. {q.questionText}</div>
                    <input
                      type="text"
                      value={val}
                      onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                      placeholder="Write 2–4 words..."
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
                    />
                    {reveal && (
                      <div className="text-[11px] text-slate-700 dark:text-slate-300 bg-white/80 dark:bg-slate-900 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700" dir="auto">
                        {isOk ? '✓ Great! ' : `✓ Model Answer: ${shortenBankWord(q.correctAnswer)} — `}{q.explanation}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Action Footer & Saved Score Banner */}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={handleFinishLesson}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-sm"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>إنهاء وحفظ الدرجة</span>
              </button>
              <button
                type="button"
                onClick={handleResetLesson}
                className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>إعادة</span>
              </button>
              {selectedLessonIdx < studyData.lessons.length - 1 && (
                <button
                  type="button"
                  onClick={() => handleSelectLesson(selectedLessonIdx + 1)}
                  className="px-3 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 text-xs font-black cursor-pointer"
                >
                  الدرس التالي ←
                </button>
              )}
            </div>
            {(submitted || progress[activeLesson.lessonId]) && (
              <div className="px-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-700 text-xs font-black text-indigo-800 dark:text-indigo-200 font-mono">
                النتيجة: {submitted ? `${liveScore.correct}/${liveScore.total} (${liveScore.pct}%)` : `أفضل درجة: ${progress[activeLesson.lessonId].bestScore}/${progress[activeLesson.lessonId].total} (${progress[activeLesson.lessonId].pct}%)`}
              </div>
            )}
          </div>
        </div>
      )}

      {/* SECTION 3: DEC 21 → DEC 31 REVISION PLAN */}
      {section === 'plan' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-4 sm:p-5 space-y-3 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h4 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-indigo-600" />
                <span>
                  {studyData.packId === 'prep1_full'
                    ? 'خطة المراجعة اليومية — امتحان الصف الأول الإعدادي (السبت)'
                    : studyData.packId === 'prep2_full'
                    ? 'خطة المراجعة اليومية — امتحان الصف الثاني الإعدادي (الأحد 4–6 مساءً)'
                    : `خطة المراجعة اليومية الشاملة — ${studyData.gradeLabelAr}`}
                </span>
              </h4>
              <p className="text-[11px] text-slate-500">
                توزيع تلقائي لمنهج {studyData.gradeLabelAr} ({studyData.totalLessons} درس) مع مراجعة ليلة الامتحان.
              </p>
            </div>
            <button
              type="button"
              onClick={handlePrintThreePages}
              className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-black cursor-pointer shrink-0"
            >
              طباعة الخطة + الملخص
            </button>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {studyData.revisionPlan.map((slot, i) => {
              const firstLessonIdx = slot.lessonIds.length > 0 ? studyData.lessons.findIndex((l) => l.lessonId === slot.lessonIds[0]) : -1;
              return (
                <div key={i} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="shrink-0 w-20 text-center px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 font-black text-[10px] text-slate-800 dark:text-slate-200">
                      {slot.dateLabel}
                    </span>
                    <div className="min-w-0">
                      <div className="font-black text-slate-900 dark:text-white truncate">{slot.focusTitle}</div>
                      <div className="text-[10px] text-slate-500">{slot.dayAr} · {slot.lessonRange}</div>
                    </div>
                  </div>
                  {firstLessonIdx >= 0 && (
                    <button
                      type="button"
                      onClick={() => { handleSelectLesson(firstLessonIdx); setSection('practice'); }}
                      className="shrink-0 px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-700/50 text-[10px] font-black cursor-pointer"
                    >
                      ابدأ
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* FULL-SCREEN SLIDE PRESENTATION MODAL */}
      {slideOpen && currentSlide && (
        <div className="fixed inset-0 z-50 bg-slate-950/95 text-white flex flex-col justify-between p-4 sm:p-8">
          <div className="flex items-center justify-between gap-3">
            <div>
              <span className="text-[11px] font-bold text-indigo-300">{studyData.gradeLabelEn} · Slide {slideIdx + 1} / {totalSlides}</span>
              <h2 className="text-base sm:text-xl font-black">{currentSlide.titleAr}</h2>
            </div>
            <button
              type="button"
              onClick={() => setSlideOpen(false)}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 cursor-pointer"
              aria-label="إغلاق العرض"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex-1 flex flex-col items-center justify-center max-w-4xl mx-auto w-full py-6 space-y-5 overflow-y-auto">
            <div className="w-full bg-white/5 border border-white/15 rounded-3xl p-5 sm:p-8 space-y-4">
              <div className="text-center">
                <span className="inline-block px-3 py-1 rounded-full bg-indigo-500/30 border border-indigo-400/50 text-indigo-200 text-xs font-black mb-2">
                  Model {currentSlide.modelNumber}
                </span>
                <h3 className="text-xl sm:text-3xl font-black text-white" dir="ltr">{currentSlide.titleEn}</h3>
              </div>
              <div className="space-y-3">
                {Array.from({ length: Math.max(currentSlide.keyPointsEn.length, currentSlide.keyPointsAr.length) }).map((_, i) => (
                  <div key={i} className="p-3.5 rounded-2xl bg-white/5 border border-white/10 space-y-1.5">
                    {currentSlide.keyPointsEn[i] && (
                      <div className="text-sm sm:text-base text-white font-semibold" dir="ltr">
                        • {currentSlide.keyPointsEn[i]}
                      </div>
                    )}
                    {currentSlide.keyPointsAr[i] && (
                      <div className="text-sm sm:text-base text-emerald-200 font-bold" dir="rtl">
                        {currentSlide.keyPointsAr[i]}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 max-w-4xl mx-auto w-full">
            <button
              type="button"
              onClick={() => setSlideIdx((i) => Math.min(totalSlides - 1, i + 1))}
              disabled={slideIdx >= totalSlides - 1}
              className="px-4 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-30 text-xs sm:text-sm font-black flex items-center gap-1.5 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
              <span>التالي</span>
            </button>
            <span className="text-xs font-mono text-slate-400">{slideIdx + 1} / {totalSlides}</span>
            <button
              type="button"
              onClick={() => setSlideIdx((i) => Math.max(0, i - 1))}
              disabled={slideIdx <= 0}
              className="px-4 py-2.5 rounded-2xl bg-white/10 hover:bg-white/20 disabled:opacity-30 text-xs sm:text-sm font-black flex items-center gap-1.5 cursor-pointer"
            >
              <span>السابق</span>
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
