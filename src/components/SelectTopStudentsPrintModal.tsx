import React, { useState, useEffect, useMemo } from 'react';
import { X, Printer, Trophy, CheckSquare, Square, Award, Crown } from 'lucide-react';
import {
  CERTIFICATE_LIGHT_THEMES,
  CertificateThemeId,
  buildA4CertificateStandaloneHtml,
  printBatchCertificatesAsA4Pdf
} from '../utils/certificatePrintHelper';
import { buildExamCertificateText } from '../utils/certificateHelpers';
import { printHonorRollSelection } from '../utils/examReportPrintHelper';
import { getEffectiveCenterLogo, getResolvedTraineePhoto } from '../utils/centerLogo';
import { api } from '../services/api';
import { audioService } from '../services/audioService';

export interface SelectableTopCandidate {
  traineeId: string;
  traineeName: string;
  traineeCode?: string;
  traineePhoto?: string;
  score: number;
  totalMarks: number;
  percentage: number;
  rank: number;
  rating: string;
  groupId?: string;
  groupName?: string;
  courseId?: string;
  courseName?: string;
  trainerName?: string;
  branchId?: string;
}

interface SelectTopStudentsPrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  examTitle: string;
  examDate: string;
  totalMarks: number;
  passingMarks: number;
  courseName: string;
  groupName: string;
  trainerName: string;
  managerName?: string;
  logoUrl?: string;
  signatureImageUrl?: string;
  trainerSignatureUrl?: string;
  candidates: SelectableTopCandidate[];
  initialPreset?: 'top_only' | 'top_three' | 'all_passed';
  defaultTheme?: CertificateThemeId;
  onNotify?: (msg: string, type: 'success' | 'warning' | 'error' | 'info') => void;
}

export const SelectTopStudentsPrintModal: React.FC<SelectTopStudentsPrintModalProps> = ({
  isOpen,
  onClose,
  examTitle,
  examDate,
  totalMarks,
  passingMarks,
  courseName,
  groupName,
  trainerName,
  managerName = 'د. محمد رمضان بخيت',
  logoUrl,
  signatureImageUrl,
  trainerSignatureUrl,
  candidates,
  initialPreset = 'top_only',
  defaultTheme = 'royal_gold',
  onNotify
}) => {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [theme, setTheme] = useState<CertificateThemeId>(defaultTheme);
  const [customCourseCode, setCustomCourseCode] = useState<string>('ICT');

  const passingSorted = useMemo(() => {
    return [...candidates]
      .filter((c) => c.score >= passingMarks && c.score > 0 && c.rating !== 'راسب')
      .sort((a, b) => b.score - a.score || b.percentage - a.percentage);
  }, [candidates, passingMarks]);

  const applyPreset = (preset: 'top_only' | 'top_three' | 'top_five' | 'all_passed' | 'none') => {
    if (preset === 'none') {
      setSelectedIds([]);
      return;
    }
    if (preset === 'all_passed') {
      setSelectedIds(passingSorted.map((c) => c.traineeId));
      return;
    }
    if (preset === 'top_only') {
      const maxScore = passingSorted[0]?.score ?? 0;
      setSelectedIds(
        passingSorted.filter((c) => c.rank === 1 || (maxScore > 0 && c.score === maxScore)).map((c) => c.traineeId)
      );
      return;
    }
    if (preset === 'top_three') {
      setSelectedIds(passingSorted.filter((c) => c.rank <= 3).map((c) => c.traineeId));
      return;
    }
    if (preset === 'top_five') {
      setSelectedIds(passingSorted.filter((c) => c.rank <= 5).map((c) => c.traineeId));
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    setTheme(defaultTheme);
    applyPreset(initialPreset);
  }, [isOpen, initialPreset, defaultTheme, passingSorted.length]);

  if (!isOpen) return null;

  const toggleId = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const selectedCandidates = passingSorted.filter((c) => selectedIds.includes(c.traineeId));

  const handlePrintCertificates = () => {
    if (selectedCandidates.length === 0) {
      onNotify?.('يرجى تحديد طالب واحد على الأقل للطباعة', 'warning');
      return;
    }
    const effectiveLogo = getEffectiveCenterLogo(logoUrl);
    const certsHtml = selectedCandidates.map((c, idx) => {
      const wording = buildExamCertificateText({
        examTitle,
        score: c.score,
        totalMarks,
        rank: c.rank,
        courseName: c.courseName || courseName
      });
      const serialNumber = `${customCourseCode}-${c.traineeCode || `C${idx + 1}`}-C${c.rank}`;

      api
        .createCertificate({
          certificateNumber: serialNumber,
          serialNumber,
          traineeId: c.traineeId,
          traineeCode: c.traineeCode,
          traineeName: c.traineeName,
          courseId: c.courseId,
          courseName: c.courseName || courseName,
          groupId: c.groupId || '',
          groupName: c.groupName || groupName,
          branchId: c.branchId || 'branch-1',
          issueDate: examDate || new Date().toISOString().split('T')[0],
          grade: `${wording.awardTitle} (${c.score}/${totalMarks})`,
          awardTitle: wording.awardTitle,
          customPraise: wording.customPraise,
          certificateText: wording.customPraise,
          lectureTitle: `${examTitle} (${c.score}/${totalMarks})`,
          pointsEarned: wording.points,
          starsCount: wording.stars,
          trainerName: c.trainerName || trainerName,
          managerName,
          certificateTitle: c.rank === 1 ? 'وسام تميز وتفوق' : 'شهادة شكر وتقدير',
          type: c.rank === 1 ? 'excellence' : 'appreciation',
          templateTheme: theme,
          qrPayload: serialNumber
        })
        .catch(() => {});

      return buildA4CertificateStandaloneHtml({
        id: `sel-cert-${c.traineeId}`,
        certificateTitle: c.rank === 1 ? 'وسام تميز وتفوق' : 'شهادة شكر وتقدير',
        type: c.rank === 1 ? 'excellence' : 'appreciation',
        traineeName: c.traineeName,
        traineeCode: c.traineeCode,
        traineePhoto: getResolvedTraineePhoto({ photoUrl: c.traineePhoto } as any) || c.traineePhoto || '',
        courseName: c.courseName || courseName,
        groupName: c.groupName || groupName,
        grade: `${wording.awardTitle} (${c.score}/${totalMarks})`,
        awardTitle: wording.awardTitle,
        customPraise: wording.customPraise,
        lectureTitle: `${examTitle} (${c.score}/${totalMarks})`,
        issueDate: examDate || new Date().toISOString().split('T')[0],
        serialNumber,
        trainerName: c.trainerName || trainerName,
        managerName,
        logoUrl: effectiveLogo,
        signatureImageUrl,
        trainerSignatureUrl,
        templateTheme: theme,
        pointsEarned: wording.points,
        starsCount: wording.stars
      });
    });

    if (printBatchCertificatesAsA4Pdf(certsHtml, `شهادات_الأوائل_${examTitle}`)) {
      onNotify?.(`تم تجهيز طباعة ${selectedCandidates.length} شهادة مختارة (A4 PDF) بنجاح!`, 'success');
      try {
        audioService.playClapping(2);
      } catch {}
      onClose();
    }
  };

  const handlePrintHonorBoard = () => {
    if (selectedCandidates.length === 0) {
      onNotify?.('يرجى تحديد طالب واحد على الأقل لطباعة لوحة الشرف', 'warning');
      return;
    }
    printHonorRollSelection({
      examTitle,
      courseName,
      groupName,
      trainerName,
      examDate,
      totalMarks,
      logoUrl: getEffectiveCenterLogo(logoUrl),
      selectedStudents: selectedCandidates.map((c) => ({
        rank: c.rank,
        name: c.traineeName,
        code: c.traineeCode,
        score: c.score,
        percentage: c.percentage,
        rating: c.rating
      }))
    });
    onNotify?.(`تم تجهيز لوحة شرف لـ ${selectedCandidates.length} طالب للطباعة (A4)!`, 'success');
  };

  return (
    <div className="fixed inset-0 z-[99999] flex items-center justify-center p-3 sm:p-4 bg-slate-950/75 backdrop-blur-sm animate-in fade-in" dir="rtl">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl max-w-2xl w-full max-h-[88vh] flex flex-col overflow-hidden text-slate-900 dark:text-slate-100">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 bg-slate-50 dark:bg-slate-950">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
              <Crown className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black">تحديد الأوائل للطباعة والتكريم</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                اختر بالضبط الطلاب الذين تريد طباعة شهاداتهم أو لوحة الشرف الخاصة بهم ({examTitle})
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl hover:bg-slate-200/70 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Presets & Theme Bar */}
        <div className="p-3.5 sm:px-5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 bg-white dark:bg-slate-900">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => applyPreset('top_only')}
              className="px-2.5 py-1.5 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 text-xs font-black cursor-pointer"
            >
              المركز الأول فقط
            </button>
            <button
              type="button"
              onClick={() => applyPreset('top_three')}
              className="px-2.5 py-1.5 rounded-lg bg-indigo-100 hover:bg-indigo-200 text-indigo-900 text-xs font-black cursor-pointer"
            >
              الثلاثة الأوائل
            </button>
            <button
              type="button"
              onClick={() => applyPreset('top_five')}
              className="px-2.5 py-1.5 rounded-lg bg-blue-100 hover:bg-blue-200 text-blue-900 text-xs font-black cursor-pointer"
            >
              أوائل 5
            </button>
            <button
              type="button"
              onClick={() => applyPreset('all_passed')}
              className="px-2.5 py-1.5 rounded-lg bg-emerald-100 hover:bg-emerald-200 text-emerald-900 text-xs font-black cursor-pointer"
            >
              كل الناجحين ({passingSorted.length})
            </button>
            <button
              type="button"
              onClick={() => applyPreset('none')}
              className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs font-bold cursor-pointer"
            >
              إلغاء الكل
            </button>
          </div>

          <select
            value={theme}
            onChange={(e) => setTheme(e.target.value as CertificateThemeId)}
            className="bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-1.5 text-xs font-bold cursor-pointer"
            title="تصميم الشهادة"
          >
            {Object.values(CERTIFICATE_LIGHT_THEMES).map((th) => (
              <option key={th.id} value={th.id}>
                {th.shortLabel}
              </option>
            ))}
          </select>
        </div>

        {/* Ranked Students Checklist */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-2">
          {passingSorted.length === 0 ? (
            <div className="py-10 text-center text-slate-500 text-xs font-bold">
              لا توجد درجات ناجحة مرصودة حالياً لهذا الاختبار.
            </div>
          ) : (
            passingSorted.map((c) => {
              const checked = selectedIds.includes(c.traineeId);
              return (
                <button
                  key={c.traineeId}
                  type="button"
                  onClick={() => toggleId(c.traineeId)}
                  className={`w-full text-right p-3 rounded-2xl border transition-all flex items-center justify-between gap-3 cursor-pointer ${
                    checked
                      ? 'bg-amber-50/70 dark:bg-amber-500/10 border-amber-400 dark:border-amber-500/50 shadow-xs'
                      : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {checked ? (
                      <CheckSquare className="w-5 h-5 text-amber-600 shrink-0" />
                    ) : (
                      <Square className="w-5 h-5 text-slate-400 shrink-0" />
                    )}
                    <span className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center font-black text-xs tabular-nums shrink-0">
                      {c.rank === 1 ? '🥇' : c.rank === 2 ? '🥈' : c.rank === 3 ? '🥉' : `#${c.rank}`}
                    </span>
                    <div className="min-w-0">
                      <div className="font-black text-xs sm:text-sm truncate">{c.traineeName}</div>
                      <div className="text-[11px] text-slate-500 font-mono">
                        {c.traineeCode || '—'} {c.groupName ? `• ${c.groupName}` : ''}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 tabular-nums">
                    <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 font-black text-xs">
                      {c.score} / {totalMarks}
                    </span>
                    <span className="px-2 py-1 rounded-lg bg-emerald-100 dark:bg-emerald-900/40 text-emerald-800 dark:text-emerald-300 font-black text-[11px]">
                      {c.percentage}%
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex flex-wrap items-center justify-between gap-2.5">
          <div className="text-xs font-black text-slate-600 dark:text-slate-300 tabular-nums">
            المختارون للطباعة: <span className="text-amber-600 dark:text-amber-400">{selectedCandidates.length}</span> طالب
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handlePrintHonorBoard}
              disabled={selectedCandidates.length === 0}
              className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 text-xs font-black flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Trophy className="w-4 h-4 text-amber-500" />
              <span>لوحة شرف المختارين (A4)</span>
            </button>
            <button
              type="button"
              onClick={handlePrintCertificates}
              disabled={selectedCandidates.length === 0}
              className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-amber-500 dark:hover:bg-amber-400 text-white dark:text-slate-950 text-xs font-black flex items-center gap-1.5 shadow cursor-pointer disabled:opacity-50"
            >
              <Printer className="w-4 h-4" />
              <span>طباعة شهادات المختارين ({selectedCandidates.length})</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
