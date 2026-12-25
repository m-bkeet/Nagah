import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Calendar, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';

interface ArabicDatePickerPopoverProps {
  value: string; // YYYY-MM-DD
  onChange: (nextDate: string) => void;
  formatLabel: (isoDate: string) => string;
  className?: string;
}

const ARABIC_MONTHS = [
  'يناير',
  'فبراير',
  'مارس',
  'أبريل',
  'مايو',
  'يونيو',
  'يوليو',
  'أغسطس',
  'سبتمبر',
  'أكتوبر',
  'نوفمبر',
  'ديسمبر'
];

const ARABIC_WEEKDAYS = ['س', 'ح', 'ن', 'ث', 'ر', 'خ', 'ج']; // Sat -> Fri

function toIsoDate(year: number, monthIdx: number, day: number): string {
  const m = String(monthIdx + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
}

function getTodayIso(): string {
  const d = new Date();
  return toIsoDate(d.getFullYear(), d.getMonth(), d.getDate());
}

function parseIso(iso: string): { year: number; month: number; day: number } {
  const match = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (match) {
    return {
      year: Number(match[1]),
      month: Math.max(0, Math.min(11, Number(match[2]) - 1)),
      day: Math.max(1, Math.min(31, Number(match[3])))
    };
  }
  const now = new Date();
  return { year: now.getFullYear(), month: now.getMonth(), day: now.getDate() };
}

export const ArabicDatePickerPopover: React.FC<ArabicDatePickerPopoverProps> = ({
  value,
  onChange,
  formatLabel,
  className = ''
}) => {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const parsedValue = useMemo(() => parseIso(value), [value]);
  const [viewYear, setViewYear] = useState(parsedValue.year);
  const [viewMonth, setViewMonth] = useState(parsedValue.month);
  const todayIso = useMemo(() => getTodayIso(), []);

  useEffect(() => {
    if (open) {
      setViewYear(parsedValue.year);
      setViewMonth(parsedValue.month);
    }
  }, [open, parsedValue.year, parsedValue.month]);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  const calendarCells = useMemo(() => {
    const firstOfMonth = new Date(viewYear, viewMonth, 1);
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    // Map JS getDay() (0=Sun..6=Sat) to Saturday-start column index (0=Sat..6=Fri)
    const startOffset = (firstOfMonth.getDay() + 1) % 7;
    const cells: Array<{ day: number | null; iso: string | null }> = [];
    for (let i = 0; i < startOffset; i++) {
      cells.push({ day: null, iso: null });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({ day: d, iso: toIsoDate(viewYear, viewMonth, d) });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const selectDate = (iso: string) => {
    onChange(iso);
    setOpen(false);
  };

  return (
    <div ref={rootRef} className={`relative inline-flex shrink-0 ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        className="h-8 inline-flex items-center justify-center gap-1.5 px-2.5 bg-gradient-to-b from-indigo-50/95 to-indigo-100/80 dark:from-indigo-950/75 dark:to-indigo-900/60 hover:from-indigo-100 hover:to-indigo-200/75 text-indigo-950 dark:text-indigo-100 border border-indigo-200/90 dark:border-indigo-700/70 border-b-2 border-b-indigo-300 dark:border-b-indigo-600 rounded-xl text-[10.5px] xl:text-[11px] font-black shadow-2xs cursor-pointer transition-all whitespace-nowrap"
        title="اضغط لفتح النتيجة واختيار أي تاريخ حالي أو سابق"
        aria-expanded={open}
      >
        <Calendar className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
        <span className="whitespace-nowrap">{formatLabel(value)}</span>
        <ChevronDown className={`w-3.5 h-3.5 text-indigo-500 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div
          className="absolute top-full mt-2 left-1/2 -translate-x-1/2 z-[100020] w-[264px] bg-white dark:bg-slate-900 border border-indigo-200 dark:border-slate-700 rounded-2xl shadow-2xl p-3 space-y-2.5 text-right"
          dir="rtl"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Month Navigation */}
          <div className="flex items-center justify-between gap-1">
            <button
              type="button"
              onClick={goPrevMonth}
              className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-indigo-100 dark:bg-slate-800 dark:hover:bg-indigo-900/60 text-slate-700 dark:text-slate-200 flex items-center justify-center cursor-pointer"
              title="الشهر السابق"
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            <div className="text-xs font-black text-slate-900 dark:text-white whitespace-nowrap">
              {ARABIC_MONTHS[viewMonth]} {viewYear}
            </div>

            <button
              type="button"
              onClick={goNextMonth}
              className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-indigo-100 dark:bg-slate-800 dark:hover:bg-indigo-900/60 text-slate-700 dark:text-slate-200 flex items-center justify-center cursor-pointer"
              title="الشهر التالي"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>

          {/* Weekday Labels */}
          <div className="grid grid-cols-7 gap-1 text-center">
            {ARABIC_WEEKDAYS.map((wd) => (
              <span key={wd} className="text-[10px] font-black text-slate-400 dark:text-slate-500 py-0.5">
                {wd}
              </span>
            ))}
          </div>

          {/* Day Cells */}
          <div className="grid grid-cols-7 gap-1 text-center">
            {calendarCells.map((cell, idx) => {
              if (!cell.day || !cell.iso) {
                return <div key={`empty-${idx}`} className="h-7" />;
              }
              const isSelected = cell.iso === value;
              const isToday = cell.iso === todayIso;
              return (
                <button
                  key={cell.iso}
                  type="button"
                  onClick={() => selectDate(cell.iso!)}
                  className={`h-7 rounded-lg text-[11px] font-bold transition-all cursor-pointer tabular-nums ${
                    isSelected
                      ? 'bg-indigo-600 text-white shadow-sm font-black'
                      : isToday
                      ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700 font-black'
                      : 'text-slate-700 dark:text-slate-200 hover:bg-indigo-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {cell.day}
                </button>
              );
            })}
          </div>

          {/* Quick Actions */}
          <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => selectDate(todayIso)}
              className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-700/60 text-[11px] font-black cursor-pointer"
            >
              اليوم
            </button>
            <button
              type="button"
              onClick={() => {
                const prev = parseIso(value);
                const d = new Date(prev.year, prev.month, prev.day - 1);
                selectDate(toIsoDate(d.getFullYear(), d.getMonth(), d.getDate()));
              }}
              className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-[11px] font-bold cursor-pointer"
            >
              اليوم السابق
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="px-2 py-1 rounded-lg text-slate-500 hover:text-slate-800 dark:hover:text-white text-[11px] font-bold cursor-pointer"
            >
              إغلاق
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
