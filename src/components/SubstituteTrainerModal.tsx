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
      notify(`لا توجد مجموعات ليوم ${dayLabel}`, 'info');
      return;
    }
    setSelectedGroupIds(matched);
    notify(`تم تحديد ${matched.length} مجموعة (${dayLabel})`, 'success');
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
        notify(json?.error || 'تعذر حفظ التكليف', 'error');
        return;
      }
      notify('تم تكليف المدرب الاحتياطي بنجاح ✓', 'success');
      setSessionTitle('');
      setNotes('');
      setSelectedGroupIds([]);
      setTab('list');
      await fetchAssignments();
      onChanged?.();
    } catch {
      notify('تعذر الاتصال بالخادم', 'error');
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
        notify('تم حذف التكليف', 'info');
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
      className="fixed inset-0 z-[260] bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-5 overflow-hidden"
      dir="rtl"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl sm:rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[80dvh] sm:max-h-[86dvh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Fixed Compact Header */}
        <div className="px-3.5 py-2.5 sm:px-5 sm:py-3 border-b border-slate-200 dark:border-slate-800 bg-gradient-to-l from-indigo-50 via-white to-sky-50 dark:from-indigo-950/40 dark:via-slate-900 dark:to-slate-900 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-600 text-white flex items-center justify-center shrink-0 shadow-sm border-b-2 border-indigo-800">
              <UserPlus className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-black text-slate-900 dark:text-white truncate">
                مدرب احتياطي
              </h3>
              {mode === 'trainer' && actingTrainerName && (
                <p className="text-[10.5px] text-slate-500 dark:text-slate-400 truncate">
                  {actingTrainerName}
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="w-8 h-8 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-500/30 border-b-2 border-b-rose-300 active:translate-y-px flex items-center justify-center cursor-pointer shrink-0 transition-all"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Fixed Compact Sub-Tabs */}
        <div className="px-3.5 py-2 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900 flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setTab('new')}
            className={`flex-1 py-1.5 px-3 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer transition-all border-b-2 active:translate-y-px ${
              tab === 'new'
                ? 'bg-indigo-600 text-white border-indigo-800 shadow-xs'
                : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100'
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
            className={`flex-1 py-1.5 px-3 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer transition-all border-b-2 active:translate-y-px ${
              tab === 'list'
                ? 'bg-indigo-600 text-white border-indigo-800 shadow-xs'
                : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>التكليفات ({activeCount})</span>
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-3.5 sm:p-4 overflow-y-auto overscroll-contain flex-1 min-h-0 space-y-3">
          {tab === 'new' ? (
            <form id="substitute-trainer-form" onSubmit={handleCreate} className="space-y-3">
              {/* Substitute Trainer Picker */}
              <div>
                <label className="block text-[11.5px] font-black text-slate-700 dark:text-slate-200 mb-1">
                  المدرب البديل
                </label>
                <select
                  value={substituteTrainerId}
                  onChange={(e) => setSubstituteTrainerId(e.target.value)}
                  className="w-full rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
                >
                  <option value="">— اختر المدرب —</option>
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
                <label className="block text-[11.5px] font-black text-slate-700 dark:text-slate-200 mb-1">
                  النطاق
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { id: 'single_session' as const, label: 'محاضرة' },
                    { id: 'full_day' as const, label: 'يوم كامل' },
                    { id: 'date_range' as const, label: 'عدة أيام' }
                  ].map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        setScope(s.id);
                        if (s.id === 'full_day') handleSelectDayGroups();
                      }}
                      className={`py-1.5 px-2 rounded-xl text-xs font-black border border-b-2 active:translate-y-px cursor-pointer transition-all ${
                        scope === s.id
                          ? 'bg-indigo-600 text-white border-indigo-600 border-b-indigo-800 shadow-xs'
                          : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Dates */}
              <div className={`grid gap-2 ${scope === 'date_range' ? 'grid-cols-2' : 'grid-cols-1'}`}>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                    <Calendar className="w-3 h-3 inline ml-1" />
                    {scope === 'date_range' ? 'من' : 'التاريخ'}
                    {startDate && <span className="text-indigo-600 dark:text-indigo-400 mr-1">({getArabicWeekdayFromDate(startDate)})</span>}
                  </label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => {
                      setStartDate(e.target.value);
                      if (scope !== 'date_range' || endDate < e.target.value) setEndDate(e.target.value);
                    }}
                    className="w-full rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 px-2.5 py-1.5 text-xs font-bold text-slate-900 dark:text-white"
                  />
                </div>
                {scope === 'date_range' && (
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                      إلى
                    </label>
                    <input
                      type="date"
                      value={endDate}
                      min={startDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="w-full rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 px-2.5 py-1.5 text-xs font-bold text-slate-900 dark:text-white"
                    />
                  </div>
                )}
              </div>

              {/* Groups Multi-select */}
              <div>
                <div className="flex items-center justify-between gap-1.5 mb-1 flex-wrap">
                  <label className="text-[11.5px] font-black text-slate-700 dark:text-slate-200 flex items-center gap-1">
                    <Users className="w-3.5 h-3.5 text-indigo-500" />
                    <span>المجموعات ({selectedGroupIds.length})</span>
                  </label>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={handleSelectDayGroups}
                      className="px-2 py-0.5 rounded-lg bg-amber-50 hover:bg-amber-100 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-500/30 border-b-2 text-[10.5px] font-black cursor-pointer"
                    >
                      يوم {getArabicWeekdayFromDate(startDate)}
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedGroupIds(groups.map((g) => g.id))}
                      className="px-2 py-0.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 border-b-2 text-[10.5px] font-bold cursor-pointer"
                    >
                      الكل
                    </button>
                    {selectedGroupIds.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setSelectedGroupIds([])}
                        className="px-2 py-0.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 border-b-2 text-[10.5px] font-bold cursor-pointer"
                      >
                        مسح
                      </button>
                    )}
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-36 overflow-y-auto overscroll-contain p-1.5 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                  {groups.length === 0 ? (
                    <div className="col-span-full text-center text-xs text-slate-500 py-3">لا توجد مجموعات</div>
                  ) : (
                    groups.map((g) => {
                      const checked = selectedGroupIds.includes(g.id);
                      return (
                        <button
                          key={g.id}
                          type="button"
                          onClick={() => toggleGroup(g.id)}
                          className={`px-2.5 py-1.5 rounded-xl border text-right flex items-center gap-2 cursor-pointer transition-colors ${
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

              {/* Optional Fields (Compact) */}
              <div className="grid grid-cols-1 gap-2">
                <input
                  type="text"
                  value={sessionTitle}
                  onChange={(e) => setSessionTitle(e.target.value)}
                  placeholder="السبب / عنوان المحاضرة (اختياري)"
                  className="w-full rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-semibold text-slate-900 dark:text-white"
                />
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="ملاحظة سريعة للمدرب البديل (اختياري)"
                  className="w-full rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-semibold text-slate-900 dark:text-white"
                />
              </div>

              {/* Compact Follow-up Grading Toggle */}
              <label className="flex items-center gap-2 p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/50 cursor-pointer">
                <input
                  type="checkbox"
                  checked={allowReopenLater}
                  onChange={(e) => setAllowReopenLater(e.target.checked)}
                  className="w-4 h-4 accent-emerald-600 shrink-0"
                />
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                <span className="text-[11.5px] font-black text-emerald-900 dark:text-emerald-200">
                  فتح الجروب لرصد الدرجات بعد الحصة
                </span>
              </label>
            </form>
          ) : (
            <div className="space-y-2.5">
              {loading ? (
                <div className="text-center py-6 text-xs text-slate-500 flex items-center justify-center gap-2">
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>جاري التحميل...</span>
                </div>
              ) : assignments.length === 0 ? (
                <div className="text-center py-8 text-xs text-slate-500 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700">
                  لا توجد تكليفات حالياً
                </div>
              ) : (
                assignments.map((a) => {
                  const isActive = a.status === 'active';
                  const isIncoming = mode === 'trainer' && actingTrainerId === a.substituteTrainerId;
                  return (
                    <div
                      key={a.id}
                      className={`p-3 rounded-2xl border space-y-2 ${
                        isActive
                          ? 'bg-white dark:bg-slate-950 border-indigo-200 dark:border-indigo-800/60 shadow-xs'
                          : 'bg-slate-50/70 dark:bg-slate-900/50 border-slate-200 dark:border-slate-800 opacity-75'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2 flex-wrap">
                        <div>
                          <div className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5 flex-wrap">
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
                        <div className="text-[11px] text-slate-600 dark:text-slate-300 bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/60 dark:border-amber-800/40 rounded-xl px-2.5 py-1">
                          {a.notes}
                        </div>
                      )}

                      {!isIncoming && (
                        <div className="flex items-center gap-1.5 flex-wrap pt-1.5 border-t border-slate-100 dark:border-slate-800">
                          {isActive && (
                            <>
                              <button
                                type="button"
                                onClick={() => handlePatch(a.id, { endDate: addDays(a.endDate || todayStr, 1) }, 'تم التمديد يوماً ✓')}
                                className="px-2.5 py-1 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 border-b-2 text-[10.5px] font-bold cursor-pointer"
                              >
                                +1 يوم
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handlePatch(
                                    a.id,
                                    { allowReopenLater: a.allowReopenLater === false },
                                    a.allowReopenLater === false ? 'تم فتح الدرجات ✓' : 'تم إغلاق المتابعة'
                                  )
                                }
                                className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 border-b-2 text-[10.5px] font-bold cursor-pointer"
                              >
                                {a.allowReopenLater !== false ? 'الدرجات مفتوحة ✓' : 'فتح الدرجات'}
                              </button>
                              <button
                                type="button"
                                onClick={() => handlePatch(a.id, { status: 'revoked' }, 'تم إنهاء التكليف')}
                                className="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 border-b-2 text-[10.5px] font-bold flex items-center gap-1 cursor-pointer"
                              >
                                <Ban className="w-3 h-3" />
                                <span>إنهاء</span>
                              </button>
                            </>
                          )}
                          {!isActive && (
                            <button
                              type="button"
                              onClick={() => handlePatch(a.id, { status: 'active', allowReopenLater: true }, 'تمت إعادة التفعيل ✓')}
                              className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 border-b-2 text-[10.5px] font-bold flex items-center gap-1 cursor-pointer"
                            >
                              <RotateCcw className="w-3 h-3" />
                              <span>إعادة فتح</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDelete(a.id)}
                            className="mr-auto p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                            title="حذف"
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

        {/* Sticky Always-Visible Footer on Mobile */}
        <div className="px-3.5 py-2.5 sm:px-5 sm:py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900 flex items-center gap-2 shrink-0">
          {tab === 'new' ? (
            <>
              <button
                type="submit"
                form="substitute-trainer-form"
                disabled={saving}
                className="flex-1 py-2.5 rounded-xl bg-gradient-to-l from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 disabled:opacity-50 text-white font-black text-xs sm:text-sm border-b-4 border-indigo-800 active:border-b-0 active:translate-y-0.5 shadow-sm flex items-center justify-center gap-1.5 cursor-pointer transition-all"
              >
                {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                <span>تأكيد التكليف</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl bg-white dark:bg-slate-800 hover:bg-slate-100 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 border-b-2 border-b-slate-300 font-bold text-xs cursor-pointer transition-all"
              >
                إغلاق
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="w-full py-2.5 rounded-xl bg-white dark:bg-slate-800 hover:bg-slate-100 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 border-b-2 border-b-slate-300 font-black text-xs cursor-pointer transition-all"
            >
              إغلاق
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};
