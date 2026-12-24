import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  UserPlus,
  Calendar,
  Users,
  Check,
  RefreshCw,
  Trash2,
  Clock,
  ShieldCheck,
  RotateCcw,
  Plus,
  CheckCircle2,
  Ban
} from 'lucide-react';
import { getStaffAuthHeaders } from '../utils/authHeaders';

export interface SubstituteAssignmentItem {
  id: string;
  substituteTrainerId: string;
  substituteTrainerName?: string;
  originalTrainerId?: string;
  originalTrainerName?: string;
  groupIds: string[];
  scope: 'single_session' | 'full_day' | 'date_range';
  startDate: string;
  endDate: string;
  sessionTitle?: string;
  notes?: string;
  allowGradingAndPoints?: boolean;
  allowReopenLater?: boolean;
  status: 'active' | 'revoked' | 'completed';
  expiresAt?: string;
  createdByName?: string;
  createdAt: string;
}

interface TrainerOption {
  id: string;
  name?: string;
  fullName?: string;
  specialty?: string;
  specialization?: string;
  phone?: string;
}

interface GroupOption {
  id: string;
  name: string;
  days?: string[];
  trainerId?: string;
  startTime?: string;
  endTime?: string;
}

interface SubstituteTrainerModalProps {
  isOpen: boolean;
  onClose: () => void;
  trainers: TrainerOption[];
  groups: GroupOption[];
  mode: 'admin' | 'trainer';
  actingTrainerId?: string;
  actingTrainerName?: string;
  customAuthHeaders?: Record<string, string>;
  onShowToast?: (msg: string, type?: 'success' | 'error' | 'info') => void;
  onChanged?: () => void;
}

const ARABIC_WEEKDAYS = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

function getArabicWeekdayFromDate(dateStr: string): string {
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return '';
  const dt = new Date(parts[0], parts[1] - 1, parts[2]);
  return ARABIC_WEEKDAYS[dt.getDay()] || '';
}

function addDays(dateStr: string, days: number): string {
  const parts = dateStr.split('-').map(Number);
  const dt = parts.length === 3 ? new Date(parts[0], parts[1] - 1, parts[2]) : new Date();
  dt.setDate(dt.getDate() + days);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const SubstituteTrainerModal: React.FC<SubstituteTrainerModalProps> = ({
  isOpen,
  onClose,
  trainers,
  groups,
  mode,
  actingTrainerId,
  actingTrainerName,
  customAuthHeaders,
  onShowToast,
  onChanged
}) => {
  const todayStr = new Date().toISOString().slice(0, 10);
  const [tab, setTab] = useState<'new' | 'list'>('new');
  const [assignments, setAssignments] = useState<SubstituteAssignmentItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  // Form fields
  const [substituteTrainerId, setSubstituteTrainerId] = useState('');
  const [scope, setScope] = useState<'single_session' | 'full_day' | 'date_range'>('single_session');
  const [startDate, setStartDate] = useState(todayStr);
  const [endDate, setEndDate] = useState(todayStr);
  const [selectedGroupIds, setSelectedGroupIds] = useState<string[]>([]);
  const [sessionTitle, setSessionTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [allowReopenLater, setAllowReopenLater] = useState(true);

  const authHeaders = () => customAuthHeaders || getStaffAuthHeaders(true);

  const notify = (msg: string, type: 'success' | 'error' | 'info' = 'info') => {
    if (onShowToast) onShowToast(msg, type);
  };

  const fetchAssignments = async () => {
    setLoading(true);
    try {
      const qs = mode === 'trainer' && actingTrainerId ? `?trainerId=${encodeURIComponent(actingTrainerId)}` : '';
      const resp = await fetch(`/api/trainer-portal/substitute-assignments${qs}`, {
        headers: authHeaders()
      });
      const json = await resp.json().catch(() => null);
      if (resp.ok && json?.assignments) {
        setAssignments(json.assignments);
      }
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    fetchAssignments();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, actingTrainerId]);

  const availableSubstituteTrainers = useMemo(() => {
    return trainers.filter((t) => !actingTrainerId || t.id !== actingTrainerId);
  }, [trainers, actingTrainerId]);

  const groupMatchesDay = (g: GroupOption, dayLabel: string) => {
    if (!dayLabel || !Array.isArray(g.days) || g.days.length === 0) return false;
    const norm = (s: string) => s.replace(/[أإآ]/g, 'ا').trim();
    const target = norm(dayLabel);
    return g.days.some((d) => norm(d).includes(target) || target.includes(norm(d)));
  };

  const handleSelectDayGroups = () => {
    const dayLabel = getArabicWeekdayFromDate(startDate);
    if (!dayLabel) return;
    const matched = groups.filter((g) => groupMatchesDay(g, dayLabel)).map((g) => g.id);
    if (matched.length === 0) {
      notify(`لا توجد مجموعات مجدولة ليوم ${dayLabel} — اختر المجموعات يدوياً`, 'info');
      return;
    }
    setSelectedGroupIds(matched);
    notify(`تم تحديد ${matched.length} مجموعة ليوم ${dayLabel}`, 'success');
  };

  const toggleGroup = (gid: string) => {
    setSelectedGroupIds((prev) =>
      prev.includes(gid) ? prev.filter((id) => id !== gid) : [...prev, gid]
    );
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!substituteTrainerId) {
      notify('اختر المدرب الاحتياطي أولاً', 'error');
      return;
    }
    if (selectedGroupIds.length === 0) {
      notify('حدد مجموعة واحدة على الأقل', 'error');
      return;
    }
    setSaving(true);
    try {
      const resp = await fetch('/api/trainer-portal/substitute-assignments', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          substituteTrainerId,
          originalTrainerId: mode === 'trainer' ? actingTrainerId : undefined,
          groupIds: selectedGroupIds,
          scope,
          startDate,
          endDate: scope === 'date_range' ? endDate : startDate,
          sessionTitle: sessionTitle.trim(),
          notes: notes.trim(),
          allowReopenLater
        })
      });
      const json = await resp.json().catch(() => null);
      if (!resp.ok || !json?.success) {
        notify(json?.error || 'تعذر حفظ التكليف الاحتياطي', 'error');
        return;
      }
      notify('تم تكليف المدرب الاحتياطي بنجاح! سيظهر الجروب على بوابته فوراً بكل الصلاحيات.', 'success');
      setSessionTitle('');
      setNotes('');
      setSelectedGroupIds([]);
      setTab('list');
      await fetchAssignments();
      onChanged?.();
    } catch {
      notify('تعذر الاتصال بالسيرفر', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handlePatch = async (id: string, patch: Record<string, any>, msg: string) => {
    try {
      const resp = await fetch(`/api/trainer-portal/substitute-assignments/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: authHeaders(),
        body: JSON.stringify(patch)
      });
      const json = await resp.json().catch(() => null);
      if (resp.ok && json?.success) {
        notify(msg, 'success');
        await fetchAssignments();
        onChanged?.();
      } else {
        notify(json?.error || 'تعذر التحديث', 'error');
      }
    } catch {
      notify('خطأ في الاتصال', 'error');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const resp = await fetch(`/api/trainer-portal/substitute-assignments/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: authHeaders()
      });
      if (resp.ok) {
        notify('تم حذف التكليف الاحتياطي', 'info');
        await fetchAssignments();
        onChanged?.();
      }
    } catch {
      notify('تعذر الحذف', 'error');
    }
  };

  if (!isOpen || typeof document === 'undefined') return null;

  const groupNameById = (gid: string) => groups.find((g) => g.id === gid)?.name || gid;
  const activeCount = assignments.filter((a) => a.status === 'active').length;

  return createPortal(
    <div
      className="fixed inset-0 z-[260] bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5"
      dir="rtl"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[88dvh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-gradient-to-l from-indigo-50 via-white to-amber-50/70 dark:from-indigo-950/40 dark:via-slate-900 dark:to-amber-950/20 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-sm">
              <UserPlus className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white truncate">
                تكليف مدرب احتياطي (بديل)
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {mode === 'trainer' && actingTrainerName
                  ? `تحويل مؤقت لمجموعات (${actingTrainerName}) مع كامل الصلاحيات الأكاديمية`
                  : 'إسناد محاضرة أو يوم كامل أو عدة مجموعات لمدرب آخر بكامل الصلاحيات ورصد الدرجات'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-2.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-500/30 text-xs font-black flex items-center gap-1 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
            <span>إغلاق</span>
          </button>
        </div>

        {/* Sub-Tabs */}
        <div className="px-4 pt-3 pb-2 border-b border-slate-100 dark:border-slate-800 flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setTab('new')}
            className={`px-3.5 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer transition-colors ${
              tab === 'new'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200'
            }`}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>تكليف جديد</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('list');
              fetchAssignments();
            }}
            className={`px-3.5 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer transition-colors ${
              tab === 'list'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>التكليفات ({activeCount} نشط)</span>
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 overflow-y-auto flex-1 min-h-0 space-y-4">
          {tab === 'new' ? (
            <form onSubmit={handleCreate} className="space-y-4">
              {/* Substitute Trainer Picker */}
              <div>
                <label className="block text-xs font-black text-slate-700 dark:text-slate-200 mb-1.5">
                  1) اختر المدرب الاحتياطي (من المسجلين على المنصة):
                </label>
                <select
                  value={substituteTrainerId}
                  onChange={(e) => setSubstituteTrainerId(e.target.value)}
                  className="w-full rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 px-3 py-2.5 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
                >
                  <option value="">— اختر المدرب البديل —</option>
                  {availableSubstituteTrainers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name || t.fullName}
                      {t.specialty || t.specialization ? ` (${t.specialty || t.specialization})` : ''}
                    </option>
                  ))}
                </select>
              </div>

              {/* Scope Picker */}
              <div>
                <label className="block text-xs font-black text-slate-700 dark:text-slate-200 mb-1.5">
                  2) نطاق التكليف:
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'single_session' as const, label: 'محاضرة محددة' },
                    { id: 'full_day' as const, label: 'يوم كامل' },
                    { id: 'date_range' as const, label: 'فترة / عدة أيام' }
                  ].map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        setScope(s.id);
                        if (s.id === 'full_day') handleSelectDayGroups();
                      }}
                      className={`py-2 px-2 rounded-xl text-xs font-black border cursor-pointer transition-colors ${
                        scope === s.id
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Dates */}
              <div className={`grid gap-3 ${scope === 'date_range' ? 'grid-cols-2' : 'grid-cols-1'}`}>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                    <Calendar className="w-3.5 h-3.5 inline ml-1" />
                    {scope === 'date_range' ? 'من تاريخ:' : 'تاريخ اليوم / المحاضرة:'}
                    {startDate && <span className="text-indigo-600 dark:text-indigo-400 mr-1">({getArabicWeekdayFromDate(startDate)})</span>}
                  </label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => {
                      setStartDate(e.target.value);
                      if (scope !== 'date_range' || endDate < e.target.value) setEndDate(e.target.value);
                    }}
                    className="w-full rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-bold text-slate-900 dark:text-white"
                  />
                </div>
                {scope === 'date_range' && (
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                      إلى تاريخ:
                    </label>
                    <input
                      type="date"
                      value={endDate}
                      min={startDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="w-full rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-bold text-slate-900 dark:text-white"
                    />
                  </div>
                )}
              </div>

              {/* Groups Multi-select */}
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5 flex-wrap">
                  <label className="text-xs font-black text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-indigo-500" />
                    <span>3) المجموعات ({selectedGroupIds.length} محدد):</span>
                  </label>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleSelectDayGroups}
                      className="px-2 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-[10.5px] font-black cursor-pointer"
                    >
                      تحديد مجموعات {getArabicWeekdayFromDate(startDate)}
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedGroupIds(groups.map((g) => g.id))}
                      className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10.5px] font-bold cursor-pointer"
                    >
                      الكل
                    </button>
                    {selectedGroupIds.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setSelectedGroupIds([])}
                        className="px-2 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-[10.5px] font-bold cursor-pointer"
                      >
                        مسح
                      </button>
                    )}
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-44 overflow-y-auto p-2 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                  {groups.length === 0 ? (
                    <div className="col-span-full text-center text-xs text-slate-500 py-4">لا توجد مجموعات متاحة</div>
                  ) : (
                    groups.map((g) => {
                      const checked = selectedGroupIds.includes(g.id);
                      return (
                        <button
                          key={g.id}
                          type="button"
                          onClick={() => toggleGroup(g.id)}
                          className={`p-2 rounded-xl border text-right flex items-center gap-2 cursor-pointer transition-colors ${
                            checked
                              ? 'bg-indigo-50 dark:bg-indigo-950/60 border-indigo-400 text-indigo-900 dark:text-indigo-200'
                              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300'
                          }`}
                        >
                          <div className={`w-4 h-4 rounded-md border flex items-center justify-center shrink-0 ${checked ? 'bg-indigo-600 border-indigo-600 text-white' : 'border-slate-300 dark:border-slate-600'}`}>
                            {checked && <Check className="w-3 h-3" />}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="text-[11.5px] font-black truncate">{g.name}</div>
                            {Array.isArray(g.days) && g.days.length > 0 && (
                              <div className="text-[10px] text-slate-500 truncate">{g.days.join('، ')}</div>
                            )}
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Optional Session Title + Notes */}
              <div className="grid grid-cols-1 gap-3">
                <input
                  type="text"
                  value={sessionTitle}
                  onChange={(e) => setSessionTitle(e.target.value)}
                  placeholder="عنوان المحاضرة أو السبب (اختياري، مثال: محاضرة 5 — المراجعة العملية)"
                  className="w-full rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-semibold text-slate-900 dark:text-white"
                />
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="ملاحظات أو تعليمات للمدرب البديل (تظهر له على بوابته فوق الجروب مباشرة)..."
                  className="w-full rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-semibold text-slate-900 dark:text-white"
                />
              </div>

              {/* Follow-up Grading Toggle */}
              <label className="flex items-start gap-2.5 p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/50 cursor-pointer">
                <input
                  type="checkbox"
                  checked={allowReopenLater}
                  onChange={(e) => setAllowReopenLater(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-emerald-600"
                />
                <div className="text-xs">
                  <div className="font-black text-emerald-900 dark:text-emerald-200 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    <span>إبقاء الجروب مفتوحاً بعد الحصة لرصد الدرجات ومراجعة الواجبات</span>
                  </div>
                  <div className="text-[11px] text-emerald-800/80 dark:text-emerald-300/80 mt-0.5">
                    يحصل المدرب البديل على كامل صلاحيات الجروب (حضور، نقاط، درجات، واجبات، معمل، ملفات) ويمكنك إنهاء التكليف في أي وقت بنقرة واحدة.
                  </div>
                </div>
              </label>

              <button
                type="submit"
                disabled={saving}
                className="w-full py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-black text-sm shadow-sm flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                <span>تأكيد تكليف المدرب الاحتياطي</span>
              </button>
            </form>
          ) : (
            <div className="space-y-3">
              {loading ? (
                <div className="text-center py-8 text-xs text-slate-500 flex items-center justify-center gap-2">
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>جاري تحميل التكليفات...</span>
                </div>
              ) : assignments.length === 0 ? (
                <div className="text-center py-10 text-xs text-slate-500 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700">
                  لا توجد تكليفات احتياطية مسجلة حالياً
                </div>
              ) : (
                assignments.map((a) => {
                  const isActive = a.status === 'active';
                  const isIncoming = mode === 'trainer' && actingTrainerId === a.substituteTrainerId;
                  return (
                    <div
                      key={a.id}
                      className={`p-3.5 rounded-2xl border space-y-2.5 ${
                        isActive
                          ? 'bg-white dark:bg-slate-950 border-indigo-200 dark:border-indigo-800/60'
                          : 'bg-slate-50/70 dark:bg-slate-900/50 border-slate-200 dark:border-slate-800 opacity-75'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2 flex-wrap">
                        <div>
                          <div className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-2 flex-wrap">
                            <span>{a.substituteTrainerName || 'مدرب بديل'}</span>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                                isActive
                                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                                  : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                              }`}
                            >
                              {isActive ? (a.allowReopenLater !== false && todayStr > a.endDate ? 'متابعة الدرجات' : 'نشط') : 'منتهي'}
                            </span>
                            {isIncoming && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-100 text-amber-800">
                                مسند لك
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            {a.startDate}
                            {a.endDate !== a.startDate ? ` ← ${a.endDate}` : ''}
                            {a.sessionTitle ? ` • ${a.sessionTitle}` : ''}
                          </div>
                        </div>
                        <div className="flex items-center gap-1 flex-wrap">
                          {a.groupIds.map((gid) => (
                            <span
                              key={gid}
                              className="px-2 py-0.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 text-[10px] font-bold border border-indigo-200/70 dark:border-indigo-800/50"
                            >
                              {groupNameById(gid)}
                            </span>
                          ))}
                        </div>
                      </div>

                      {a.notes && (
                        <div className="text-[11px] text-slate-600 dark:text-slate-300 bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/60 dark:border-amber-800/40 rounded-xl px-2.5 py-1.5">
                          {a.notes}
                        </div>
                      )}

                      {!isIncoming && (
                        <div className="flex items-center gap-1.5 flex-wrap pt-1 border-t border-slate-100 dark:border-slate-800">
                          {isActive && (
                            <>
                              <button
                                type="button"
                                onClick={() => handlePatch(a.id, { endDate: addDays(a.endDate || todayStr, 1) }, 'تم تمديد التكليف يوماً إضافياً ✓')}
                                className="px-2.5 py-1 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 text-[10.5px] font-bold cursor-pointer"
                              >
                                تمديد +1 يوم
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handlePatch(
                                    a.id,
                                    { allowReopenLater: a.allowReopenLater === false },
                                    a.allowReopenLater === false ? 'تم فتح المتابعة لرصد الدرجات ✓' : 'تم إغلاق المتابعة بعد تاريخ الحصة'
                                  )
                                }
                                className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-[10.5px] font-bold cursor-pointer"
                              >
                                {a.allowReopenLater !== false ? 'الدرجات مفتوحة ✓' : 'فتح للدرجات'}
                              </button>
                              <button
                                type="button"
                                onClick={() => handlePatch(a.id, { status: 'revoked' }, 'تم إنهاء التكليف وإزالة الصلاحية فوراً')}
                                className="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[10.5px] font-bold flex items-center gap-1 cursor-pointer"
                              >
                                <Ban className="w-3 h-3" />
                                <span>إنهاء التكليف</span>
                              </button>
                            </>
                          )}
                          {!isActive && (
                            <button
                              type="button"
                              onClick={() => handlePatch(a.id, { status: 'active', allowReopenLater: true }, 'تمت إعادة تفعيل التكليف ✓')}
                              className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-[10.5px] font-bold flex items-center gap-1 cursor-pointer"
                            >
                              <RotateCcw className="w-3 h-3" />
                              <span>إعادة فتح للدرجات</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDelete(a.id)}
                            className="mr-auto p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                            title="حذف السجل"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};
