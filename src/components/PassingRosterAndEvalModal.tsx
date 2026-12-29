import React, { useState, useEffect, useMemo } from 'react';
import { X, Printer, Send, CheckCircle2, ClipboardCheck, Maximize2, Minimize2 } from 'lucide-react';
import {
  synthesizeStudentEvaluation,
  printPassingRosterReport,
  ExamReportRowItem
} from '../utils/examReportPrintHelper';
import { getEffectiveCenterLogo } from '../utils/centerLogo';
import { api } from '../services/api';
import { audioService } from '../services/audioService';

export interface PassingStudentRow {
  resultId?: string;
  traineeId: string;
  traineeName: string;
  traineeCode?: string;
  score: number;
  totalMarks: number;
  percentage: number;
  rank: number;
  rating: string;
  bonusMarks?: number;
  notes?: string;
  trainerEvaluation?: string;
  answerReview?: any[];
}

interface PassingRosterAndEvalModalProps {
  isOpen: boolean;
  onClose: () => void;
  examId: string;
  examTitle: string;
  examDate: string;
  totalMarks: number;
  passingMarks: number;
  courseName: string;
  groupName: string;
  trainerName: string;
  centerName?: string;
  logoUrl?: string;
  students: PassingStudentRow[];
  onPublished?: () => void;
  onNotify?: (msg: string, type: 'success' | 'warning' | 'error' | 'info') => void;
}

export const PassingRosterAndEvalModal: React.FC<PassingRosterAndEvalModalProps> = ({
  isOpen,
  onClose,
  examId,
  examTitle,
  examDate,
  totalMarks,
  passingMarks,
  courseName,
  groupName,
  trainerName,
  centerName,
  logoUrl,
  students,
  onPublished,
  onNotify
}) => {
  const [evalMap, setEvalMap] = useState<Record<string, string>>({});
  const [isPublishing, setIsPublishing] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const sortedPassing = useMemo(() => {
    return [...students]
      .filter((s) => s.score >= passingMarks && s.score > 0 && s.rating !== 'راسب')
      .sort((a, b) => b.score - a.score || b.percentage - a.percentage);
  }, [students, passingMarks]);

  useEffect(() => {
    if (!isOpen) return;
    const init: Record<string, string> = {};
    sortedPassing.forEach((st) => {
      init[st.traineeId] = synthesizeStudentEvaluation({
        traineeName: st.traineeName,
        score: st.score,
        totalMarks,
        passingMarks,
        rating: st.rating,
        bonusMarks: st.bonusMarks,
        notes: st.notes,
        trainerEvaluation: st.trainerEvaluation,
        answerReview: st.answerReview
      });
    });
    setEvalMap(init);
  }, [isOpen, sortedPassing, totalMarks, passingMarks]);

  if (!isOpen) return null;

  const buildRowsForPrint = (): ExamReportRowItem[] => {
    return sortedPassing.map((st, idx) => ({
      index: idx + 1,
      rank: st.rank,
      traineeId: st.traineeId,
      traineeCode: st.traineeCode,
      traineeName: st.traineeName,
      attendanceStatus: 'present',
      score: st.score,
      totalMarks,
      percentage: st.percentage,
      rating: st.rating,
      bonusMarks: st.bonusMarks,
      notes: st.notes,
      trainerEvaluation: evalMap[st.traineeId] || st.trainerEvaluation || '',
      answerReview: st.answerReview
    }));
  };

  const handlePrintSheet = () => {
    if (sortedPassing.length === 0) {
      onNotify?.('لا يوجد طلاب ناجحون مرصودون حالياً للطباعة', 'warning');
      return;
    }
    const rows = buildRowsForPrint();
    const sum = sortedPassing.reduce((acc, s) => acc + s.score, 0);
    const avg = Math.round((sum / Math.max(1, sortedPassing.length)) * 10) / 10;
    const highest = sortedPassing[0]?.score ?? 0;

    printPassingRosterReport({
      examTitle,
      examDate,
      totalMarks,
      passingMarks,
      courseName,
      groupName,
      trainerName,
      centerName,
      logoUrl: getEffectiveCenterLogo(logoUrl),
      stats: {
        total: sortedPassing.length,
        graded: sortedPassing.length,
        passed: sortedPassing.length,
        avg,
        highest,
        passRate: 100
      },
      rows
    });
    onNotify?.(`تم تجهيز كشف الناجحين والتقييمات للطباعة الرسمية (${sortedPassing.length} طالب)!`, 'success');
  };

  const handlePublishEvaluations = async () => {
    if (!examId || sortedPassing.length === 0) return;
    setIsPublishing(true);
    try {
      const evaluations = sortedPassing.map((st) => ({
        resultId: st.resultId,
        traineeId: st.traineeId,
        traineeCode: st.traineeCode,
        traineeName: st.traineeName,
        trainerEvaluation:
          (evalMap[st.traineeId] || '').trim() ||
          synthesizeStudentEvaluation({
            traineeName: st.traineeName,
            score: st.score,
            totalMarks,
            passingMarks,
            rating: st.rating,
            bonusMarks: st.bonusMarks,
            answerReview: st.answerReview
          })
      }));
      const res = await api.publishExamEvaluations(examId, evaluations);
      if (res?.success) {
        try {
          audioService.playStarSuccess();
        } catch {}
        onNotify?.(`تم حفظ وإرسال تقييم ${evaluations.length} طالب لبواباتهم ونتائجهم فوراً!`, 'success');
        onPublished?.();
      } else {
        throw new Error('فشل إرسال التقييمات');
      }
    } catch (err: any) {
      onNotify?.(err?.message || 'تعذر إرسال التقييمات حالياً', 'error');
    } finally {
      setIsPublishing(false);
    }
  };

  return (
    <div
      data-modal-fullscreen={isFullscreen ? 'true' : undefined}
      className={`fixed inset-0 z-[99999] flex items-center justify-center bg-slate-950/75 backdrop-blur-sm animate-in fade-in ${
        isFullscreen ? 'p-0' : 'p-1.5 sm:p-4'
      }`}
      dir="rtl"
    >
      <div
        data-modal-fullscreen={isFullscreen ? 'true' : undefined}
        className={`bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl w-full flex flex-col overflow-hidden text-slate-900 dark:text-slate-100 ${
          isFullscreen
            ? 'w-screen max-w-none h-[100dvh] max-h-[100dvh] rounded-none border-0'
            : 'max-w-[96vw] xl:max-w-6xl max-h-[94dvh] rounded-2xl sm:rounded-3xl'
        }`}
      >
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 bg-slate-50 dark:bg-slate-950 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
              <ClipboardCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black">كشف الناجحين والتقييمات الفردية للطلاب</h3>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                جدول بالدرجات والتقييم الشخصي لكل طالب (نقاط القوة وما يحتاجه للتحسين) — قابل للطباعة أو الإرسال للطلاب فوراً
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              data-modal-fs-toggle="true"
              onClick={() => setIsFullscreen((f) => !f)}
              className="p-2 rounded-xl hover:bg-slate-200/70 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
              title={isFullscreen ? 'تصغير النافذة' : 'ملء الشاشة'}
            >
              {isFullscreen ? <Minimize2 className="w-5 h-5" /> : <Maximize2 className="w-5 h-5" />}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl hover:bg-slate-200/70 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
              aria-label="إغلاق"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Table Body */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-5">
          {sortedPassing.length === 0 ? (
            <div className="py-12 text-center text-slate-500 text-xs font-bold">
              لا توجد درجات ناجحة مرصودة حالياً لهذا الاختبار.
            </div>
          ) : (
            <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-2xl">
              <table className="w-full text-right border-collapse text-xs">
                <thead className="bg-slate-100 dark:bg-slate-950 text-slate-600 dark:text-slate-300 font-black border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="p-3 w-10 text-center">م</th>
                    <th className="p-3 w-16 text-center">الترتيب</th>
                    <th className="p-3 w-44">الطالب والكود</th>
                    <th className="p-3 w-28 text-center">الدرجة والنسبة</th>
                    <th className="p-3 w-24 text-center">التقدير</th>
                    <th className="p-3">التقييم والتوجيه (يصل للطالب ويُطبع بالكشف)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {sortedPassing.map((st, idx) => (
                    <tr key={st.traineeId} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="p-3 text-center font-bold text-slate-400 tabular-nums">{idx + 1}</td>
                      <td className="p-3 text-center font-black tabular-nums">
                        {st.rank === 1 ? '🥇 #1' : st.rank === 2 ? '🥈 #2' : st.rank === 3 ? '🥉 #3' : `#${st.rank}`}
                      </td>
                      <td className="p-3">
                        <div className="font-black text-slate-900 dark:text-white">{st.traineeName}</div>
                        <div className="text-[10px] font-mono text-slate-500">{st.traineeCode || '—'}</div>
                      </td>
                      <td className="p-3 text-center font-black tabular-nums">
                        <div>
                          {st.score} / {totalMarks}
                        </div>
                        <div className="text-[10px] text-emerald-700 dark:text-emerald-400">{st.percentage}%</div>
                      </td>
                      <td className="p-3 text-center font-black">
                        <span className="px-2 py-0.5 rounded-lg bg-emerald-100 dark:bg-emerald-900/40 text-emerald-800 dark:text-emerald-300 text-[11px]">
                          {st.rating}
                        </span>
                      </td>
                      <td className="p-2.5">
                        <textarea
                          rows={2}
                          value={evalMap[st.traineeId] ?? ''}
                          onChange={(e) => setEvalMap((prev) => ({ ...prev, [st.traineeId]: e.target.value }))}
                          className="w-full min-w-[260px] bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 text-[11px] font-medium text-slate-800 dark:text-slate-100 focus:outline-none focus:border-emerald-500 leading-relaxed"
                          placeholder="اكتب تقييم الطالب وما يحتاج لتحسينه..."
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex flex-wrap items-center justify-between gap-2.5">
          <div className="text-xs font-bold text-slate-500 dark:text-slate-400">
            إجمالي الناجحين بالكشف: <strong className="text-emerald-600 tabular-nums">{sortedPassing.length}</strong> طالب
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handlePrintSheet}
              disabled={sortedPassing.length === 0}
              className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-200 text-white dark:text-slate-950 text-xs font-black flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Printer className="w-4 h-4" />
              <span>طباعة كشف الناجحين والتقييمات (A4)</span>
            </button>
            <button
              type="button"
              onClick={handlePublishEvaluations}
              disabled={isPublishing || sortedPassing.length === 0}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black flex items-center gap-1.5 shadow cursor-pointer disabled:opacity-50"
            >
              {isPublishing ? (
                <CheckCircle2 className="w-4 h-4 animate-pulse" />
              ) : (
                <Send className="w-4 h-4" />
              )}
              <span>{isPublishing ? 'جاري الإرسال...' : 'اعتماد وإرسال التقييمات للطلاب فوراً'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
