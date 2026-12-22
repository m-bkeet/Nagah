import React, { useState, useMemo } from 'react';
import { X, Plus, Sparkles, Clock, Calendar, MapPin, MessageCircle, Layers, CheckCircle2 } from 'lucide-react';
import { Trainer, Group, Course } from '../../types';
import { computeNextGroupIdentity, CurriculumTrack } from '../../utils/groupCodingHelper';

interface CatalogCourse {
  id: string;
  name: string;
  code: string;
  grade?: string;
  programId?: string;
  category?: string;
  branchId?: string;
  feeAmount?: number;
  track?: string;
}

interface TrainerAddGroupModalProps {
  isOpen: boolean;
  onClose: () => void;
  trainer: Trainer;
  allCoursesCatalog: CatalogCourse[];
  programs?: Array<{ id: string; name: string; code?: string }>;
  branches?: Array<{ id: string; name: string; code?: string }>;
  existingGroups: Group[];
  onGroupCreated: (result: { group: Group; course?: Course }) => void;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

const DAY_PRESETS = [
  { label: 'سبت - ثلاثاء', days: ['السبت', 'الثلاثاء'] },
  { label: 'أحد - أربعاء', days: ['الأحد', 'الأربعاء'] },
  { label: 'اثنين - خميس', days: ['الاثنين', 'الخميس'] },
  { label: 'جمعة - سبت', days: ['الجمعة', 'السبت'] }
];

const TIME_PRESETS = [
  { label: '02:00 - 04:00 م', start: '14:00', end: '16:00' },
  { label: '04:00 - 06:00 م', start: '16:00', end: '18:00' },
  { label: '06:00 - 08:00 م', start: '18:00', end: '20:00' },
  { label: '08:00 - 10:00 م', start: '20:00', end: '22:00' }
];

const ALL_DAYS = ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'];

export const TrainerAddGroupModal: React.FC<TrainerAddGroupModalProps> = ({
  isOpen,
  onClose,
  trainer,
  allCoursesCatalog,
  programs = [],
  branches = [],
  existingGroups,
  onGroupCreated,
  onShowToast
}) => {
  const uniqueCourses = useMemo(() => {
    const map = new Map<string, CatalogCourse>();
    for (const c of allCoursesCatalog || []) {
      if (c && c.id && !map.has(c.id)) map.set(c.id, c);
    }
    return Array.from(map.values());
  }, [allCoursesCatalog]);

  const [selectedProgramId, setSelectedProgramId] = useState<string>('all');
  const filteredCourses = useMemo(() => {
    if (selectedProgramId === 'all') return uniqueCourses;
    return uniqueCourses.filter((c) => !c.programId || c.programId === selectedProgramId);
  }, [uniqueCourses, selectedProgramId]);

  const [courseId, setCourseId] = useState<string>(() => uniqueCourses[0]?.id || '');
  const effectiveCourseId = filteredCourses.some((c) => c.id === courseId)
    ? courseId
    : (filteredCourses[0]?.id || '');

  const selectedCourse = useMemo(
    () => uniqueCourses.find((c) => c.id === effectiveCourseId) || null,
    [uniqueCourses, effectiveCourseId]
  );

  const [track, setTrack] = useState<CurriculumTrack>('languages');
  const [branchId, setBranchId] = useState<string>(() => {
    if (trainer.branchId && trainer.branchId !== 'all') return trainer.branchId;
    return branches[0]?.id || 'branch-1';
  });
  const [days, setDays] = useState<string[]>(['السبت', 'الثلاثاء']);
  const [startTime, setStartTime] = useState<string>('16:00');
  const [endTime, setEndTime] = useState<string>('18:00');
  const [roomName, setRoomName] = useState<string>('');
  const [whatsappGroupLink, setWhatsappGroupLink] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [isSaving, setIsSaving] = useState<boolean>(false);

  const selectedBranch = useMemo(
    () => branches.find((b) => b.id === branchId) || branches[0] || null,
    [branches, branchId]
  );

  // Live automated group name & code preview using identical server logic
  const codingPreview = useMemo(() => {
    if (!selectedCourse) return null;
    return computeNextGroupIdentity({
      course: selectedCourse,
      branch: selectedBranch,
      existingGroups,
      track
    });
  }, [selectedCourse, selectedBranch, existingGroups, track]);

  if (!isOpen) return null;

  const toggleDay = (d: string) => {
    setDays((prev) => (prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveCourseId) {
      onShowToast('يرجى اختيار الدورة التدريبية أولاً', 'error');
      return;
    }
    if (days.length === 0) {
      onShowToast('يرجى اختيار يوم واحد على الأقل للمجموعة', 'error');
      return;
    }

    setIsSaving(true);
    try {
      const token =
        typeof window !== 'undefined'
          ? sessionStorage.getItem('nagah_trainer_portal_token') ||
            localStorage.getItem('nagah_trainer_portal_token') ||
            sessionStorage.getItem('success_v7_token') ||
            localStorage.getItem('success_v7_token')
          : null;

      const res = await fetch('/api/trainer-portal/create-group', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          trainerId: trainer.id,
          courseId: effectiveCourseId,
          branchId,
          track,
          scheduleDays: days,
          days,
          startTime,
          endTime,
          roomName: roomName.trim() || undefined,
          whatsappGroupLink: whatsappGroupLink.trim(),
          notes: notes.trim()
        })
      });

      const data = await res.json();
      if (res.ok && data.success && data.group) {
        onShowToast(data.message || `تم فتح المجموعة (${data.group.name}) بنجاح`, 'success');
        onGroupCreated({ group: data.group, course: data.course });
        onClose();
      } else {
        onShowToast(data.error || 'تعذر إنشاء المجموعة', 'error');
      }
    } catch (err: any) {
      onShowToast(err?.message || 'خطأ في الاتصال بالخادم', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-md animate-fadeIn"
      dir="rtl"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl max-w-lg w-full max-h-[92vh] overflow-y-auto text-slate-900 dark:text-slate-100">
        {/* Header */}
        <div className="sticky top-0 z-10 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200 dark:border-slate-800 px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center">
              <Plus className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-black text-slate-900 dark:text-white">
                فتح مجموعة جديدة على دورة قائمة
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                اختر الدورة والفرع والمنهج وسيتم تكويد المجموعة تلقائياً وفق نظام المركز
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-500 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs">
          {/* Program Filter (when multiple programs exist) */}
          {programs.length > 0 && (
            <div>
              <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1.5">
                البرنامج التدريبي
              </label>
              <select
                value={selectedProgramId}
                onChange={(e) => setSelectedProgramId(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2.5 font-bold text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
              >
                <option value="all">جميع البرامج التدريبية ({uniqueCourses.length} دورات)</option>
                {programs.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} {p.code ? `(${p.code})` : ''}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Course Selection + Branch */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1.5 flex items-center gap-1">
                <Layers className="w-3.5 h-3.5 text-indigo-500" />
                <span>اختر الدورة / الصف *</span>
              </label>
              <select
                value={effectiveCourseId}
                onChange={(e) => setCourseId(e.target.value)}
                required
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2.5 font-bold text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
              >
                {filteredCourses.length === 0 ? (
                  <option value="">لا توجد دورات متاحة</option>
                ) : (
                  filteredCourses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} {c.grade ? `— ${c.grade}` : ''}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div>
              <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1.5">
                الفرع *
              </label>
              <select
                value={branchId}
                onChange={(e) => setBranchId(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2.5 font-bold text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
              >
                {branches.length === 0 ? (
                  <option value="branch-1">فرع النجاح الرئيسي</option>
                ) : (
                  branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))
                )}
              </select>
            </div>
          </div>

          {/* Curriculum Track Toggle: Languages vs Arabic (-A) */}
          <div className="space-y-1.5">
            <label className="block text-slate-700 dark:text-slate-300 font-bold">
              مسار المنهج الدراسي (التكويد الآلي)
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setTrack('languages')}
                className={`p-2.5 rounded-xl border text-right transition-all cursor-pointer ${
                  track === 'languages'
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                    : 'bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800'
                }`}
              >
                <div className="font-black text-xs">منهج اللغات (ICT)</div>
                <div className={`text-[10px] mt-0.5 font-mono ${track === 'languages' ? 'text-indigo-100' : 'text-slate-500'}`}>
                  الكود الأساسي · مثل ICT6
                </div>
              </button>

              <button
                type="button"
                onClick={() => setTrack('arabic')}
                className={`p-2.5 rounded-xl border text-right transition-all cursor-pointer ${
                  track === 'arabic'
                    ? 'bg-amber-500 text-slate-950 border-amber-500 shadow-sm'
                    : 'bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800'
                }`}
              >
                <div className="font-black text-xs">المنهج العربي (ICT-A)</div>
                <div className={`text-[10px] mt-0.5 font-mono ${track === 'arabic' ? 'text-slate-900' : 'text-slate-500'}`}>
                  امتداد مختصر A · مثل ICT6-A
                </div>
              </button>
            </div>
          </div>

          {/* Live Smart Coding Preview */}
          {codingPreview && (
            <div className="bg-slate-50 dark:bg-slate-950 border border-indigo-200 dark:border-indigo-500/30 rounded-2xl p-3.5 flex items-center justify-between gap-3">
              <div className="space-y-0.5">
                <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  <span>الاسم والكود التلقائي للمجموعة</span>
                </div>
                <div className="text-sm font-black text-slate-900 dark:text-white font-mono" dir="ltr">
                  {codingPreview.groupName}
                </div>
              </div>
              <div className="text-left shrink-0">
                <span className="text-[10px] text-slate-500 dark:text-slate-400 block">كود النظام</span>
                <span className="font-mono font-black text-xs text-indigo-700 dark:text-indigo-300 tabular-nums">
                  {codingPreview.groupCode}
                </span>
              </div>
            </div>
          )}

          {/* Schedule Days */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-slate-700 dark:text-slate-300 font-bold flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-indigo-500" />
                <span>أيام الحضور الأسبوعية *</span>
              </label>
              <div className="flex items-center gap-1 flex-wrap">
                {DAY_PRESETS.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => setDays(p.days)}
                    className="px-2 py-0.5 rounded-lg bg-slate-100 hover:bg-indigo-100 dark:bg-slate-800 dark:hover:bg-indigo-900/40 text-slate-700 dark:text-slate-300 text-[10px] font-bold cursor-pointer"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {ALL_DAYS.map((d) => {
                const active = days.includes(d);
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => toggleDay(d)}
                    className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition-all cursor-pointer ${
                      active
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    {d}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Time Slot */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-slate-700 dark:text-slate-300 font-bold flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-indigo-500" />
                <span>الموعد</span>
              </label>
              <div className="flex items-center gap-1 flex-wrap">
                {TIME_PRESETS.map((tp) => (
                  <button
                    key={tp.label}
                    type="button"
                    onClick={() => {
                      setStartTime(tp.start);
                      setEndTime(tp.end);
                    }}
                    className="px-2 py-0.5 rounded-lg bg-slate-100 hover:bg-indigo-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[10px] font-bold cursor-pointer"
                  >
                    {tp.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <span className="text-[10px] text-slate-500 block mb-1">من الساعة</span>
                <input
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-mono text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <span className="text-[10px] text-slate-500 block mb-1">إلى الساعة</span>
                <input
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-mono text-slate-900 dark:text-white"
                />
              </div>
            </div>
          </div>

          {/* Room & WhatsApp Link */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1 flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-slate-400" />
                <span>القاعة / المعمل (اختياري)</span>
              </label>
              <input
                type="text"
                value={roomName}
                onChange={(e) => setRoomName(e.target.value)}
                placeholder={selectedBranch?.name?.includes('بدر') ? 'معمل بدر' : 'معمل النجاح'}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1 flex items-center gap-1">
                <MessageCircle className="w-3.5 h-3.5 text-emerald-500" />
                <span>رابط جروب الواتساب (اختياري)</span>
              </label>
              <input
                type="url"
                value={whatsappGroupLink}
                onChange={(e) => setWhatsappGroupLink(e.target.value)}
                placeholder="https://chat.whatsapp.com/..."
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-mono text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
              ملاحظات إضافية (اختياري)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="مثال: مجموعة جديدة لطلاب الفترة المسائية"
              className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={isSaving || !effectiveCourseId}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-black flex items-center gap-1.5 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{isSaving ? 'جاري الإنشاء والتكويد...' : 'تأكيد فتح المجموعة الآن'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
