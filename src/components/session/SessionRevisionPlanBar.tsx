import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Clock,
  ChevronDown,
  ChevronUp,
  Plus,
  Trash2,
  RotateCcw,
  ListChecks,
  Pencil,
  Volume2,
  VolumeX,
  Bell
} from 'lucide-react';
import { audioService } from '../../services/audioService';

export type SessionTabKey = 'activities' | 'studio' | 'roster' | 'recap' | 'calendar' | 'exams' | 'final_revision';

export interface RevisionPlanStep {
  id: string;
  label: string;
  minutes: number;
  targetTab?: SessionTabKey;
}

export interface CustomRevisionPlanOverride {
  title: string;
  items: Array<{
    id: string;
    label: string;
    minutes?: number;
    active?: boolean;
    done?: boolean;
    onClick: () => void;
  }>;
  rightSlot?: React.ReactNode;
}

interface SessionRevisionPlanBarProps {
  groupId: string;
  groupName: string;
  startTime?: string;
  endTime?: string;
  matchedTimeRange?: string;
  activeTab: SessionTabKey;
  onJumpTab: (tab: SessionTabKey) => void;
  customPlanOverride?: CustomRevisionPlanOverride | null;
}

const DEFAULT_STEPS: RevisionPlanStep[] = [
  { id: 'att', label: 'الحضور', minutes: 10, targetTab: 'roster' },
  { id: 'summary', label: 'مراجعة', minutes: 25, targetTab: 'studio' },
  { id: 'practice', label: 'تطبيق', minutes: 25, targetTab: 'activities' },
  { id: 'quiz', label: 'اختبار', minutes: 20, targetTab: 'exams' },
  { id: 'wrap', label: 'تكليف', minutes: 10, targetTab: 'recap' }
];

function getShortStepLabel(rawLabel: string): string {
  const s = (rawLabel || '').trim();
  if (!s) return s;
  if (s.includes('الحضور')) return 'الحضور';
  if (s.includes('مراجعة') || s.includes('الأساسيات')) return 'مراجعة';
  if (s.includes('تطبيق') || s.includes('الواجب')) return 'تطبيق';
  if (s.includes('اختبار') || s.includes('كاهوت')) return 'اختبار';
  if (s.includes('نجوم') || s.includes('تكليف')) return 'تكليف';
  const firstWord = s.split(/\s+/)[0];
  return firstWord || s;
}

// Soft pastel 3D color palettes harmonious in both Light & Dark modes
const STEP_3D_PALETTES = [
  {
    // Sky / Azure
    idle: 'bg-gradient-to-b from-sky-50 to-sky-100/90 dark:from-sky-950/75 dark:to-sky-900/65 border-sky-200 dark:border-sky-700/70 border-b-sky-400/90 dark:border-b-sky-500/80 text-sky-950 dark:text-sky-100 shadow-[0_4px_10px_-2px_rgba(14,165,233,0.18)] dark:shadow-[0_4px_12px_-2px_rgba(14,165,233,0.28)]',
    time: 'text-sky-700 dark:text-sky-300',
    num: 'bg-sky-200/80 dark:bg-sky-800/70 text-sky-900 dark:text-sky-100'
  },
  {
    // Violet / Lavender
    idle: 'bg-gradient-to-b from-violet-50 to-violet-100/90 dark:from-violet-950/75 dark:to-violet-900/65 border-violet-200 dark:border-violet-700/70 border-b-violet-400/90 dark:border-b-violet-500/80 text-violet-950 dark:text-violet-100 shadow-[0_4px_10px_-2px_rgba(139,92,246,0.18)] dark:shadow-[0_4px_12px_-2px_rgba(139,92,246,0.28)]',
    time: 'text-violet-700 dark:text-violet-300',
    num: 'bg-violet-200/80 dark:bg-violet-800/70 text-violet-900 dark:text-violet-100'
  },
  {
    // Indigo / Periwinkle
    idle: 'bg-gradient-to-b from-indigo-50 to-indigo-100/90 dark:from-indigo-950/75 dark:to-indigo-900/65 border-indigo-200 dark:border-indigo-700/70 border-b-indigo-400/90 dark:border-b-indigo-500/80 text-indigo-950 dark:text-indigo-100 shadow-[0_4px_10px_-2px_rgba(99,102,241,0.18)] dark:shadow-[0_4px_12px_-2px_rgba(99,102,241,0.28)]',
    time: 'text-indigo-700 dark:text-indigo-300',
    num: 'bg-indigo-200/80 dark:bg-indigo-800/70 text-indigo-900 dark:text-indigo-100'
  },
  {
    // Rose / Coral Pastel
    idle: 'bg-gradient-to-b from-rose-50 to-rose-100/90 dark:from-rose-950/75 dark:to-rose-900/65 border-rose-200 dark:border-rose-700/70 border-b-rose-400/90 dark:border-b-rose-500/80 text-rose-950 dark:text-rose-100 shadow-[0_4px_10px_-2px_rgba(244,63,94,0.16)] dark:shadow-[0_4px_12px_-2px_rgba(244,63,94,0.28)]',
    time: 'text-rose-700 dark:text-rose-300',
    num: 'bg-rose-200/80 dark:bg-rose-800/70 text-rose-900 dark:text-rose-100'
  },
  {
    // Teal / Mint Pastel
    idle: 'bg-gradient-to-b from-teal-50 to-teal-100/90 dark:from-teal-950/75 dark:to-teal-900/65 border-teal-200 dark:border-teal-700/70 border-b-teal-400/90 dark:border-b-teal-500/80 text-teal-950 dark:text-teal-100 shadow-[0_4px_10px_-2px_rgba(20,184,166,0.18)] dark:shadow-[0_4px_12px_-2px_rgba(20,184,166,0.28)]',
    time: 'text-teal-700 dark:text-teal-300',
    num: 'bg-teal-200/80 dark:bg-teal-800/70 text-teal-900 dark:text-teal-100'
  }
];

function getCairoToday(): string {
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo' }).format(new Date());
  } catch {
    return new Date().toISOString().split('T')[0];
  }
}

function getCurrentMinutesOfDay(): number {
  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Africa/Cairo',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    }).formatToParts(new Date());
    const h = Number(parts.find((p) => p.type === 'hour')?.value ?? '0');
    const m = Number(parts.find((p) => p.type === 'minute')?.value ?? '0');
    if (!Number.isNaN(h) && !Number.isNaN(m)) return h * 60 + m;
  } catch {}
  const d = new Date();
  return d.getHours() * 60 + d.getMinutes();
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

function playStepVoiceAlert(stepLabel: string, durationMinutes?: number, isTest = false) {
  try {
    audioService.unlockAudio();
    audioService.playSessionStartAlert();
  } catch {}

  const message = isTest
    ? `تم تفعيل التنبيه الصوتي لخطوات المراجعة. مثال: حان الآن موعد خطوة ${stepLabel}`
    : durationMinutes
    ? `حان الآن موعد خطوة ${stepLabel}، ومدتها ${durationMinutes} دقيقة`
    : `حان الآن موعد خطوة ${stepLabel}`;

  try {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      setTimeout(() => {
        try {
          window.speechSynthesis.cancel();
          const utter = new SpeechSynthesisUtterance(message);
          utter.lang = 'ar-EG';
          utter.rate = 0.96;
          utter.pitch = 1.0;
          utter.volume = 1.0;
          const voices = window.speechSynthesis.getVoices();
          const arabicVoice =
            voices.find((v) => /ar[-_]EG/i.test(v.lang)) ||
            voices.find((v) => /^ar/i.test(v.lang));
          if (arabicVoice) utter.voice = arabicVoice;
          window.speechSynthesis.speak(utter);
        } catch {}
      }, 420);
    }
  } catch {}
}

export const SessionRevisionPlanBar: React.FC<SessionRevisionPlanBarProps> = ({
  groupId,
  groupName,
  startTime,
  endTime,
  matchedTimeRange,
  activeTab,
  onJumpTab,
  customPlanOverride
}) => {
  const todayKey = useMemo(() => getCairoToday(), []);
  const stepsStorageKey = `nagah_rev_steps_${groupId || 'default'}`;
  const doneStorageKey = `nagah_rev_done_${groupId || 'default'}_${todayKey}`;
  const alertedStorageKey = `nagah_rev_alerted_${groupId || 'default'}_${todayKey}`;
  const visStorageKey = 'nagah_rev_bar_visible';
  const soundStorageKey = 'nagah_rev_sound_enabled';

  const [isVisible, setIsVisible] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(visStorageKey);
      return saved === null ? true : saved === '1';
    } catch {
      return true;
    }
  });

  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(soundStorageKey);
      return saved === null ? true : saved === '1';
    } catch {
      return true;
    }
  });

  const [nowMinutes, setNowMinutes] = useState<number>(() => getCurrentMinutesOfDay());
  const [recentAlertText, setRecentAlertText] = useState<string>('');
  const [flashingStepId, setFlashingStepId] = useState<string | null>(null);
  const alertedSetRef = useRef<Set<string>>(new Set());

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

  // Lightweight local clock tick every 15 seconds (zero network calls)
  useEffect(() => {
    const iv = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      setNowMinutes(getCurrentMinutesOfDay());
    }, 15000);
    return () => clearInterval(iv);
  }, []);

  // Reload group-specific plan, completion & alerted records when switching groups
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

    try {
      const rawAlerted = localStorage.getItem(alertedStorageKey);
      const parsed = rawAlerted ? JSON.parse(rawAlerted) : [];
      alertedSetRef.current = new Set(Array.isArray(parsed) ? parsed : []);
    } catch {
      alertedSetRef.current = new Set();
    }

    setIsEditing(false);
  }, [stepsStorageKey, doneStorageKey, alertedStorageKey]);

  const toggleVisibility = () => {
    setIsVisible((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(visStorageKey, next ? '1' : '0');
      } catch {}
      return next;
    });
  };

  const toggleSound = () => {
    setSoundEnabled((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(soundStorageKey, next ? '1' : '0');
      } catch {}
      if (next) {
        try { audioService.unlockAudio(); } catch {}
      }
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
    alertedSetRef.current = new Set();
    try {
      localStorage.removeItem(doneStorageKey);
      localStorage.removeItem(alertedStorageKey);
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
        fromMin: from,
        toMin: to,
        durationMin: scaledDuration,
        fromText: formatMinutesArabic(from),
        toText: formatMinutesArabic(to)
      };
    });
  }, [steps, startTime, endTime, matchedTimeRange]);

  const activeStep = useMemo(() => {
    return (
      scheduledSteps.find(
        (s) => nowMinutes >= s.fromMin && nowMinutes < s.toMin && !completedIds.includes(s.id)
      ) || null
    );
  }, [scheduledSteps, nowMinutes, completedIds]);

  // Trigger audio chime + Arabic voice announcement + bright glow once per step start
  useEffect(() => {
    if (!activeStep || !soundEnabled) return;
    const alertKey = `${activeStep.id}_${activeStep.fromMin}`;
    if (alertedSetRef.current.has(alertKey)) return;

    alertedSetRef.current.add(alertKey);
    try {
      localStorage.setItem(alertedStorageKey, JSON.stringify(Array.from(alertedSetRef.current)));
    } catch {}

    playStepVoiceAlert(activeStep.label, activeStep.durationMin, false);
    setRecentAlertText(`🔔 حان الآن موعد: ${activeStep.label} (${activeStep.fromText})`);
    setFlashingStepId(activeStep.id);
    const t1 = setTimeout(() => setFlashingStepId(null), 9000);
    const t2 = setTimeout(() => setRecentAlertText(''), 12000);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [activeStep, soundEnabled, alertedStorageKey]);

  const handleTestAlert = () => {
    const sample = activeStep || scheduledSteps[0];
    if (!sample) return;
    playStepVoiceAlert(sample.label, sample.durationMin, true);
    setRecentAlertText(`🔊 اختبار التنبيه الصوتي: ${sample.label}`);
    setFlashingStepId(sample.id);
    setTimeout(() => setFlashingStepId(null), 4500);
    setTimeout(() => setRecentAlertText(''), 6000);
  };

  const doneCount = scheduledSteps.filter((s) => completedIds.includes(s.id)).length;
  const totalCount = scheduledSteps.length;
  const pct = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;

  if (!isVisible) {
    return (
      <div className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-2xl bg-gradient-to-b from-white to-indigo-50/60 dark:from-slate-900 dark:to-slate-900/90 border border-indigo-200/80 dark:border-slate-700 border-b-[3px] border-b-indigo-300/80 dark:border-b-indigo-700/70 shadow-sm">
        <button
          type="button"
          onClick={toggleVisibility}
          className="flex items-center gap-2 text-xs font-black text-slate-800 dark:text-slate-100 hover:text-indigo-600 dark:hover:text-indigo-300 cursor-pointer"
        >
          <ListChecks className="w-4 h-4 text-indigo-500" />
          <span>إظهار خطة عمل المراجعة ({groupName})</span>
          <span className="px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-950/70 text-indigo-800 dark:text-indigo-300 text-[10px] font-black font-mono border border-indigo-200 dark:border-indigo-700/60">
            {doneCount}/{totalCount}
          </span>
          <ChevronDown className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  }

  if (customPlanOverride && activeTab === 'final_revision') {
    return (
      <div className="bg-gradient-to-b from-white via-slate-50/70 to-indigo-50/40 dark:from-slate-900 dark:via-slate-900 dark:to-indigo-950/35 border border-indigo-200/80 dark:border-indigo-800/60 border-b-[3px] border-b-indigo-300/80 rounded-2xl px-2.5 py-1.5 shadow-sm">
        <div className="flex flex-wrap xl:flex-nowrap items-center justify-between gap-2 min-w-0">
          <div className="flex items-center gap-1.5 shrink-0">
            <div className="w-6 h-6 rounded-lg bg-indigo-100 text-indigo-700 border border-indigo-200 flex items-center justify-center shrink-0">
              <ListChecks className="w-3.5 h-3.5" />
            </div>
            <span className="text-[11px] font-black text-slate-900 dark:text-white whitespace-nowrap">
              {customPlanOverride.title}
            </span>
          </div>
          <div className="flex-1 flex items-center gap-1 overflow-x-auto py-0.5 min-w-0">
            {customPlanOverride.items.map((item, idx) => {
              const palette = STEP_3D_PALETTES[idx % STEP_3D_PALETTES.length];
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={item.onClick}
                  className={`px-2.5 py-1 rounded-xl border border-b-2 text-[11px] font-black whitespace-nowrap shrink-0 flex items-center gap-1 cursor-pointer transition-all ${
                    item.active
                      ? 'bg-indigo-600 text-white border-indigo-700 shadow-xs'
                      : item.done
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                      : `${palette.idle}`
                  }`}
                >
                  <span>{item.label}</span>
                  {item.minutes ? (
                    <span className={`text-[9.5px] font-mono opacity-80 ${item.active ? 'text-white/90' : ''}`}>
                      {item.minutes}د
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
          {customPlanOverride.rightSlot && (
            <div className="flex items-center gap-1.5 shrink-0">{customPlanOverride.rightSlot}</div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gradient-to-b from-white via-slate-50/60 to-indigo-50/40 dark:from-slate-900 dark:via-slate-900 dark:to-indigo-950/35 border border-indigo-200/80 dark:border-indigo-800/60 border-b-[3px] border-b-indigo-300/80 dark:border-b-indigo-700/70 rounded-2xl px-2.5 py-1.5 shadow-[0_4px_12px_-4px_rgba(79,70,229,0.12)] dark:shadow-[0_6px_16px_-4px_rgba(15,23,42,0.5)]">
      {/* Single Fluid Horizontal Row (Laptop & Desktop — zero horizontal scroll) */}
      <div className="flex flex-col xl:flex-row xl:items-center gap-1.5 min-w-0">
        {/* Right: Title + Slim Progress Bar */}
        <div className="flex items-center justify-between xl:justify-start gap-1.5 shrink-0 min-w-0">
          <div className="flex items-center gap-1.5 min-w-0">
            <div className="w-6 h-6 rounded-lg bg-gradient-to-b from-indigo-100 to-indigo-200/90 dark:from-indigo-900/80 dark:to-indigo-950 border border-indigo-300 dark:border-indigo-600/70 border-b-2 text-indigo-700 dark:text-indigo-300 flex items-center justify-center shrink-0">
              <ListChecks className="w-3.5 h-3.5" />
            </div>
            <span className="text-[11px] font-black text-slate-900 dark:text-white whitespace-nowrap truncate max-w-[115px] 2xl:max-w-[160px]" title={`خطة المراجعة: ${groupName}`}>
              {groupName}
            </span>
            <span className="text-[10px] font-black font-mono px-1.5 py-0.5 rounded-full bg-emerald-100/90 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700/60 shrink-0 tabular-nums">
              {doneCount}/{totalCount}
            </span>
            <div className="hidden 2xl:block w-12 h-1.5 bg-slate-200/80 dark:bg-slate-800 rounded-full overflow-hidden shrink-0">
              <div
                className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full transition-all duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>
            {recentAlertText && (
              <span className="px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-500/20 text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-500/60 text-[10px] font-black animate-pulse whitespace-nowrap truncate max-w-[160px]">
                {recentAlertText}
              </span>
            )}
          </div>

          {/* Mobile & Tablet Controls */}
          <div className="flex xl:hidden items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={toggleSound}
              className={`px-2 py-1 rounded-lg text-[10px] font-black flex items-center gap-1 cursor-pointer border border-b-2 transition-all ${
                soundEnabled
                  ? 'bg-gradient-to-b from-amber-50 to-amber-100 dark:from-amber-950/70 dark:to-amber-900/60 text-amber-900 dark:text-amber-200 border-amber-300 dark:border-amber-600/70 border-b-amber-400'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-300 dark:border-slate-700'
              }`}
              title={soundEnabled ? 'التنبيه الصوتي مُفعّل' : 'التنبيه الصوتي متوقف'}
            >
              {soundEnabled ? <Volume2 className="w-3 h-3" /> : <VolumeX className="w-3 h-3" />}
              <span className="hidden sm:inline">{soundEnabled ? 'صوت' : 'صامت'}</span>
            </button>
            <button
              type="button"
              onClick={handleTestAlert}
              className="p-1 rounded-lg bg-sky-50 dark:bg-sky-950/70 text-sky-800 dark:text-sky-200 border border-sky-200 dark:border-sky-700/70 border-b-2 border-b-sky-400/80 cursor-pointer"
              title="تجربة التنبيه"
            >
              <Bell className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={() => setIsEditing((p) => !p)}
              className="p-1 rounded-lg bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 border-b-2 cursor-pointer"
              title="تعديل"
            >
              <Pencil className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={resetPlan}
              className="p-1 rounded-lg bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 border-b-2 cursor-pointer"
              title="استعادة"
            >
              <RotateCcw className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={toggleVisibility}
              className="px-1.5 py-1 rounded-lg text-[10px] font-bold bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 border-b-2 flex items-center gap-0.5 cursor-pointer"
              title="إخفاء الخطة"
            >
              <ChevronUp className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Center: Fluid Single-Word Step Chips WITH Inline Time (No Horizontal Scroll on Desktop/Laptop) */}
        <div className="flex-1 grid grid-cols-2 sm:grid-cols-3 lg:flex lg:flex-nowrap items-center gap-1 min-w-0 py-0.5">
          {scheduledSteps.map((step, index) => {
            const isDone = completedIds.includes(step.id);
            const isActiveNow = activeStep?.id === step.id;
            const isFlashing = flashingStepId === step.id;
            const isCurrentTab = step.targetTab === activeTab;
            const minsLeft = isActiveNow ? Math.max(1, step.toMin - nowMinutes) : 0;
            const palette = STEP_3D_PALETTES[index % STEP_3D_PALETTES.length];
            const shortLabel = getShortStepLabel(step.label);

            const cardToneClass = isDone
              ? 'bg-gradient-to-b from-emerald-50 to-emerald-100/95 dark:from-emerald-950/75 dark:to-emerald-900/65 border-emerald-300 dark:border-emerald-700/70 border-b-emerald-500/90 text-emerald-950 dark:text-emerald-100'
              : isActiveNow || isFlashing
              ? 'bg-gradient-to-b from-amber-50 via-yellow-50 to-amber-100 dark:from-amber-900/80 dark:to-orange-950/80 border-amber-400 border-b-amber-600 text-amber-950 dark:text-amber-50 ring-1 ring-amber-400/90'
              : `${palette.idle} ${isCurrentTab ? 'ring-1 ring-indigo-400/80' : ''}`;

            return (
              <div
                key={step.id}
                title={`${step.label} (${step.fromText} - ${step.toText})${isActiveNow && minsLeft > 0 ? ` • متبقي ${minsLeft} د` : ''}`}
                className={`relative flex-1 min-w-0 flex items-center justify-between gap-1 px-1.5 xl:px-2 py-1 rounded-xl border border-b-[2px] transition-all ${cardToneClass}`}
              >
                <div className="flex items-center gap-1 min-w-0">
                  <button
                    type="button"
                    onClick={() => toggleDone(step.id)}
                    aria-label={isDone ? 'إلغاء الإنجاز' : 'تحديد كمُنجَز'}
                    className={`w-3.5 h-3.5 rounded-[5px] border flex items-center justify-center shrink-0 transition-all cursor-pointer ${
                      isDone
                        ? 'bg-emerald-600 border-emerald-700 text-white'
                        : isActiveNow
                        ? 'bg-white dark:bg-slate-900 border-amber-500'
                        : 'bg-white/95 dark:bg-slate-900/90 border-slate-300 dark:border-slate-600 hover:border-indigo-500'
                    }`}
                  >
                    {isDone && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (step.targetTab) onJumpTab(step.targetTab);
                    }}
                    className={`text-right flex items-center gap-1 leading-none min-w-0 ${!step.targetTab ? 'cursor-default' : 'cursor-pointer'}`}
                  >
                    <span className={`w-3.5 h-3.5 rounded text-[9px] font-black inline-flex items-center justify-center shrink-0 ${
                      isDone
                        ? 'bg-emerald-200/90 dark:bg-emerald-800/80 text-emerald-950 dark:text-emerald-100'
                        : isActiveNow
                        ? 'bg-amber-400 text-slate-950'
                        : palette.num
                    }`}>
                      {index + 1}
                    </span>
                    <span className={`text-[10.5px] font-black whitespace-nowrap truncate ${isDone ? 'line-through opacity-75' : ''}`}>
                      {shortLabel}
                    </span>
                  </button>
                </div>

                {/* Inline Start Time Next to the Word */}
                <div className="flex items-center gap-0.5 shrink-0">
                  <span className={`text-[9.5px] font-mono font-bold tabular-nums whitespace-nowrap opacity-90 ${palette.time}`}>
                    {step.fromText}
                  </span>
                  {isActiveNow && minsLeft > 0 && (
                    <span className="text-[8.5px] font-mono font-black px-1 py-0.5 rounded bg-amber-500 text-slate-950 shrink-0 leading-none">
                      {minsLeft}د
                    </span>
                  )}
                  {isEditing && (
                    <button
                      type="button"
                      onClick={() => removeStep(step.id)}
                      className="p-0.5 text-rose-600 hover:bg-rose-200/70 dark:hover:bg-rose-950/70 rounded cursor-pointer shrink-0"
                      title="حذف الخطوة"
                    >
                      <Trash2 className="w-2.5 h-2.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Left: Compact Inline Controls (Desktop) */}
        <div className="hidden xl:flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={toggleSound}
            className={`h-7 px-1.5 2xl:px-2 rounded-lg text-[10.5px] font-black flex items-center gap-1 cursor-pointer border border-b-2 transition-all active:translate-y-[1px] whitespace-nowrap ${
              soundEnabled
                ? 'bg-gradient-to-b from-amber-50 to-amber-100 dark:from-amber-950/70 dark:to-amber-900/60 text-amber-900 dark:text-amber-200 border-amber-300 dark:border-amber-600/70 border-b-amber-400 dark:border-b-amber-500'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-300 dark:border-slate-700 border-b-slate-400'
            }`}
            title={soundEnabled ? 'التنبيه الصوتي مُفعّل' : 'التنبيه الصوتي متوقف'}
          >
            {soundEnabled ? <Volume2 className="w-3 h-3" /> : <VolumeX className="w-3 h-3" />}
            <span className="hidden 2xl:inline">{soundEnabled ? 'صوت مُفعّل' : 'صامت'}</span>
          </button>

          <button
            type="button"
            onClick={handleTestAlert}
            className="h-7 px-1.5 2xl:px-2 rounded-lg text-[10.5px] font-bold bg-gradient-to-b from-sky-50 to-sky-100 dark:from-sky-950/70 dark:to-sky-900/60 text-sky-800 dark:text-sky-200 border border-sky-200 dark:border-sky-700/70 border-b-2 border-b-sky-400/80 active:translate-y-[1px] transition-all flex items-center gap-1 cursor-pointer whitespace-nowrap"
            title="تجربة صوت وإضاءة التنبيه الآن"
          >
            <Bell className="w-3 h-3" />
            <span className="hidden 2xl:inline">تجربة</span>
          </button>

          <button
            type="button"
            onClick={() => setIsEditing((p) => !p)}
            className="h-7 px-1.5 2xl:px-2 rounded-lg text-[10.5px] font-bold bg-gradient-to-b from-white to-slate-100 dark:from-slate-800 dark:to-slate-900 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 border-b-2 border-b-slate-300 dark:border-b-slate-600 active:translate-y-[1px] transition-all flex items-center gap-1 cursor-pointer whitespace-nowrap"
            title="تعديل خطوات الخطة"
          >
            <Pencil className="w-3 h-3" />
            <span className="hidden 2xl:inline">تعديل</span>
          </button>
          <button
            type="button"
            onClick={resetPlan}
            className="h-7 w-7 rounded-lg text-[10.5px] font-bold bg-gradient-to-b from-white to-slate-100 dark:from-slate-800 dark:to-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 border-b-2 border-b-slate-300 dark:border-b-slate-600 active:translate-y-[1px] transition-all flex items-center justify-center cursor-pointer"
            title="استعادة الخطة الافتراضية"
          >
            <RotateCcw className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={toggleVisibility}
            className="h-7 px-1.5 rounded-lg text-[10.5px] font-bold bg-gradient-to-b from-white to-slate-100 dark:from-slate-800 dark:to-slate-900 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 border-b-2 border-b-slate-300 dark:border-b-slate-600 active:translate-y-[1px] transition-all flex items-center gap-0.5 cursor-pointer whitespace-nowrap"
            title="إخفاء خطة المراجعة"
          >
            <ChevronUp className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Optional Inline Add-Step Editor */}
      {isEditing && (
        <div className="pt-2 border-t border-indigo-200/60 dark:border-slate-700/70 flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={newStepLabel}
            onChange={(e) => setNewStepLabel(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') addCustomStep();
            }}
            placeholder="أضف خطوة جديدة للمراجعة (مثال: حل أسئلة الوحدة الثانية)..."
            className="flex-1 min-w-[180px] bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500 shadow-inner"
          />
          <div className="flex items-center gap-1">
            <input
              type="number"
              min={5}
              max={180}
              value={newStepMinutes}
              onChange={(e) => setNewStepMinutes(Number(e.target.value))}
              className="w-16 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-2 py-1.5 text-xs font-mono font-bold text-center text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500 shadow-inner"
            />
            <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">دقيقة</span>
          </div>
          <button
            type="button"
            onClick={addCustomStep}
            className="px-3.5 py-1.5 rounded-xl bg-gradient-to-b from-indigo-500 to-indigo-600 hover:from-indigo-400 hover:to-indigo-500 text-white text-xs font-black border border-indigo-700 border-b-[3px] border-b-indigo-800 active:translate-y-[1px] flex items-center gap-1 cursor-pointer shadow-sm"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>إضافة</span>
          </button>
        </div>
      )}
    </div>
  );
};
