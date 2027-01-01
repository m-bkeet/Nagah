import React, { useState, useEffect } from 'react';
import {
  Clock,
  MapPin,
  Calendar,
  Users,
  Video,
  Sparkles,
  PartyPopper,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { Group, Course, Trainer, Trainee } from '../../types';
import { sessionEventsService } from '../../services/sessionEventsService';
import { SessionCelebrationOverlay } from '../SessionCelebrationOverlay';
import { audioService } from '../../services/audioService';
import { formatTimeAMPM } from '../../utils/timeFormat';

interface NextLectureCardProps {
  trainer: Trainer;
  groups: Group[];
  courses: Course[];
  trainees?: Trainee[];
  onStartLive: (group: Group) => void;
  compact?: boolean;
}

export const NextLectureCard: React.FC<NextLectureCardProps> = ({
  trainer,
  groups,
  courses,
  trainees = [],
  onStartLive,
  compact = false
}) => {
  const [nextGroup, setNextGroup] = useState<Group | null>(null);
  const [shortCountdown, setShortCountdown] = useState<string>('');
  const [countdownStr, setCountdownStr] = useState<string>('');
  const [isHappeningNow, setIsHappeningNow] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isEndingSession, setIsEndingSession] = useState(false);

  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [showCelebrationOverlay, setShowCelebrationOverlay] = useState(false);
  const [starWinner, setStarWinner] = useState<{ name: string; points: number } | undefined>(undefined);

  useEffect(() => {
    if (!groups || groups.length === 0) {
      setNextGroup(null);
      return;
    }

    const updateCountdown = () => {
      const daysMap: Record<string, number> = {
        'الأحد': 0, 'الاحد': 0,
        'الإثنين': 1, 'الاثنين': 1,
        'الثلاثاء': 2,
        'الأربعاء': 3, 'الاربعاء': 3,
        'الخميس': 4,
        'الجمعة': 5, 'الجمعه': 5,
        'السبت': 6
      };

      const now = new Date();
      const currentDay = now.getDay();
      const currentTimeVal = now.getHours() * 60 + now.getMinutes();

      let closestGroup: Group | null = null;
      let minDiffMinutes = Infinity;
      let happening = false;

      groups.forEach(g => {
        const gDays = Array.isArray(g.days) ? g.days : (Array.isArray(g.scheduleDays) ? g.scheduleDays : ['السبت']);
        let startH = 16;
        let startM = 0;

        if (g.startTime) {
          const [h, m] = g.startTime.split(':').map(Number);
          startH = h || 16;
          startM = m || 0;
        } else if (g.timeSlot) {
          const match = g.timeSlot.match(/(\d+):?(\d*)/);
          if (match) {
            startH = Number(match[1]) || 16;
            if (g.timeSlot.includes('م') && startH < 12) startH += 12;
          }
        }

        const slotStartMinutes = startH * 60 + startM;
        const slotEndMinutes = slotStartMinutes + 120;

        gDays.forEach(dayName => {
          const targetDay = daysMap[dayName.trim()];
          if (targetDay !== undefined) {
            const dayDiff = (targetDay - currentDay + 7) % 7;
            let diffMinutes = dayDiff * 24 * 60 + (slotStartMinutes - currentTimeVal);

            if (dayDiff === 0 && currentTimeVal >= slotStartMinutes && currentTimeVal <= slotEndMinutes) {
              happening = true;
              closestGroup = g;
              minDiffMinutes = 0;
            } else {
              if (diffMinutes < 0) diffMinutes += 7 * 24 * 60;
              if (diffMinutes < minDiffMinutes) {
                minDiffMinutes = diffMinutes;
                closestGroup = g;
              }
            }
          }
        });
      });

      setNextGroup(closestGroup || groups[0]);
      setIsHappeningNow(happening);

      if (happening) {
        setShortCountdown('جارية الآن');
        setCountdownStr('المحاضرة جارية الآن بالمعمل');
      } else if (minDiffMinutes < Infinity) {
        const hours = Math.floor(minDiffMinutes / 60);
        const days = Math.floor(hours / 24);
        const remHours = hours % 24;
        const mins = minDiffMinutes % 60;

        if (days > 0) {
          setShortCountdown(`متبقي ${days}ي ${remHours}س`);
          setCountdownStr(`متبقي ${days} يوم و ${remHours} ساعة`);
        } else if (hours > 0) {
          setShortCountdown(`متبقي ${hours}س ${mins}د`);
          setCountdownStr(`متبقي ${hours} ساعة و ${mins} دقيقة`);
        } else {
          setShortCountdown(`متبقي ${mins}د`);
          setCountdownStr(`متبقي ${mins} دقيقة`);
        }
      } else {
        setShortCountdown('الجدول');
        setCountdownStr('وفقاً للجدول الأسبوعي');
      }
    };

    updateCountdown();
    const timer = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      updateCountdown();
    }, 60000);
    return () => clearInterval(timer);
  }, [groups]);

  const loadStarWinner = (groupId: string) => {
    try {
      const groupTrainees = (trainees || []).filter(t => t.groupId === groupId);
      if (groupTrainees.length > 0) {
        const sorted = [...groupTrainees].sort(
          (a, b) => (b.points || b.totalPoints || 0) - (a.points || a.totalPoints || 0)
        );
        const top = sorted[0];
        setStarWinner({
          name: top.fullName || (top as any).name || 'طالب متميز',
          points: top.points || top.totalPoints || 0
        });
      }
    } catch {}
  };

  const handleOpenConfirm = () => {
    if (!nextGroup) return;
    audioService.stopAll();
    loadStarWinner(nextGroup.id);
    setShowConfirmModal(true);
  };

  const handleConfirmEndSession = async () => {
    if (!nextGroup) return;
    audioService.stopAll();
    setIsEndingSession(true);
    setShowConfirmModal(false);

    const sessionId = `session_${nextGroup.id}_${new Date().toISOString().split('T')[0]}`;
    const course = courses.find(c => c.id === nextGroup.courseId);

    await sessionEventsService.dispatchSessionEvent({
      sessionId,
      groupId: nextGroup.id,
      groupName: nextGroup.name,
      courseId: nextGroup.courseId,
      courseName: course?.name || 'الدورة التدريبية',
      trainerId: trainer.id,
      trainerName: trainer.name,
      eventType: 'SESSION_CELEBRATION',
      starWinnerName: starWinner?.name,
      starWinnerPoints: starWinner?.points
    });

    setIsEndingSession(false);
    setShowCelebrationOverlay(true);
  };

  if (!nextGroup) return null;

  const course = courses.find(c => c.id === nextGroup.courseId);
  const locationName = nextGroup.hallName || nextGroup.roomName || 'قاعة 1';
  const daysStr = (nextGroup.days || nextGroup.scheduleDays || ['السبت', 'الثلاثاء']).join(' - ');
  const timeStr = nextGroup.timeSlot
    ? nextGroup.timeSlot
    : `${formatTimeAMPM(nextGroup.startTime || '16:00')} - ${formatTimeAMPM(nextGroup.endTime || '18:00')}`;

  if (compact) {
    return (
      <>
        <div
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl sm:rounded-2xl border shrink-0 max-w-full ${
            isHappeningNow
              ? 'bg-rose-50/90 dark:bg-rose-500/15 border-rose-200 dark:border-rose-500/35'
              : 'bg-amber-50/85 dark:bg-amber-500/10 border-amber-200/90 dark:border-amber-500/30'
          }`}
          title={`${countdownStr} • ${nextGroup.name} • ${locationName} (${daysStr} ${timeStr})`}
        >
          <Clock
            className={`w-3.5 h-3.5 shrink-0 ${
              isHappeningNow ? 'text-rose-600 dark:text-rose-400' : 'text-amber-600 dark:text-amber-400'
            }`}
          />
          <div className="min-w-0 leading-tight text-right">
            <div
              className={`text-[10.5px] font-black tabular-nums whitespace-nowrap ${
                isHappeningNow ? 'text-rose-700 dark:text-rose-300' : 'text-amber-800 dark:text-amber-300'
              }`}
            >
              {shortCountdown}
            </div>
            <div className="text-[9.5px] font-bold text-slate-600 dark:text-slate-300 truncate max-w-[115px]">
              {nextGroup.name}
            </div>
          </div>
          <div className="flex items-center gap-1 shrink-0 mr-0.5">
            <button
              type="button"
              onClick={() => onStartLive(nextGroup)}
              title={`بث مباشر: ${nextGroup.name}`}
              className="w-6 h-6 rounded-lg bg-white/90 hover:bg-rose-50 dark:bg-slate-800 dark:hover:bg-rose-950/50 border border-slate-200/80 dark:border-slate-700 text-rose-600 dark:text-rose-400 flex items-center justify-center cursor-pointer transition-colors"
            >
              <Video className="w-3 h-3" />
            </button>
            <button
              id="btn-end-session-celebrate"
              type="button"
              onClick={handleOpenConfirm}
              disabled={isEndingSession}
              title="إنهاء الحصة والاحتفال"
              className="w-6 h-6 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white flex items-center justify-center cursor-pointer disabled:opacity-60 transition-colors"
            >
              <PartyPopper className="w-3 h-3" />
            </button>
          </div>
        </div>
        {showConfirmModal && (
          <div className="fixed inset-0 z-[99995] flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm" dir="rtl">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-3xl max-w-sm w-full p-5 shadow-2xl space-y-4 text-center">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-emerald-100 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                <PartyPopper className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-black text-slate-900 dark:text-white">إنهاء الحصة والاحتفال؟</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">{nextGroup.name} • {locationName}</p>
              </div>
              <div className="flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowConfirmModal(false)}
                  className="flex-1 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="button"
                  onClick={handleConfirmEndSession}
                  disabled={isEndingSession}
                  className="flex-1 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black cursor-pointer disabled:opacity-60"
                >
                  {isEndingSession ? 'جاري...' : 'تأكيد الإنهاء'}
                </button>
              </div>
            </div>
          </div>
        )}
        <SessionCelebrationOverlay
          isOpen={showCelebrationOverlay}
          onClose={() => {
            audioService.stopAll();
            setShowCelebrationOverlay(false);
          }}
          sessionTitle={`محاضرة ${nextGroup.name}`}
          groupName={nextGroup.name}
          courseName={course?.name || 'الدورة التدريبية'}
          starWinnerName={starWinner?.name}
          starWinnerPoints={starWinner?.points}
        />
      </>
    );
  }

  return (
    <>
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden transition-colors">
        {/* Compact single-row strip */}
        <div className="flex items-center justify-between gap-2 px-3 py-2 sm:px-4 sm:py-2.5">
          <button
            type="button"
            onClick={() => setIsExpanded(prev => !prev)}
            className="flex items-center gap-2.5 min-w-0 flex-1 text-right cursor-pointer group"
            title="اضغط لعرض تفاصيل المحاضرة القادمة"
          >
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
              isHappeningNow
                ? 'bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-500/30'
                : 'bg-amber-50 dark:bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-500/30'
            }`}>
              <Clock className="w-4 h-4" />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className={`text-xs font-black tabular-nums whitespace-nowrap shrink-0 ${
                  isHappeningNow ? 'text-rose-600 dark:text-rose-400' : 'text-amber-700 dark:text-amber-300'
                }`}>
                  {shortCountdown}
                </span>
                <span className="text-slate-300 dark:text-slate-700 text-xs" aria-hidden="true">·</span>
                <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                  {nextGroup.name}
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                <span className="truncate">{locationName}</span>
                <span aria-hidden="true">·</span>
                <span className="hidden sm:inline truncate">{daysStr} ({timeStr})</span>
                <span className="sm:hidden truncate">{timeStr}</span>
              </div>
            </div>

            <span className="p-1 rounded-lg text-slate-400 group-hover:text-slate-700 dark:group-hover:text-slate-200 shrink-0">
              {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </span>
          </button>

          {/* Compact inline action buttons */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onStartLive(nextGroup)}
              title="بدء بث المحاضرة مباشر"
              className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Video className="w-3.5 h-3.5 text-rose-500" />
              <span className="hidden sm:inline">بث</span>
            </button>
            <button
              id="btn-end-session-celebrate"
              type="button"
              onClick={handleOpenConfirm}
              disabled={isEndingSession}
              title="إنهاء الحصة والاحتفال"
              className="px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
            >
              <PartyPopper className="w-3.5 h-3.5" />
              <span>إنهاء</span>
            </button>
          </div>
        </div>

        {/* Expandable details drawer */}
        {isExpanded && (
          <div className="border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 px-3.5 py-3 sm:px-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                <span>{countdownStr}</span>
                {course && (
                  <>
                    <span className="text-slate-300 dark:text-slate-700">·</span>
                    <span className="text-indigo-600 dark:text-indigo-400 font-semibold">{course.name}</span>
                  </>
                )}
              </div>
              {nextGroup.grade && (
                <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">{nextGroup.grade}</span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs text-slate-700 dark:text-slate-300">
              <div className="flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                <span className="truncate">{locationName}</span>
              </div>
              <div className="flex items-center gap-2">
                <Calendar className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                <span className="truncate">{daysStr} ({timeStr})</span>
              </div>
              <div className="flex items-center gap-2">
                <Users className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                <span>الحد الأقصى {nextGroup.maxCapacity || 25} طالب</span>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => onStartLive(nextGroup)}
                className="flex-1 py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                <Video className="w-3.5 h-3.5 text-rose-400" />
                <span>بدء بث المحاضرة مباشر</span>
              </button>
              <button
                type="button"
                onClick={handleOpenConfirm}
                disabled={isEndingSession}
                className="flex-1 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors disabled:opacity-60"
              >
                <PartyPopper className="w-3.5 h-3.5" />
                <span>{isEndingSession ? 'جاري الإنهاء...' : 'إنهاء الحصة والاحتفال'}</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Confirmation Dialog Modal */}
      {showConfirmModal && (
        <div className="fixed inset-0 z-[99995] flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm" dir="rtl">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 max-w-sm w-full text-center space-y-3.5 shadow-2xl">
            <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto">
              <PartyPopper className="w-6 h-6" />
            </div>
            <h3 className="text-base font-black text-slate-900 dark:text-white">
              إنهاء المحاضرة والاحتفال
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              سيتم إرسال نتيجة الحصة والاحتفال مباشرة للطلاب وأولياء الأمور ونشرها على النجاح بوك.
            </p>

            {starWinner && (
              <div className="p-2.5 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-500/30 rounded-xl text-amber-700 dark:text-amber-300 text-xs font-bold flex items-center justify-center gap-1.5">
                <Sparkles className="w-4 h-4 text-amber-500" />
                <span>نجم الحصة: {starWinner.name}</span>
              </div>
            )}

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={handleConfirmEndSession}
                className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs cursor-pointer transition-colors"
              >
                تأكيد الإنهاء
              </button>
              <button
                type="button"
                onClick={() => setShowConfirmModal(false)}
                className="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs cursor-pointer transition-colors"
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}

      <SessionCelebrationOverlay
        isOpen={showCelebrationOverlay}
        onClose={() => {
          audioService.stopAll();
          setShowCelebrationOverlay(false);
        }}
        sessionTitle={`محاضرة ${nextGroup.name}`}
        groupName={nextGroup.name}
        courseName={course?.name || 'الدورة التدريبية'}
        starWinnerName={starWinner?.name}
        starWinnerPoints={starWinner?.points}
      />
    </>
  );
};
