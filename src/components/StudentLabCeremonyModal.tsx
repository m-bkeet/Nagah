import React, { useEffect, useRef } from 'react';
import { Trophy, Crown, Star, Sparkles, X, Share2, Award, Users } from 'lucide-react';
import confetti from 'canvas-confetti';
import { audioService } from '../services/audioService';
import { getResolvedTraineePhoto, handleTraineePhotoError } from '../utils/centerLogo';

export interface CeremonyBroadcastData {
  step: number;
  top3: Array<{
    id?: string;
    fullName: string;
    studentCode?: string;
    code?: string;
    photoUrl?: string;
    periodPoints?: number;
    totalPoints?: number;
    groupName?: string;
  }>;
  sessionName?: string;
  isStarting?: boolean;
  isFinished?: boolean;
  timestamp?: number;
}

interface StudentLabCeremonyModalProps {
  ceremony: CeremonyBroadcastData;
  currentStudentCode?: string;
  currentStudentName?: string;
  onClose: () => void;
}

export const StudentLabCeremonyModal: React.FC<StudentLabCeremonyModalProps> = ({
  ceremony,
  currentStudentCode,
  currentStudentName,
  onClose,
}) => {
  const hasPlayedAudio = useRef(false);

  useEffect(() => {
    // 1. Play celebration fanfare & cheering audio once
    if (!hasPlayedAudio.current) {
      hasPlayedAudio.current = true;
      try {
        audioService.playCelebrationCheer();
      } catch (err) {
        console.warn('Audio play failed:', err);
      }
    }

    // 2. Confetti cannon blast
    try {
      const end = Date.now() + 3 * 1000;
      const colors = ['#f59e0b', '#10b981', '#6366f1', '#ec4899', '#eab308'];

      (function frame() {
        confetti({
          particleCount: 4,
          angle: 60,
          spread: 55,
          origin: { x: 0 },
          colors
        });
        confetti({
          particleCount: 4,
          angle: 120,
          spread: 55,
          origin: { x: 1 },
          colors
        });

        if (Date.now() < end) {
          requestAnimationFrame(frame);
        }
      })();
    } catch {}
  }, []);

  const top3 = Array.isArray(ceremony.top3) ? ceremony.top3 : [];
  const champion = top3[0] || null;
  const second = top3[1] || null;
  const third = top3[2] || null;

  const isCurrentStudentWinner = top3.some(t => {
    const code = t.studentCode || t.code || t.id;
    return currentStudentCode && code && String(code).trim().toLowerCase() === String(currentStudentCode).trim().toLowerCase();
  });

  const handleShareWhatsApp = () => {
    const champName = champion?.fullName || 'أحد الأبطال';
    const champPts = champion?.periodPoints ?? champion?.totalPoints ?? 0;
    const msg = `🏆 حفل تتويج نجوم معمل النجاح للتدريب والاستشارات 🌟\n` +
      `فرع مركز بدر · فرع النجاح\n\n` +
      `🥇 المركز الأول: ${champName} (${champPts} نقطة ⭐️)\n` +
      (second ? `🥈 المركز الثاني: ${second.fullName} (${second.periodPoints ?? second.totalPoints ?? 0} نقطة)\n` : '') +
      (third ? `🥉 المركز الثالث: ${third.fullName} (${third.periodPoints ?? third.totalPoints ?? 0} نقطة)\n` : '') +
      `\n🔗 منصة النجاح: https://ngah.vercel.app`;

    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/85 backdrop-blur-md animate-fadeIn overflow-y-auto" dir="rtl">
      {/* Animated Floating Balloons in background */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -bottom-10 left-[10%] w-12 h-16 rounded-full bg-rose-500/30 animate-bounce duration-1000 blur-[1px]" />
        <div className="absolute -bottom-10 left-[30%] w-14 h-18 rounded-full bg-amber-500/30 animate-bounce duration-700 blur-[1px]" />
        <div className="absolute -bottom-10 right-[25%] w-16 h-20 rounded-full bg-emerald-500/30 animate-bounce duration-1000 blur-[1px]" />
        <div className="absolute -bottom-10 right-[10%] w-10 h-14 rounded-full bg-indigo-500/30 animate-bounce duration-700 blur-[1px]" />
      </div>

      <div className="relative w-full max-w-2xl bg-white dark:bg-slate-900 border-2 border-amber-400 dark:border-amber-500/60 rounded-3xl shadow-2xl p-4 sm:p-6 text-slate-900 dark:text-slate-100 space-y-4 my-auto">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 left-4 p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-800 dark:hover:text-white transition-all cursor-pointer z-10"
          title="إغلاق"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Top Header Badge */}
        <div className="text-center space-y-1">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gradient-to-r from-amber-500/20 via-amber-400/30 to-amber-500/20 border border-amber-400/50 text-amber-700 dark:text-amber-300 text-xs font-black">
            <Sparkles className="w-4 h-4 text-amber-500 animate-spin" />
            <span>حفل التتويج والنتائج الرسمية لمعمل النجاح</span>
            <Sparkles className="w-4 h-4 text-amber-500 animate-spin" />
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
            {ceremony.sessionName || 'تتويج أبطال ونجوم اليوم 🌟'}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            مؤسسة النجاح للتدريب والاستشارات • فرع مركز بدر • فرع النجاح
          </p>
        </div>

        {/* Current Student Personal Status Alert */}
        {currentStudentName && (
          <div className={`p-3 rounded-2xl border text-center font-bold text-xs sm:text-sm ${
            isCurrentStudentWinner 
              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-600/50 text-emerald-800 dark:text-emerald-200'
              : 'bg-amber-50 dark:bg-amber-950/30 border-amber-300 dark:border-amber-600/40 text-amber-800 dark:text-amber-200'
          }`}>
            {isCurrentStudentWinner ? (
              <span>🎉 ألف مبروك يا بطل ({currentStudentName})! لقد صعدت إلى منصة التتويج اليوم بجدارة 🏆!</span>
            ) : (
              <span>🌟 أحسنت العمل يا ({currentStudentName})! استمر في التألق والاجتهاد لحصد المركز الأول في الجلسة القادمة.</span>
            )}
          </div>
        )}

        {/* Podium Area: 2nd, 1st (Trophy Spotlight), 3rd */}
        <div className="grid grid-cols-3 gap-2 sm:gap-3 items-end pt-3 pb-2">
          {/* 2nd Place (Silver) */}
          <div className="flex flex-col items-center text-center space-y-2">
            <div className="relative">
              <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full border-2 border-slate-300 dark:border-slate-500 overflow-hidden bg-slate-100 dark:bg-slate-800 shadow-md">
                <img
                  src={getResolvedTraineePhoto(second?.photoUrl)}
                  onError={handleTraineePhotoError}
                  alt={second?.fullName || 'المركز الثاني'}
                  className="w-full h-full object-cover"
                />
              </div>
              <span className="absolute -top-2 -right-1 text-base">🥈</span>
            </div>
            <div className="bg-slate-100 dark:bg-slate-800/80 rounded-2xl p-2 w-full border border-slate-300/60 dark:border-slate-700">
              <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 block">المركز الثاني</span>
              <h4 className="text-xs sm:text-sm font-black text-slate-900 dark:text-slate-100 truncate">
                {second?.fullName || '---'}
              </h4>
              <span className="text-xs font-black text-amber-600 dark:text-amber-400 inline-flex items-center gap-1 mt-0.5">
                <Star className="w-3 h-3 fill-amber-400 text-amber-500" />
                {second ? (second.periodPoints ?? second.totalPoints ?? 0) : 0} نقطة
              </span>
            </div>
          </div>

          {/* 1st Place Champion Spotlight (Gold Trophy & Crown) */}
          <div className="flex flex-col items-center text-center space-y-2 -translate-y-2 sm:-translate-y-3">
            <div className="relative">
              <div className="absolute -top-6 left-1/2 -translate-x-1/2 text-amber-500 animate-pulse">
                <Crown className="w-7 h-7 sm:w-8 sm:h-8 fill-amber-400 text-amber-500" />
              </div>
              <div className="w-18 h-18 sm:w-22 sm:h-22 rounded-full border-4 border-amber-400 dark:border-amber-500 overflow-hidden bg-amber-50 dark:bg-amber-950/40 shadow-xl ring-4 ring-amber-400/30">
                <img
                  src={getResolvedTraineePhoto(champion?.photoUrl)}
                  onError={handleTraineePhotoError}
                  alt={champion?.fullName || 'بطل الجلسة'}
                  className="w-full h-full object-cover"
                />
              </div>
              <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 bg-amber-500 text-slate-950 text-[10px] font-black px-2 py-0.5 rounded-full shadow-md whitespace-nowrap">
                🥇 البطل
              </span>
            </div>
            <div className="bg-gradient-to-b from-amber-500/20 to-amber-500/5 dark:from-amber-500/20 dark:to-transparent rounded-2xl p-2.5 sm:p-3 w-full border-2 border-amber-400 dark:border-amber-500/60 shadow-lg">
              <div className="flex items-center justify-center gap-1 text-amber-600 dark:text-amber-400 mb-0.5">
                <Trophy className="w-4 h-4 fill-amber-400" />
                <span className="text-[11px] font-black">المركز الأول</span>
              </div>
              <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white truncate">
                {champion?.fullName || 'نجم الجلسة'}
              </h3>
              <div className="inline-flex items-center gap-1 mt-1 px-2.5 py-0.5 rounded-full bg-amber-500 text-slate-950 font-black text-xs shadow-xs">
                <Star className="w-3.5 h-3.5 fill-slate-950" />
                <span>{champion ? (champion.periodPoints ?? champion.totalPoints ?? 0) : 0} نقطة</span>
              </div>
            </div>
          </div>

          {/* 3rd Place (Bronze) */}
          <div className="flex flex-col items-center text-center space-y-2">
            <div className="relative">
              <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full border-2 border-amber-700/60 dark:border-amber-600 overflow-hidden bg-amber-50/50 dark:bg-slate-800 shadow-md">
                <img
                  src={getResolvedTraineePhoto(third?.photoUrl)}
                  onError={handleTraineePhotoError}
                  alt={third?.fullName || 'المركز الثالث'}
                  className="w-full h-full object-cover"
                />
              </div>
              <span className="absolute -top-2 -right-1 text-base">🥉</span>
            </div>
            <div className="bg-slate-100 dark:bg-slate-800/80 rounded-2xl p-2 w-full border border-slate-300/60 dark:border-slate-700">
              <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 block">المركز الثالث</span>
              <h4 className="text-xs sm:text-sm font-black text-slate-900 dark:text-slate-100 truncate">
                {third?.fullName || '---'}
              </h4>
              <span className="text-xs font-black text-amber-600 dark:text-amber-400 inline-flex items-center gap-1 mt-0.5">
                <Star className="w-3 h-3 fill-amber-400 text-amber-500" />
                {third ? (third.periodPoints ?? third.totalPoints ?? 0) : 0} نقطة
              </span>
            </div>
          </div>
        </div>

        {/* Action Controls: Share on WhatsApp & Close */}
        <div className="flex items-center gap-2 pt-2">
          <button
            onClick={handleShareWhatsApp}
            className="flex-1 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs sm:text-sm transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer active:scale-95"
          >
            <Share2 className="w-4 h-4" />
            <span>مشاركة النتيجة عبر واتساب</span>
          </button>
          <button
            onClick={onClose}
            className="py-2.5 px-5 rounded-xl bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs sm:text-sm transition-all cursor-pointer"
          >
            متابعة
          </button>
        </div>
      </div>
    </div>
  );
};
