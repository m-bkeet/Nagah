import React, { useEffect, useMemo, useState, useCallback } from 'react';
import {
  Calendar,
  Clock,
  Plus,
  Trash2,
  Printer,
  Share2,
  AlertTriangle,
  CheckCircle2
} from 'lucide-react';
import { api } from '../../services/api';
import { ExamTimetableEntry, Group, LabScheduleSlot, Trainee } from '../../types';
import { printHtmlAsA4Iframe } from '../../utils/bookletPrintHelper';
import { formatTimeAMPM, timeToMinutes } from '../../utils/timeFormat';
import { SmartGroupDispatchModal } from '../homeworks/SmartGroupDispatchModal';

interface NightBeforeExamPlannerProps {
  groups: Group[];
  courses: any[];
  schedules: LabScheduleSlot[];
  trainees?: Trainee[];
  branchId?: string;
  onScheduleApplied?: () => void;
  onShowToast?: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

const GRADE_PRESETS = [
  { key: 'grade4', label: 'الصف الرابع الابتدائي', regex: /4|رابع|الرابع|grade\s*4|ict\s*4/i },
  { key: 'grade5', label: 'الصف الخامس الابتدائي', regex: /5|خامس|الخامس|grade\s*5|ict\s*5/i },
  { key: 'grade6', label: 'الصف السادس الابتدائي', regex: /6|سادس|السادس|grade\s*6|ict\s*6/i },
  { key: 'prep1', label: 'الصف الأول الإعدادي', regex: /أول[ىي]?\s*[إا]عدادي|الاول\s*ال[إا]عدادي|الأول\s*ال[إا]عدادي|prep\s*1|\bp1\b/i },
  { key: 'prep2', label: 'الصف الثاني الإعدادي', regex: /ثاني[ةه]?\s*[إا]عدادي|تاني[ةه]?\s*[إا]عدادي|الثاني\s*ال[إا]عدادي|prep\s*2|\bp2\b/i },
  { key: 'prep3', label: 'الصف الثالث الإعدادي', regex: /ثالث[ةه]?\s*[إا]عدادي|تالت[ةه]?\s*[إا]عدادي|الثالث\s*ال[إا]عدادي|prep\s*3|\bp3\b/i },
  { key: 'sec1', label: 'الصف الأول الثانوي', regex: /أول[ىي]?\s*ثانوي|الأول\s*الثانوي|الاول\s*الثانوي|sec\s*1|\bs1\b/i },
  { key: 'sec2', label: 'الصف الثاني الثانوي (بكالوريا)', regex: /ثاني[ةه]?\s*ثانوي|تاني[ةه]?\s*ثانوي|الثاني\s*الثانوي|بكالوريا|sec\s*2|\bs2\b/i }
];

const ARABIC_DAYS_BY_JS_DAY = [
  'الأحد',
  'الإثنين',
  'الثلاثاء',
  'الأربعاء',
  'الخميس',
  'الجمعة',
  'السبت'
];

const normalizeArabicDay = (d: string) => {
  const s = (d || '').trim();
  if (s === 'الاثنين' || s === 'الإثنين') return 'الإثنين';
  if (s === 'الاحد' || s === 'الأحد') return 'الأحد';
  if (s === 'الاربعاء' || s === 'الأربعاء') return 'الأربعاء';
  return s;
};

const addMinutesToTime = (startHHMM: string, minsToAdd: number): string => {
  const total = timeToMinutes(startHHMM) + minsToAdd;
  const h = Math.floor(total / 60) % 24;
  const m = total % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
};

export interface NightBeforePlannedSlot {
  groupId: string;
  groupName: string;
  branchId?: string;
  courseName?: string;
  trainerName?: string;
  roomName?: string;
  startTime: string;
  endTime: string;
  normalScheduleNote: string;
}

export interface NightBeforeConflictItem {
  slot: LabScheduleSlot;
  reason: string;
  suggestedAction: string;
}

export function computeNightBeforePlan(
  examEntry: ExamTimetableEntry,
  groups: Group[],
  courses: any[],
  schedules: LabScheduleSlot[],
  allExamEntries: ExamTimetableEntry[]
): {
  revisionDate: string;
  dayOfWeekAr: string;
  nextDayOfWeekAr: string;
  plannedSlots: NightBeforePlannedSlot[];
  conflicts: NightBeforeConflictItem[];
} {
  const baseDate = new Date(`${examEntry.examDate}T12:00:00`);
  const prevDate = new Date(baseDate.getTime() - 86400000);
  const revisionDate = prevDate.toISOString().slice(0, 10);
  const dayOfWeekAr = ARABIC_DAYS_BY_JS_DAY[prevDate.getDay()] || 'السبت';
  const nextDateObj = new Date(prevDate.getTime() + 86400000);
  const nextDayOfWeekAr = ARABIC_DAYS_BY_JS_DAY[nextDateObj.getDay()] || 'الأحد';

  const preset = GRADE_PRESETS.find(
    (p) => p.key === examEntry.gradeKey || p.label === examEntry.gradeNameAr
  );

  const matchedGroups = groups.filter((g) => {
    const c = courses.find((cr) => cr.id === g.courseId || cr.code === g.courseId);
    const haystack = `${g.name} ${g.grade || ''} ${c?.name || ''} ${c?.title || ''} ${c?.grade || ''}`;
    if (preset) return preset.regex.test(haystack);
    return haystack.includes(examEntry.gradeNameAr);
  });

  // Start packing sequentially at 16:00 (4:00 PM) with 60 min per group
  const plannedSlots: NightBeforePlannedSlot[] = matchedGroups.map((g, idx) => {
    const startTime = addMinutesToTime('16:00', idx * 60);
    const endTime = addMinutesToTime(startTime, 60);
    const c = courses.find((cr) => cr.id === g.courseId || cr.code === g.courseId);
    const origDays = (g.scheduleDays || g.days || []).join('، ');
    return {
      groupId: g.id,
      groupName: g.name,
      branchId: g.branchId || 'branch-1',
      courseName: c?.name || c?.title || examEntry.subject,
      trainerName: g.trainerName || 'د. محمد رمضان بخيت',
      roomName: g.roomName || g.hallName || 'معمل النجاح',
      startTime,
      endTime,
      normalScheduleNote: origDays
        ? `${origDays} (${formatTimeAMPM(g.startTime || '16:00')})`
        : 'مجموعة مسجلة'
    };
  });

  // Detect conflicts on revision day against groups NOT having an exam the next morning
  const nextDayExamGradeKeys = new Set(
    allExamEntries
      .filter((e) => e.examDate === examEntry.examDate)
      .map((e) => e.gradeKey)
  );
  const matchedIds = new Set(matchedGroups.map((g) => g.id));

  const conflicts: NightBeforeConflictItem[] = [];
  if (plannedSlots.length > 0) {
    const revStart = timeToMinutes(plannedSlots[0].startTime);
    const revEnd = timeToMinutes(plannedSlots[plannedSlots.length - 1].endTime);

    for (const slot of schedules) {
      if (normalizeArabicDay(slot.dayOfWeek) !== normalizeArabicDay(dayOfWeekAr)) continue;
      if (slot.groupId && matchedIds.has(slot.groupId)) continue;
      if ((slot as any).isRevisionOverride) continue;

      const sStart = timeToMinutes(slot.startTime);
      const sEnd = timeToMinutes(slot.endTime) || sStart + 60;
      if (sStart < revEnd && sEnd > revStart) {
        // Check if that conflicting group belongs to another grade also testing tomorrow
        const otherPreset = GRADE_PRESETS.find((p) =>
          p.regex.test(`${slot.groupName} ${slot.courseName}`)
        );
        const hasSameDayExam = otherPreset && nextDayExamGradeKeys.has(otherPreset.key);
        conflicts.push({
          slot,
          reason: `مجموعة (${slot.groupName}) لديها حصة اعتيادية يوم ${dayOfWeekAr} من ${formatTimeAMPM(slot.startTime)} إلى ${formatTimeAMPM(slot.endTime)}`,
          suggestedAction: hasSameDayExam
            ? `دمج مراجعتها ضمن نفس ليلة الامتحان أو بعد الساعة ${formatTimeAMPM(plannedSlots[plannedSlots.length - 1].endTime)}`
            : `تأجيل حصة (${slot.groupName}) 24 ساعة إلى يوم ${nextDayOfWeekAr} لإفساح المجال لمراجعة ليلة الامتحان`
        });
      }
    }
  }

  return {
    revisionDate,
    dayOfWeekAr,
    nextDayOfWeekAr,
    plannedSlots,
    conflicts
  };
}

export const NightBeforeExamPlanner: React.FC<NightBeforeExamPlannerProps> = ({
  groups,
  courses,
  schedules,
  trainees = [],
  onScheduleApplied,
  onShowToast
}) => {
  const [entries, setEntries] = useState<ExamTimetableEntry[]>([]);
  const [selectedEntryId, setSelectedEntryId] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isApplying, setIsApplying] = useState(false);
  const [isDispatchOpen, setIsDispatchOpen] = useState(false);

  const [formState, setFormState] = useState({
    gradeKey: 'grade4',
    subject: 'ICT — تكنولوجيا المعلومات والاتصالات',
    examDate: '2027-01-03',
    period: 'morning' as 'morning' | 'afternoon',
    notes: ''
  });

  const loadTimetable = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await api.getExamTimetable();
      if (res.success) {
        setEntries(res.entries || []);
        if (!selectedEntryId && res.entries?.length > 0) {
          setSelectedEntryId(res.entries[0].id);
        }
      }
    } catch {
      onShowToast?.('تعذر تحميل جدول الامتحانات الرسمية', 'error');
    } finally {
      setIsLoading(false);
    }
  }, [onShowToast, selectedEntryId]);

  useEffect(() => {
    loadTimetable();
  }, [loadTimetable]);

  const handleAddExam = async (e: React.FormEvent) => {
    e.preventDefault();
    const preset = GRADE_PRESETS.find((p) => p.key === formState.gradeKey) || GRADE_PRESETS[0];
    setIsSaving(true);
    try {
      const res = await api.upsertExamTimetableEntry({
        gradeKey: preset.key,
        gradeNameAr: preset.label,
        subject: formState.subject.trim() || 'ICT',
        examDate: formState.examDate,
        period: formState.period,
        examTimeLabel: formState.period === 'afternoon' ? '01:00 م' : '08:30 ص',
        notes: formState.notes.trim()
      });
      if (res.success && res.entry) {
        onShowToast?.(`تم إضافة موعد امتحان ${preset.label} بنجاح`, 'success');
        await loadTimetable();
        setSelectedEntryId(res.entry.id);
      }
    } catch (err: any) {
      onShowToast?.(err?.message || 'فشل حفظ موعد الامتحان', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteExam = async (id: string) => {
    try {
      await api.deleteExamTimetableEntry(id);
      setEntries((prev) => prev.filter((item) => item.id !== id));
      if (selectedEntryId === id) setSelectedEntryId('');
      onShowToast?.('تم حذف موعد الامتحان', 'info');
    } catch {
      onShowToast?.('تعذر حذف الموعد', 'error');
    }
  };

  const selectedEntry = useMemo(
    () => entries.find((e) => e.id === selectedEntryId) || entries[0] || null,
    [entries, selectedEntryId]
  );

  const computedPlan = useMemo(() => {
    if (!selectedEntry) return null;
    return computeNightBeforePlan(selectedEntry, groups, courses, schedules, entries);
  }, [selectedEntry, groups, courses, schedules, entries]);

  const handleApplyPlan = async () => {
    if (!selectedEntry || !computedPlan || computedPlan.plannedSlots.length === 0) return;
    setIsApplying(true);
    try {
      const res = await api.applyNightBeforePlan({
        examEntryId: selectedEntry.id,
        gradeNameAr: selectedEntry.gradeNameAr,
        revisionDate: computedPlan.revisionDate,
        dayOfWeekAr: computedPlan.dayOfWeekAr,
        slots: computedPlan.plannedSlots.map((s) => ({
          groupId: s.groupId,
          groupName: s.groupName,
          branchId: s.branchId,
          courseName: s.courseName,
          trainerName: s.trainerName,
          roomName: s.roomName,
          startTime: s.startTime,
          endTime: s.endTime
        }))
      });
      if (res.success) {
        onShowToast?.(res.message, 'success');
        onScheduleApplied?.();
      }
    } catch (err: any) {
      onShowToast?.(err?.message || 'فشل اعتماد خطة المراجعة', 'error');
    } finally {
      setIsApplying(false);
    }
  };

  const handlePrintPlanA4 = () => {
    if (!selectedEntry || !computedPlan) return;
    const rowsHtml = computedPlan.plannedSlots
      .map(
        (s, idx) => `
      <tr>
        <td style="text-align:center;font-weight:700;">${idx + 1}</td>
        <td style="font-weight:700;">${s.groupName}</td>
        <td>${s.courseName || selectedEntry.subject}</td>
        <td style="font-weight:700;color:#1d4ed8;">${formatTimeAMPM(s.startTime)} — ${formatTimeAMPM(s.endTime)}</td>
        <td>${s.roomName || 'معمل النجاح'}</td>
        <td style="font-size:11px;color:#475569;">${s.normalScheduleNote}</td>
      </tr>`
      )
      .join('');

    const conflictHtml =
      computedPlan.conflicts.length > 0
        ? `<div style="margin-top:16px;padding:12px;border:1px solid #f59e0b;border-radius:10px;background:#fffbeb;">
            <strong style="color:#b45309;display:block;margin-bottom:6px;">تنبيهات تعارض الجدول الاعتيادي والبديل المقترح:</strong>
            <ul style="margin:0;padding-right:18px;font-size:12px;line-height:1.6;">
              ${computedPlan.conflicts
                .map((c) => `<li><strong>${c.reason}</strong> — ${c.suggestedAction}</li>`)
                .join('')}
            </ul>
          </div>`
        : '';

    const html = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="UTF-8" />
<style>
  @page { size: A4; margin: 14mm; }
  body { font-family: Arial, Tahoma, sans-serif; color: #0f172a; margin: 0; }
  table { width: 100%; border-collapse: collapse; margin-top: 14px; font-size: 12.5px; }
  th, td { border: 1px solid #cbd5e1; padding: 8px 10px; text-align: right; }
  th { background: #1e293b; color: #fff; }
</style>
</head>
<body>
  <div style="border-bottom:2px solid #0f172a;padding-bottom:10px;display:flex;justify-content:space-between;align-items:center;">
    <div>
      <h2 style="margin:0;font-size:19px;">خطة مراجعة ليلة الامتحان — ${selectedEntry.gradeNameAr}</h2>
      <p style="margin:4px 0 0;font-size:12px;color:#475569;">المادة: ${selectedEntry.subject} · موعد الامتحان الرسمي: ${selectedEntry.examDate} (${selectedEntry.examTimeLabel || '08:30 ص'})</p>
    </div>
    <div style="text-align:left;font-size:12px;font-weight:bold;color:#b45309;">
      ليلة المراجعة: ${computedPlan.dayOfWeekAr} ${computedPlan.revisionDate}
    </div>
  </div>

  <table>
    <thead>
      <tr>
        <th style="width:45px;text-align:center;">م</th>
        <th>المجموعة</th>
        <th>المادة</th>
        <th>موعد المراجعة المعتمد</th>
        <th>القاعة / المعمل</th>
        <th>الموعد الاعتيادي السابق</th>
      </tr>
    </thead>
    <tbody>
      ${rowsHtml || '<tr><td colspan="6" style="text-align:center;">لا توجد مجموعات مطابقة لهذا الصف</td></tr>'}
    </tbody>
  </table>
  ${conflictHtml}
  <p style="margin-top:20px;font-size:11px;color:#64748b;">مركز النجاح للتدريب والاستشارات — إشراف د. محمد رمضان</p>
</body>
</html>`;

    printHtmlAsA4Iframe(html);
  };

  const dispatchMessage = useMemo(() => {
    if (!selectedEntry || !computedPlan) return '';
    const slotLines = computedPlan.plannedSlots
      .map(
        (s) =>
          `- ${s.groupName}: من ${formatTimeAMPM(s.startTime)} إلى ${formatTimeAMPM(s.endTime)} (${s.roomName})`
      )
      .join('\n');
    return [
      `خطة مراجعة ليلة الامتحان (${computedPlan.dayOfWeekAr} ${computedPlan.revisionDate})`,
      `الصف: ${selectedEntry.gradeNameAr} — مادة: ${selectedEntry.subject}`,
      `موعد الامتحان الرسمي: ${selectedEntry.examDate} (${selectedEntry.examTimeLabel || 'صباحي'})`,
      `\nجدول مجموعات المراجعة المسائية:\n${slotLines}`,
      computedPlan.conflicts.length > 0
        ? `\nملاحظة تعارضات مؤجلة:\n${computedPlan.conflicts.map((c) => `- ${c.suggestedAction}`).join('\n')}`
        : ''
    ]
      .filter(Boolean)
      .join('\n');
  }, [selectedEntry, computedPlan]);

  return (
    <div className="space-y-6" dir="rtl">
      {/* Registration Form + Saved Exam Entries */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <form
          onSubmit={handleAddExam}
          className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4 shadow-xs"
        >
          <div className="flex items-center gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
            <Calendar className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            <div>
              <h3 className="text-sm font-black text-slate-900 dark:text-white">
                إدخال جدول امتحانات المدارس الرسمي
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                أدخل موعد الامتحان ليتم ترتيب مراجعات ليلة الامتحان للمجموعات وتلافي أي تعارض.
              </p>
            </div>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                الصف الدراسي
              </label>
              <select
                value={formState.gradeKey}
                onChange={(e) => {
                  const key = e.target.value;
                  const presetDate =
                    key === 'prep1'
                      ? '2027-01-02'
                      : ['grade4', 'grade5', 'grade6'].includes(key)
                      ? '2027-01-03'
                      : undefined;
                  setFormState((prev) => ({
                    ...prev,
                    gradeKey: key,
                    ...(presetDate ? { examDate: presetDate } : {})
                  }));
                }}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100"
              >
                {GRADE_PRESETS.map((g) => (
                  <option key={g.key} value={g.key}>
                    {g.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                المادة
              </label>
              <input
                type="text"
                required
                value={formState.subject}
                onChange={(e) => setFormState((prev) => ({ ...prev, subject: e.target.value }))}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  تاريخ الامتحان
                </label>
                <input
                  type="date"
                  required
                  value={formState.examDate}
                  onChange={(e) => setFormState((prev) => ({ ...prev, examDate: e.target.value }))}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 tabular-nums"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  الفترة
                </label>
                <select
                  value={formState.period}
                  onChange={(e) =>
                    setFormState((prev) => ({
                      ...prev,
                      period: e.target.value === 'afternoon' ? 'afternoon' : 'morning'
                    }))
                  }
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100"
                >
                  <option value="morning">صباحي (08:30 ص)</option>
                  <option value="afternoon">مسائي (01:00 م)</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSaving}
              className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <Plus className="w-4 h-4" />
              <span>{isSaving ? 'جاري الحفظ...' : 'حفظ الموعد'}</span>
            </button>
          </div>
        </form>

        {/* Registered Exam Dates */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3 shadow-xs">
          <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
            <h3 className="text-sm font-black text-slate-900 dark:text-white">
              مواعيد الامتحانات المسجلة ({entries.length})
            </h3>
            {isLoading && <span className="text-xs text-slate-500">جاري التحميل...</span>}
          </div>

          {entries.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-500 dark:text-slate-400">
              أضف أول موعد امتحان من النموذج الجانبي لتظهر خطة مراجعة ليلة الامتحان والتعارضات تلقائياً.
            </div>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {entries.map((entry) => {
                const isSelected = selectedEntry?.id === entry.id;
                return (
                  <div
                    key={entry.id}
                    className={`p-3 rounded-xl border flex items-center justify-between gap-3 transition-colors ${
                      isSelected
                        ? 'bg-indigo-50 dark:bg-indigo-500/10 border-indigo-400 dark:border-indigo-500/50'
                        : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedEntryId(entry.id)}
                      className="text-right flex-1 min-w-0 cursor-pointer"
                    >
                      <div className="text-xs font-black text-slate-900 dark:text-white">
                        {entry.gradeNameAr} — {entry.subject}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums flex items-center gap-2">
                        <span>الامتحان: {entry.examDate}</span>
                        <span aria-hidden="true">·</span>
                        <span>{entry.examTimeLabel || (entry.period === 'afternoon' ? '01:00 م' : '08:30 ص')}</span>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteExam(entry.id)}
                      className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10 cursor-pointer shrink-0"
                      title="حذف موعد الامتحان"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Night-Before Computed Timeline & Conflict Resolution */}
      {selectedEntry && computedPlan && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-5 shadow-xs">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                ليلة الامتحان: {computedPlan.dayOfWeekAr} {computedPlan.revisionDate} · قبل امتحان {selectedEntry.examDate}
              </div>
              <h3 className="text-base font-black text-slate-900 dark:text-white mt-0.5">
                خطة مراجعة ليلة الامتحان — {selectedEntry.gradeNameAr}
              </h3>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleApplyPlan}
                disabled={isApplying || computedPlan.plannedSlots.length === 0}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{isApplying ? 'جاري الاعتماد...' : 'اعتماد وحفظ في الجدول'}</span>
              </button>

              <button
                type="button"
                onClick={handlePrintPlanA4}
                disabled={computedPlan.plannedSlots.length === 0}
                className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap"
              >
                <Printer className="w-4 h-4" />
                <span>طباعة A4</span>
              </button>

              <button
                type="button"
                onClick={() => setIsDispatchOpen(true)}
                disabled={computedPlan.plannedSlots.length === 0}
                className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap"
              >
                <Share2 className="w-4 h-4" />
                <span>إرسال للمجموعات والأهالي</span>
              </button>
            </div>
          </div>

          {computedPlan.plannedSlots.length === 0 ? (
            <div className="p-6 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-center text-xs text-slate-500">
              لم يتم العثور على مجموعات مسجلة مطابقة لـ ({selectedEntry.gradeNameAr}). تأكد من تسمية المجموعات أو ربطها بالدورة المناسبة.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {computedPlan.plannedSlots.map((slot, idx) => (
                <div
                  key={slot.groupId}
                  className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2"
                >
                  <div className="text-[11px] font-bold text-indigo-700 dark:text-indigo-400 tabular-nums">
                    الفترة {idx + 1} · {slot.roomName}
                  </div>
                  <div className="text-sm font-black text-slate-900 dark:text-white">
                    {slot.groupName}
                  </div>
                  <div className="text-xs font-bold text-emerald-700 dark:text-emerald-400 flex items-center gap-1 tabular-nums">
                    <Clock className="w-3.5 h-3.5" />
                    <span>
                      {formatTimeAMPM(slot.startTime)} — {formatTimeAMPM(slot.endTime)}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-200 dark:border-slate-800">
                    الموعد المعتاد: {slot.normalScheduleNote}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Conflict Warnings & Auto-Resolution Proposals */}
          {computedPlan.conflicts.length > 0 && (
            <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-500/40 space-y-2">
              <div className="text-xs font-black text-amber-900 dark:text-amber-300 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <span>تعارضات مكتشفة في يوم {computedPlan.dayOfWeekAr} وحلول الترحيل المقترحة ({computedPlan.conflicts.length})</span>
              </div>
              <div className="space-y-1.5 text-xs">
                {computedPlan.conflicts.map((c, idx) => (
                  <div
                    key={idx}
                    className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-amber-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <span className="font-bold text-slate-800 dark:text-slate-200">{c.reason}</span>
                    <span className="text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">
                      {c.suggestedAction}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {selectedEntry && computedPlan && (
        <SmartGroupDispatchModal
          isOpen={isDispatchOpen}
          onClose={() => setIsDispatchOpen(false)}
          title={`مراجعة ليلة الامتحان — ${selectedEntry.gradeNameAr}`}
          subtitle={`${selectedEntry.subject} · الامتحان: ${selectedEntry.examDate}`}
          description={dispatchMessage}
          dueDate={computedPlan.revisionDate}
          typeLabel="خطة مراجعة"
          groups={groups}
          trainees={trainees}
          initialSelectedGroupIds={computedPlan.plannedSlots.map((s) => s.groupId)}
          onShowToast={onShowToast}
        />
      )}
    </div>
  );
};
