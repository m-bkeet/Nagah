import React, { useEffect, useMemo, useState } from 'react';
import { Check, Clock, ChevronDown, ChevronUp, Plus, Trash2, RotateCcw, ListChecks, Pencil } from 'lucide-react';

export type SessionTabKey = 'activities' | 'studio' | 'roster' | 'recap' | 'calendar' | 'exams';

export interface RevisionPlanStep {
  id: string;
  label: string;
  minutes: number;
  targetTab?: SessionTabKey;
}

interface SessionRevisionPlanBarProps {
  groupId: string;
  groupName: string;
  startTime?: string;
  endTime?: string;
  matchedTimeRange?: string;
  activeTab: SessionTabKey;
  onJumpTab: (tab: SessionTabKey) => void;
}

const DEFAULT_STEPS: RevisionPlanStep[] = [
  { id: 'att', label: 'الحضور والترحيب', minutes: 10, targetTab: 'roster' },
  { id: 'summary', label: 'مراجعة الأساسيات', minutes: 25, targetTab: 'studio' },
  { id: 'practice', label: 'تطبيق وتصحيح الواجب', minutes: 25, targetTab: 'activities' },
  { id: 'quiz', label: 'اختبار سريع / كاهوت', minutes: 20, targetTab: 'exams' },
  { id: 'wrap', label: 'نجوم وتكليف قادم', minutes: 10, targetTab: 'recap' }
];

function getCairoToday(): string {
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo' }).format(new Date());
  } catch {
    return new Date().toISOString().split('T')[0];
  }
}

function parseSingleTimeToMinutes(raw?: string): number | null {
  if (!raw) return null;
  const s = String(raw).trim();
  const match = s.match(/(\d{1,2}):(\d{2})/);
  if (!match) return null;
  let hours = Number(match[1]);
  const mins = Number(match[2]);
  if (Number.isNaN(hours) || Number.isNaN(mins)) return null;
  const isPm = /pm|م|مساء/i.test(s);
  const isAm = /am|ص|صباح/i.test(s);
  if (isPm && hours < 12) hours += 12;
  if (isAm && hours === 12) hours = 0;
  return hours * 60 + mins;
}

function formatMinutesArabic(totalMins: number): string {
  const normalized = ((Math.round(totalMins) % 1440) + 1440) % 1440;
  const h24 = Math.floor(normalized / 60);
  const m = normalized % 60;
  const suffix = h24 >= 12 ? 'م' : 'ص';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${suffix}`;
}

export const SessionRevisionPlanBar: React.FC<SessionRevisionPlanBarProps> = ({
  groupId,
  groupName,
  startTime,
  endTime,
  matchedTimeRange,
  activeTab,
  onJumpTab
}) => {
  const todayKey = useMemo(() => getCairoToday(), []);
  const stepsStorageKey = `nagah_rev_steps_${groupId || 'default'}`;
  const doneStorageKey = `nagah_rev_done_${groupId || 'default'}_${todayKey}`;
  const visStorageKey = 'nagah_rev_bar_visible';

  const [isVisible, setIsVisible] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(visStorageKey);
      return saved === null ? true : saved === '1';
    } catch {
      return true;
    }
  });

  const [isEditing, setIsEditing] = useState(false);
  const [newStepLabel, setNewStepLabel] = useState('');
  const [newStepMinutes, setNewStepMinutes] = useState(15);

  const [steps, setSteps] = useState<RevisionPlanStep[]>(() => {
    try {
      const raw = localStorage.getItem(stepsStorageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {}
    return DEFAULT_STEPS;
  });

  const [completedIds, setCompletedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(doneStorageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return [];
  });

  // Reload group-specific plan & completion state when switching groups
  useEffect(() => {
    try {
      const rawSteps = localStorage.getItem(stepsStorageKey);
      if (rawSteps) {
        const parsed = JSON.parse(rawSteps);
        setSteps(Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_STEPS);
      } else {
        setSteps(DEFAULT_STEPS);
      }
    } catch {
      setSteps(DEFAULT_STEPS);
    }

    try {
      const rawDone = localStorage.getItem(doneStorageKey);
      const parsed = rawDone ? JSON.parse(rawDone) : [];
      setCompletedIds(Array.isArray(parsed) ? parsed : []);
    } catch {
      setCompletedIds([]);
    }
    setIsEditing(false);
  }, [stepsStorageKey, doneStorageKey]);

  const toggleVisibility = () => {
    setIsVisible((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(visStorageKey, next ? '1' : '0');
      } catch {}
      return next;
    });
  };

  const persistSteps = (next: RevisionPlanStep[]) => {
    setSteps(next);
    try {
      localStorage.setItem(stepsStorageKey, JSON.stringify(next));
    } catch {}
  };

  const toggleDone = (id: string) => {
    setCompletedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        localStorage.setItem(doneStorageKey, JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const addCustomStep = () => {
    const label = newStepLabel.trim();
    if (!label) return;
    const mins = Math.max(5, Math.min(180, Number(newStepMinutes) || 15));
    persistSteps([
      ...steps,
      { id: `custom-${Date.now()}`, label, minutes: mins, targetTab: activeTab }
    ]);
    setNewStepLabel('');
    setNewStepMinutes(15);
  };

  const removeStep = (id: string) => {
    if (steps.length <= 1) return;
    persistSteps(steps.filter((s) => s.id !== id));
    setCompletedIds((prev) => {
      const next = prev.filter((x) => x !== id);
      try {
        localStorage.setItem(doneStorageKey, JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const resetPlan = () => {
    persistSteps(DEFAULT_STEPS);
    setCompletedIds([]);
    try {
      localStorage.removeItem(doneStorageKey);
    } catch {}
  };

  // Resolve sequential clock slots from group start/end time or current rounded half-hour
  const scheduledSteps = useMemo(() => {
    let startMin: number | null = parseSingleTimeToMinutes(startTime);
    let endMin: number | null = parseSingleTimeToMinutes(endTime);

    if ((startMin === null || endMin === null) && matchedTimeRange) {
      const parts = matchedTimeRange.split(/[-–—]/).map((p) => p.trim());
      if (parts.length >= 2) {
        if (startMin === null) startMin = parseSingleTimeToMinutes(parts[0]);
        if (endMin === null) endMin = parseSingleTimeToMinutes(parts[1]);
      }
    }

    if (startMin === null) {
      const now = new Date();
      const roundedMins = Math.floor((now.getHours() * 60 + now.getMinutes()) / 15) * 15;
      startMin = roundedMins;
    }

    const totalRawMinutes = steps.reduce((acc, s) => acc + Math.max(5, s.minutes || 10), 0);
    const hasValidRange = endMin !== null && endMin > startMin && endMin - startMin <= 360;
    const scale = hasValidRange && totalRawMinutes > 0 ? (endMin! - startMin) / totalRawMinutes : 1;

    let cursor = startMin;
    return steps.map((step, idx) => {
      const scaledDuration = idx === steps.length - 1 && hasValidRange
        ? Math.max(5, endMin! - cursor)
        : Math.max(5, Math.round((step.minutes || 10) * scale));
      const from = cursor;
      const to = cursor + scaledDuration;
      cursor = to;
      return {
        ...step,
        fromText: formatMinutesArabic(from),
        toText: formatMinutesArabic(to)
      };
    });
  }, [steps, startTime, endTime, matchedTimeRange]);

  const doneCount = scheduledSteps.filter((s) => completedIds.includes(s.id)).length;
  const totalCount = scheduledSteps.length;
  const pct = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;

  if (!isVisible) {
    return (
      <div className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
        <button
          type="button"
          onClick={toggleVisibility}
          className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200 hover:text-indigo-600 dark:hover:text-indigo-400 cursor-pointer"
        >
          <ListChecks className="w-4 h-4 text-indigo-500" />
          <span>إظهار خطة عمل المراجعة ({groupName})</span>
          <span className="px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-[10px] font-black font-mono">
            {doneCount}/{totalCount}
          </span>
          <ChevronDown className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-slate-900 border border-indigo-200/80 dark:border-slate-800 rounded-2xl px-3 py-2 shadow-xs space-y-2">
      {/* Compact Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-6 h-6 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
            <ListChecks className="w-3.5 h-3.5" />
          </div>
          <span className="text-xs font-black text-slate-900 dark:text-white truncate">
            خطة المراجعة: {groupName}
          </span>
          <span className="text-[10px] font-black font-mono px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/50 shrink-0">
            {doneCount}/{totalCount} ({pct}%)
          </span>
          <div className="hidden sm:block w-20 h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden shrink-0">
            <div
              className="h-full bg-emerald-500 rounded-full transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setIsEditing((p) => !p)}
            className="px-2 py-1 rounded-lg text-[11px] font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1 cursor-pointer"
            title="تعديل خطوات الخطة"
          >
            <Pencil className="w-3 h-3" />
            <span>تعديل</span>
          </button>
          <button
            type="button"
            onClick={resetPlan}
            className="px-2 py-1 rounded-lg text-[11px] font-bold text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1 cursor-pointer"
            title="تصفير العلامات واستعادة الخطة الافتراضية"
          >
            <RotateCcw className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={toggleVisibility}
            className="px-2 py-1 rounded-lg text-[11px] font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1 cursor-pointer"
          >
            <span>إخفاء</span>
            <ChevronUp className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Single-Row Side-by-Side Ordered Timeline Chips */}
      <div className="flex items-stretch gap-1.5 overflow-x-auto pb-0.5">
        {scheduledSteps.map((step, index) => {
          const isDone = completedIds.includes(step.id);
          const isCurrentTab = step.targetTab === activeTab;
          return (
            <div
              key={step.id}
              className={`shrink-0 flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border transition-all ${
                isDone
                  ? 'bg-emerald-50/90 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-700/60 text-emerald-900 dark:text-emerald-200'
                  : isCurrentTab
                  ? 'bg-indigo-50/80 dark:bg-indigo-950/40 border-indigo-400 dark:border-indigo-500/60 text-indigo-950 dark:text-indigo-100'
                  : 'bg-slate-50 dark:bg-slate-950/80 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200'
              }`}
            >
              <button
                type="button"
                onClick={() => toggleDone(step.id)}
                aria-label={isDone ? 'إلغاء الإنجاز' : 'تحديد كمُنجَز'}
                className={`w-4 h-4 rounded-md border flex items-center justify-center shrink-0 transition-all cursor-pointer ${
                  isDone
                    ? 'bg-emerald-600 border-emerald-600 text-white'
                    : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-600 hover:border-indigo-500'
                }`}
              >
                {isDone && <Check className="w-3 h-3 stroke-[3]" />}
              </button>

              <button
                type="button"
                onClick={() => {
                  if (step.targetTab) onJumpTab(step.targetTab);
                }}
                className={`text-right flex flex-col leading-tight cursor-pointer ${!step.targetTab ? 'cursor-default' : ''}`}
                title={step.targetTab ? 'انتقال مباشر لهذا القسم' : undefined}
              >
                <span className={`text-[11px] font-black whitespace-nowrap ${isDone ? 'line-through opacity-75' : ''}`}>
                  {index + 1}. {step.label}
                </span>
                <span className="text-[9px] font-mono text-slate-500 dark:text-slate-400 flex items-center gap-0.5 whitespace-nowrap">
                  <Clock className="w-2.5 h-2.5" />
                  <span>{step.fromText} - {step.toText}</span>
                </span>
              </button>

              {isEditing && (
                <button
                  type="button"
                  onClick={() => removeStep(step.id)}
                  className="p-0.5 text-rose-500 hover:bg-rose-100 dark:hover:bg-rose-950/60 rounded cursor-pointer"
                  title="حذف الخطوة"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Optional Inline Add-Step Editor */}
      {isEditing && (
        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={newStepLabel}
            onChange={(e) => setNewStepLabel(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') addCustomStep();
            }}
            placeholder="أضف خطوة جديدة للمراجعة (مثال: حل أسئلة الوحدة الثانية)..."
            className="flex-1 min-w-[180px] bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-1.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
          />
          <div className="flex items-center gap-1">
            <input
              type="number"
              min={5}
              max={180}
              value={newStepMinutes}
              onChange={(e) => setNewStepMinutes(Number(e.target.value))}
              className="w-16 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-2 py-1.5 text-xs font-mono text-center text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
            />
            <span className="text-[11px] font-bold text-slate-500">دقيقة</span>
          </div>
          <button
            type="button"
            onClick={addCustomStep}
            className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>إضافة</span>
          </button>
        </div>
      )}
    </div>
  );
};
