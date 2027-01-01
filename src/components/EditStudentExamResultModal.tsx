import React, { useState, useEffect } from 'react';
import {
  X, Save, RotateCcw, Sparkles, RefreshCw, Zap, CheckCircle2, FileText, ChevronDown, ChevronUp, Maximize2, Minimize2
} from 'lucide-react';
import { ExamResult, Trainee, Exam, ExamQuestion } from '../types';
import { api } from '../services/api';
import { useCenter } from '../context/CenterContext';
import { audioService } from '../services/audioService';

interface EditStudentExamResultModalProps {
  isOpen: boolean;
  onClose: () => void;
  result: (ExamResult & {
    attendanceStatus?: 'present' | 'absent' | 'excused';
    bonusMarks?: number;
    bonusNote?: string;
    trainerEvaluation?: string;
    answerReview?: any[];
  }) | null;
  exam: Exam | null;
  trainee?: Trainee | null;
  onResultUpdated: (updatedResult: ExamResult) => void;
}

export const EditStudentExamResultModal: React.FC<EditStudentExamResultModalProps> = ({
  isOpen,
  onClose,
  result,
  exam,
  trainee,
  onResultUpdated
}) => {
  const { showToast } = useCenter();
  const [score, setScore] = useState<number>(0);
  const [totalMarks, setTotalMarks] = useState<number>(100);
  const [bonusMarks, setBonusMarks] = useState<number>(0);
  const [bonusNote, setBonusNote] = useState<string>('');
  const [notes, setNotes] = useState('');
  const [trainerEvaluation, setTrainerEvaluation] = useState('');
  const [attendanceStatus, setAttendanceStatus] = useState<'present' | 'absent' | 'excused'>('present');
  const [reviewItems, setReviewItems] = useState<any[]>([]);
  const [isLoadingReview, setIsLoadingReview] = useState(false);
  const [showAnswerSheet, setShowAnswerSheet] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isGrantingRetake, setIsGrantingRetake] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    if (!result || !isOpen) return;
    const tot = Number(result.totalMarks) || Number(exam?.totalMarks) || 100;
    setScore(Number(result.score) || 0);
    setTotalMarks(tot);
    setBonusMarks(Number((result as any).bonusMarks) || 0);
    setBonusNote(String((result as any).bonusNote || ''));
    setNotes(result.notes || '');
    setTrainerEvaluation(String((result as any).trainerEvaluation || ''));
    setAttendanceStatus((result as any).attendanceStatus || 'present');

    const existingReview = Array.isArray((result as any).answerReview) ? (result as any).answerReview : [];
    if (existingReview.length > 0) {
      setReviewItems(existingReview.map((item: any) => ({ ...item })));
    } else if (exam?.id || result.examId) {
      setIsLoadingReview(true);
      api.getExamQuestions(exam?.id || result.examId)
        .then((qs: ExamQuestion[]) => {
          const list = Array.isArray(qs) ? qs : [];
          setReviewItems(
            list.map((q) => ({
              questionId: q.id,
              questionText: q.questionText,
              questionType: q.questionType,
              studentAnswer: '',
              correctAnswer: q.correctAnswer || '',
              marksTotal: Number(q.marks) || 1,
              marksEarned: 0,
              isCorrect: false,
              explanation: q.explanation || '',
              trainerNote: ''
            }))
          );
        })
        .catch(() => setReviewItems([]))
        .finally(() => setIsLoadingReview(false));
    } else {
      setReviewItems([]);
    }
  }, [result, exam, isOpen]);

  if (!isOpen || !result) return null;

  const passScore = Number(exam?.passingMarks) || Math.round(totalMarks * 0.5);
  const calculatedPct = Math.round((score / Math.max(totalMarks, 1)) * 100);
  const isPassed = score >= passScore && attendanceStatus !== 'absent';

  let calculatedRating = 'راسب';
  if (attendanceStatus === 'absent') calculatedRating = 'غائب';
  else if (calculatedPct >= 90) calculatedRating = 'ممتاز 🌟';
  else if (calculatedPct >= 80) calculatedRating = 'جيد جداً 🎯';
  else if (calculatedPct >= 65) calculatedRating = 'جيد 👍';
  else if (calculatedPct >= 50) calculatedRating = 'مقبول';

  const recalcFromReview = (nextItems: any[], nextBonus: number) => {
    if (nextItems.length === 0) return;
    const sum = nextItems.reduce((acc, it) => acc + (Number(it.marksEarned ?? it.earnedMarks ?? 0) || 0), 0);
    setScore(Math.max(0, Math.round((sum + nextBonus) * 100) / 100));
  };

  const updateQuestionItem = (qIdx: number, patch: Record<string, any>) => {
    setReviewItems((prev) => {
      const next = prev.map((it, i) => (i === qIdx ? { ...it, ...patch } : it));
      recalcFromReview(next, bonusMarks);
      return next;
    });
  };

  const handleApplyBonus = (pts: number) => {
    const nextBonus = Math.round((bonusMarks + pts) * 100) / 100;
    setBonusMarks(nextBonus);
    if (reviewItems.length > 0 && reviewItems.some(r => (Number(r.marksEarned) || 0) > 0 || r.studentAnswer)) {
      recalcFromReview(reviewItems, nextBonus);
    } else {
      setScore((prev) => Math.max(0, Math.round((prev + pts) * 100) / 100));
    }
    showToast(`تمت إضافة ${pts > 0 ? '+' + pts : pts} درجة بونص/تحسين ⚡`, 'info');
  };

  const handleSaveResult = async (e: React.FormEvent) => {
    e.preventDefault();
    if (score < 0) {
      showToast('يرجى إدخال درجة صالحة (0 أو أكثر)', 'error');
      return;
    }

    setIsSaving(true);
    try {
      const cleanRating = attendanceStatus === 'absent'
        ? 'غائب'
        : isPassed
        ? calculatedRating.replace(/[^\u0600-\u06FF\s]/g, '').trim()
        : 'راسب';

      const payload: Partial<ExamResult> & Record<string, any> = {
        examId: result.examId || exam?.id || '',
        traineeId: result.traineeId || trainee?.id || '',
        score,
        totalMarks,
        percentage: calculatedPct,
        rating: cleanRating as any,
        bonusMarks,
        bonusNote: bonusNote.trim(),
        notes: notes.trim(),
        trainerEvaluation: trainerEvaluation.trim(),
        updatedByTrainer: true,
        attendanceStatus,
        traineeName: result.traineeName || trainee?.fullName || (trainee as any)?.name || '',
        traineeCode: (result as any).traineeCode || trainee?.code || ''
      };

      if (reviewItems.length > 0) {
        payload.answerReview = reviewItems;
      }

      const isSynthetic = !result.id || String(result.id).startsWith('new-') || String(result.id).startsWith('draft-');
      const res = isSynthetic
        ? await api.submitExamResult(payload)
        : await api.updateExamResult(result.examId || exam?.id || '', result.id, payload);

      const finalResult: ExamResult = (res && res.result) ? res.result : ({ ...result, ...payload } as ExamResult);

      showToast('تم حفظ مراجعة الورقة وتحديث الدرجة وإرسالها لملف الطالب فوراً ✨✅', 'success');
      if (isPassed && Number(result.score) < passScore) {
        audioService.playSuccess();
      }
      onResultUpdated(finalResult);
      onClose();
    } catch (err: any) {
      console.error('Update result error:', err);
      showToast(err.message || 'فشل حفظ تعديل الدرجة', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleGrantSmartRetake = async (revoke = false) => {
    if (!result.id || String(result.id).startsWith('new-') || String(result.id).startsWith('draft-')) {
      showToast('يمكن إتاحة الإعادة للطلاب المسجل لهم محاولة بالفعل', 'warning');
      return;
    }
    setIsGrantingRetake(true);
    try {
      const res = await api.grantTraineeRetake(result.examId, result.id, {
        mode: 'keep_best',
        reason: revoke ? 'إغلاق إعادة المحاولة من المعلم' : 'إعادة الاختبار لتحسين الدرجة بناءً على طلب المعلم',
        revoke
      });

      showToast(
        revoke
          ? 'تم إغلاق إعادة المحاولة وإرجاع الاختبار مقفولاً للطالب 🔒'
          : 'تم تفعيل إمكانية إعادة الاختبار للطالب مع الاحتفاظ بدرجته الحالية! 🔄✨',
        'success'
      );
      if (!revoke) audioService.playClapping(1);
      if (res && res.result) {
        onResultUpdated(res.result);
      }
      onClose();
    } catch (err: any) {
      showToast(err.message || (revoke ? 'فشل إغلاق إعادة المحاولة' : 'فشل منح صلاحية إعادة الاختبار'), 'error');
    } finally {
      setIsGrantingRetake(false);
    }
  };

  return (
    <div
      data-modal-fullscreen={isFullscreen ? 'true' : undefined}
      className={`fixed inset-0 z-[99999] flex items-center justify-center bg-slate-950/80 backdrop-blur-md overflow-hidden animate-in fade-in ${
        isFullscreen ? 'p-0' : 'p-1.5 sm:p-4'
      }`}
      dir="rtl"
    >
      <div
        data-modal-fullscreen={isFullscreen ? 'true' : undefined}
        className={`bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl w-full my-auto overflow-hidden flex flex-col text-slate-900 dark:text-slate-100 ${
          isFullscreen
            ? 'w-screen max-w-none h-[100dvh] max-h-[100dvh] rounded-none border-0'
            : 'max-w-[96vw] lg:max-w-5xl max-h-[94dvh] rounded-2xl sm:rounded-3xl'
        }`}
      >
        {/* Header */}
        <div className="p-4 sm:p-5 bg-gradient-to-r from-amber-500/15 via-indigo-500/10 to-transparent border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-600 dark:text-amber-400 font-black shrink-0">
              <Zap className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <h3 className="font-black text-slate-900 dark:text-white text-base sm:text-lg">
                تصحيح ومراجعة ورقة الإجابة والدرجة ✍️📝
              </h3>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                راجع كل سؤال على حدة، أضف درجات بونص أو تقييم شخصي، وتصل النتيجة المحدثة للطالب فوراً
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              data-modal-fs-toggle="true"
              onClick={() => setIsFullscreen((f) => !f)}
              className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
              title={isFullscreen ? 'تصغير النافذة' : 'ملء الشاشة'}
            >
              {isFullscreen ? <Minimize2 className="w-5 h-5" /> : <Maximize2 className="w-5 h-5" />}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-800 dark:hover:text-white transition-colors cursor-pointer"
              aria-label="إغلاق"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Student Profile Strip */}
        <div className="px-4 py-3 bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs shrink-0">
          <div className="flex items-center gap-2.5">
            {trainee?.photoUrl ? (
              <img src={trainee.photoUrl} alt="" className="w-10 h-10 rounded-xl object-cover border border-slate-200 dark:border-slate-700" />
            ) : (
              <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-700 dark:text-amber-300 flex items-center justify-center font-bold text-sm">
                {(result.traineeName || trainee?.fullName || 'ط').charAt(0)}
              </div>
            )}
            <div>
              <h4 className="font-black text-slate-900 dark:text-white text-xs sm:text-sm">
                {result.traineeName || trainee?.fullName}
              </h4>
              <p className="text-[11px] text-slate-500 font-mono">
                كود: {trainee?.code || (result as any).traineeCode || '—'} • {exam?.title || 'الاختبار'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-left">
              <span className="text-[10px] text-slate-400 block font-bold">الدرجة السابقة</span>
              <span className="font-mono font-black text-sm text-slate-600 dark:text-slate-300 tabular-nums">
                {result.score} / {result.totalMarks || totalMarks}
              </span>
            </div>
            <div className="text-left px-3 py-1 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-700">
              <span className="text-[10px] text-indigo-600 dark:text-indigo-300 block font-bold">الدرجة بعد المراجعة</span>
              <span className="font-mono font-black text-base text-indigo-700 dark:text-indigo-200 tabular-nums">
                {score} / {totalMarks} ({calculatedPct}%)
              </span>
            </div>
          </div>
        </div>

        {/* Scrollable Form Body */}
        <form onSubmit={handleSaveResult} className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-5 space-y-4 text-xs sm:text-sm">
          {/* Live Score & Bonus Box */}
          <div className="p-4 rounded-2xl bg-gradient-to-r from-slate-50 to-amber-50/40 dark:from-slate-950 dark:to-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 items-center">
              <div>
                <label className="block font-bold text-slate-800 dark:text-slate-200 mb-1 text-xs">
                  الدرجة النهائية <span className="text-rose-500">*</span>
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  required
                  value={score}
                  onChange={(e) => setScore(Number(e.target.value))}
                  className="w-full bg-white dark:bg-slate-900 border-2 border-amber-500/60 rounded-xl px-3 py-2 text-slate-900 dark:text-white font-mono font-black text-lg text-center focus:ring-2 focus:ring-amber-500 tabular-nums"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-800 dark:text-slate-200 mb-1 text-xs">
                  من إجمالي الدرجة
                </label>
                <input
                  type="number"
                  min="1"
                  value={totalMarks}
                  onChange={(e) => setTotalMarks(Number(e.target.value))}
                  className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-white font-mono font-bold text-center tabular-nums"
                />
              </div>

              <div>
                <label className="block font-bold text-amber-700 dark:text-amber-300 mb-1 text-xs">
                  درجات البونص (إضافية)
                </label>
                <input
                  type="number"
                  step="0.5"
                  value={bonusMarks}
                  onChange={(e) => {
                    const nb = Number(e.target.value) || 0;
                    setBonusMarks(nb);
                    if (reviewItems.length > 0 && reviewItems.some(r => (Number(r.marksEarned) || 0) > 0 || r.studentAnswer)) {
                      recalcFromReview(reviewItems, nb);
                    }
                  }}
                  className="w-full bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-600 rounded-xl px-3 py-2 text-amber-900 dark:text-amber-200 font-mono font-black text-center tabular-nums"
                />
              </div>

              <div className="flex flex-col items-center justify-center p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <span className="text-[10px] text-slate-400 font-bold">التقدير والحالة</span>
                <span className={`font-black text-sm tabular-nums ${isPassed ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600'}`}>
                  {calculatedPct}% ({calculatedRating})
                </span>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full mt-1 ${
                  isPassed ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' : 'bg-rose-100 text-rose-800'
                }`}>
                  {isPassed ? 'ناجح ومؤهل للشهادة 📜' : 'دون درجة النجاح'}
                </span>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] text-slate-500 font-bold flex items-center gap-1 ml-1">
                <Sparkles className="w-3 h-3 text-amber-500" />
                <span>إضافة سريعة للدرجة / بونص:</span>
              </span>
              {[0.5, 1, 2, 5].map((pts) => (
                <button
                  key={pts}
                  type="button"
                  onClick={() => handleApplyBonus(pts)}
                  className="py-1 px-2.5 rounded-lg bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-200 font-black text-[11px] hover:bg-amber-200 transition-colors cursor-pointer"
                >
                  +{pts} درجة
                </button>
              ))}
              <button
                type="button"
                onClick={() => setScore(passScore)}
                className="py-1 px-2.5 rounded-lg bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-200 font-bold text-[11px] hover:bg-blue-200 transition-colors cursor-pointer"
              >
                حد النجاح ({passScore})
              </button>
              <button
                type="button"
                onClick={() => setScore(totalMarks)}
                className="py-1 px-2.5 rounded-lg bg-purple-100 dark:bg-purple-950 text-purple-800 dark:text-purple-200 font-bold text-[11px] hover:bg-purple-200 transition-colors cursor-pointer"
              >
                الدرجة النهائية 💯
              </button>
            </div>
          </div>

          {/* Per-Question Answer Sheet Review */}
          <div className="rounded-2xl border border-indigo-200 dark:border-indigo-500/40 bg-indigo-50/30 dark:bg-indigo-950/20 overflow-hidden">
            <button
              type="button"
              onClick={() => setShowAnswerSheet(prev => !prev)}
              className="w-full px-4 py-3 flex items-center justify-between bg-indigo-50 dark:bg-indigo-950/50 border-b border-indigo-200/80 dark:border-indigo-500/30 cursor-pointer"
            >
              <div className="flex items-center gap-2 font-black text-indigo-800 dark:text-indigo-200 text-xs sm:text-sm">
                <FileText className="w-4 h-4" />
                <span>ورقة إجابة الطالب وتصحيح الأسئلة ({reviewItems.length} سؤال)</span>
              </div>
              {showAnswerSheet ? <ChevronUp className="w-4 h-4 text-indigo-600" /> : <ChevronDown className="w-4 h-4 text-indigo-600" />}
            </button>

            {showAnswerSheet && (
              <div className="p-3.5 space-y-2.5">
                {isLoadingReview ? (
                  <div className="py-6 text-center text-indigo-600 font-bold">جاري تحميل أسئلة الاختبار...</div>
                ) : reviewItems.length === 0 ? (
                  <div className="py-5 text-center text-slate-500 font-bold">
                    لا توجد أسئلة تفصيلية مرتبطة بهذا الاختبار (يمكنك تعديل الدرجة الإجمالية مباشرة بالأعلى)
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {reviewItems.map((rev, rIdx) => {
                      const mTotal = Number(rev.marksTotal ?? rev.marks ?? 1);
                      const mEarned = Number(rev.marksEarned ?? rev.earnedMarks ?? (rev.isCorrect ? mTotal : 0));
                      const isFull = Boolean(rev.isCorrect || (mTotal > 0 && mEarned >= mTotal));
                      const isPartial = !isFull && mEarned > 0;
                      const expAr = (rev as any).explanationAr || '';
                      const expEn = (rev as any).explanationEn || '';
                      return (
                        <div
                          key={rev.questionId || rIdx}
                          className={`p-3 rounded-xl border-2 text-[11px] space-y-2 ${
                            isFull
                              ? 'bg-emerald-50/90 dark:bg-emerald-950/25 border-emerald-400 dark:border-emerald-600/60'
                              : isPartial
                              ? 'bg-amber-50/90 dark:bg-amber-950/25 border-amber-400 dark:border-amber-600/60'
                              : 'bg-rose-50/90 dark:bg-rose-950/25 border-rose-300 dark:border-rose-700/60'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2 font-black">
                            <div className="flex items-start gap-2 min-w-0">
                              <span
                                className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black text-white shrink-0 mt-0.5 ${
                                  isFull ? 'bg-emerald-600' : isPartial ? 'bg-amber-500' : 'bg-rose-600'
                                }`}
                              >
                                {isFull ? '✓' : isPartial ? '½' : '✗'}
                              </span>
                              <span>س{rIdx + 1}: {rev.questionText}</span>
                            </div>
                            <span
                              className={`tabular-nums shrink-0 px-2 py-0.5 rounded-lg text-white font-mono ${
                                isFull ? 'bg-emerald-600' : isPartial ? 'bg-amber-500' : 'bg-rose-600'
                              }`}
                            >
                              {mEarned} / {mTotal}
                            </span>
                          </div>
                          <div
                            className={`p-2 rounded-lg border ${
                              isFull
                                ? 'bg-white dark:bg-slate-900 border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200'
                                : isPartial
                                ? 'bg-white dark:bg-slate-900 border-amber-300 dark:border-amber-700 text-slate-900 dark:text-slate-100'
                                : 'bg-rose-100/70 dark:bg-rose-950/50 border-rose-300 dark:border-rose-800 text-rose-900 dark:text-rose-200'
                            }`}
                          >
                            <strong>إجابة الطالب:</strong> {rev.studentAnswer || rev.userAnswer || '— (لم يكتب / رصد ورقي)'}
                          </div>
                          {!isFull && (
                            <div className="p-2 rounded-lg bg-emerald-100/80 dark:bg-emerald-950/50 border border-emerald-400 dark:border-emerald-600 text-emerald-950 dark:text-emerald-100">
                              <strong>✓ النموذجية:</strong> {rev.correctAnswer || '—'}
                            </div>
                          )}
                          {(expAr || expEn) ? (
                            <div className="space-y-1">
                              {expAr && (
                                <div className="text-indigo-800 dark:text-indigo-200 bg-indigo-50/80 dark:bg-indigo-950/40 px-2 py-1 rounded-lg border border-indigo-200 dark:border-indigo-800 text-[10px]">
                                  <strong>💡 التوضيح:</strong> {expAr}
                                </div>
                              )}
                              {expEn && (
                                <div className="text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800/70 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-[10px]" dir="ltr">
                                  <strong>🌐 In English:</strong> {expEn}
                                </div>
                              )}
                            </div>
                          ) : rev.explanation ? (
                            <div className="text-indigo-700 dark:text-indigo-300 text-[10px]">
                              <strong>سبب التصحيح:</strong> {rev.explanation}
                            </div>
                          ) : null}

                          <div className="pt-1.5 border-t border-slate-200/70 dark:border-slate-700/70 flex flex-wrap items-center gap-1.5">
                            <input
                              type="number"
                              step="0.5"
                              min={0}
                              max={Math.max(mTotal, 100)}
                              value={mEarned}
                              onChange={(e) => {
                                const v = Math.max(0, Number(e.target.value) || 0);
                                updateQuestionItem(rIdx, {
                                  marksEarned: v,
                                  isCorrect: mTotal > 0 ? v >= mTotal : v > 0
                                });
                              }}
                              className="w-16 px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-950 text-xs font-black text-center tabular-nums"
                            />
                            <button
                              type="button"
                              onClick={() => updateQuestionItem(rIdx, { marksEarned: mTotal, isCorrect: true })}
                              className="px-2 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-black cursor-pointer"
                            >
                              صح ✓ ({mTotal})
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const half = Math.round((mTotal / 2) * 2) / 2;
                                updateQuestionItem(rIdx, { marksEarned: half, isCorrect: false });
                              }}
                              className="px-2 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-[10px] font-black cursor-pointer"
                            >
                              نصف ½
                            </button>
                            <button
                              type="button"
                              onClick={() => updateQuestionItem(rIdx, { marksEarned: 0, isCorrect: false })}
                              className="px-2 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[10px] font-black cursor-pointer"
                            >
                              ✗ 0
                            </button>
                            <input
                              type="text"
                              placeholder="تعليق للمتدرب على هذا السؤال..."
                              value={rev.trainerNote || ''}
                              onChange={(e) => updateQuestionItem(rIdx, { trainerNote: e.target.value })}
                              className="flex-1 min-w-[140px] px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-[10px]"
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Notes, Bonus Note & Trainer Evaluation */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-800 dark:text-slate-200 mb-1 text-xs">
                سبب البونص / الزيادة (يظهر للطالب وولي الأمر)
              </label>
              <input
                type="text"
                value={bonusNote}
                onChange={(e) => setBonusNote(e.target.value)}
                placeholder="مثال: إجابة قريبة من المعنى / تفاعل متميز..."
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-800 dark:text-slate-200 mb-1 text-xs">
                ملاحظات سريعة
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="ملاحظة إضافية..."
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-emerald-700 dark:text-emerald-300 mb-1 text-xs">
              تقييم المحاضر وتوصياته للطالب (يظهر في بوابة الطالب وكشف الناجحين)
            </label>
            <textarea
              rows={2}
              value={trainerEvaluation}
              onChange={(e) => setTrainerEvaluation(e.target.value)}
              placeholder="مثال: أداء ممتاز — متمكن في الأساسيات، ويُنصح بالتدريب الإضافي على الأسئلة المقالية..."
              className="w-full bg-emerald-50/40 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800 rounded-xl px-3 py-2 text-slate-900 dark:text-white"
            />
          </div>

          {/* Smart Retake Box */}
          <div className={`p-3.5 rounded-2xl border flex flex-wrap items-center justify-between gap-2 ${
            (result as any).allowRetake
              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-700/70'
              : 'bg-blue-50 dark:bg-blue-950/40 border-blue-200 dark:border-blue-800/60'
          }`}>
            <div>
              <div className={`flex items-center gap-1.5 font-black text-xs ${
                (result as any).allowRetake ? 'text-emerald-950 dark:text-emerald-200' : 'text-blue-950 dark:text-blue-200'
              }`}>
                <RotateCcw className={`w-4 h-4 ${(result as any).allowRetake ? 'text-emerald-600 dark:text-emerald-400' : 'text-blue-600 dark:text-blue-400'}`} />
                <span>
                  {(result as any).allowRetake
                    ? 'المحاولة الجديدة مفتوحة حالياً لهذا الطالب'
                    : `الاختبار مقفول بعد التسليم (الدرجة: ${result.score})`}
                </span>
              </div>
              <p className={`text-[11px] mt-0.5 ${
                (result as any).allowRetake ? 'text-emerald-800/80 dark:text-emerald-300/80' : 'text-blue-800/80 dark:text-blue-300/80'
              }`}>
                {(result as any).allowRetake
                  ? 'يمكن للطالب حالياً إعادة الاختبار مرة واحدة فقط ثم يُقفل تلقائياً.'
                  : 'إذا دخل الطالب بكوده ستظهر له نتيجته وإجاباته الأخيرة فقط حتى تفتح له محاولة جديدة.'}
              </p>
            </div>
            {(result as any).allowRetake ? (
              <button
                type="button"
                onClick={() => handleGrantSmartRetake(true)}
                disabled={isGrantingRetake}
                className="py-2 px-4 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-black text-xs shadow flex items-center gap-2 transition-all cursor-pointer disabled:opacity-50"
              >
                <span>{isGrantingRetake ? 'جاري الإغلاق...' : 'إغلاق المحاولة وقفلها 🔒'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleGrantSmartRetake(false)}
                disabled={isGrantingRetake}
                className="py-2 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-black text-xs shadow flex items-center gap-2 transition-all cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>{isGrantingRetake ? 'جاري التفعيل...' : 'فتح محاولة جديدة 🔄'}</span>
              </button>
            )}
          </div>

          {/* Action Buttons Footer */}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="py-2 px-4 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 font-bold text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
            >
              إلغاء
            </button>

            <button
              type="submit"
              disabled={isSaving}
              className="py-2.5 px-6 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:brightness-110 text-white font-black shadow-lg shadow-emerald-600/20 flex items-center gap-2 transition-all cursor-pointer disabled:opacity-50"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{isSaving ? 'جاري الحفظ...' : 'حفظ المراجعة وتحديث ورقة الطالب فوراً ✨'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

