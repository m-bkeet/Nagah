import React from 'react';
import { Clock } from 'lucide-react';

export interface StudentDailyQuotaInfo {
  date?: string;
  dailyMinutesBudget: number;
  minutesUsed: number;
  remainingMinutes: number;
  dailyWriteLimit?: number;
  writesUsed?: number;
  remainingWrites?: number;
}

interface StudentDailyQuotaStripProps {
  quota: StudentDailyQuotaInfo | null | undefined;
  className?: string;
}

export const StudentDailyQuotaStrip: React.FC<StudentDailyQuotaStripProps> = ({
  quota,
  className = ''
}) => {
  if (!quota || !Number.isFinite(quota.dailyMinutesBudget)) return null;

  const budget = Math.max(1, Number(quota.dailyMinutesBudget) || 120);
  const remaining = Math.max(0, Math.min(budget, Number(quota.remainingMinutes ?? budget)));
  const remainingRatio = Math.max(0, Math.min(100, Math.round((remaining / budget) * 100)));

  const toneClasses =
    remaining <= 15
      ? {
          shell:
            'bg-amber-50/90 dark:bg-amber-950/35 border-amber-200/90 dark:border-amber-700/40 text-amber-900 dark:text-amber-100',
          icon: 'text-amber-600 dark:text-amber-400',
          track: 'bg-amber-200/70 dark:bg-amber-900/50',
          fill: 'bg-amber-500'
        }
      : remaining <= 45
      ? {
          shell:
            'bg-sky-50/90 dark:bg-sky-950/35 border-sky-200/90 dark:border-sky-700/40 text-sky-900 dark:text-sky-100',
          icon: 'text-sky-600 dark:text-sky-400',
          track: 'bg-sky-200/70 dark:bg-sky-900/50',
          fill: 'bg-sky-500'
        }
      : {
          shell:
            'bg-emerald-50/85 dark:bg-emerald-950/30 border-emerald-200/80 dark:border-emerald-800/40 text-emerald-900 dark:text-emerald-100',
          icon: 'text-emerald-600 dark:text-emerald-400',
          track: 'bg-emerald-200/70 dark:bg-emerald-900/50',
          fill: 'bg-emerald-500'
        };

  return (
    <div
      dir="rtl"
      className={`w-full rounded-xl border px-3 py-1.5 flex items-center justify-between gap-3 text-[11px] font-bold shadow-2xs ${toneClasses.shell} ${className}`}
    >
      <div className="flex items-center gap-2 min-w-0">
        <Clock className={`w-3.5 h-3.5 shrink-0 ${toneClasses.icon}`} />
        <span className="truncate tabular-nums">
          {remaining > 0 ? (
            <>
              قدامك <span className="font-black">{remaining}</span> دقيقة من رصيد جلستك اليومية ({quota.minutesUsed}/{budget})
            </>
          ) : (
            <>وصلت للحد اليومي المريح ({budget} دقيقة) — استمر في المراجعة بهدوء</>
          )}
        </span>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <div
          className={`w-20 sm:w-28 h-1.5 rounded-full overflow-hidden ${toneClasses.track}`}
          aria-hidden="true"
        >
          <div
            className={`h-full rounded-full transition-all duration-500 ${toneClasses.fill}`}
            style={{ width: `${remainingRatio}%` }}
          />
        </div>
        <span className="text-[10px] font-black tabular-nums opacity-80">{remainingRatio}%</span>
      </div>
    </div>
  );
};
