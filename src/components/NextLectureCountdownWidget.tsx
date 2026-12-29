import React, { useState, useEffect } from 'react';
import { Clock, Play, MapPin, User, Sparkles, Monitor, Bell, Calendar } from 'lucide-react';

interface NextLectureCountdownWidgetProps {
  variant?: 'compact' | 'card' | 'banner' | 'inline';
  lectureTitle?: string;
  trainerName?: string;
  groupName?: string;
  roomOrLab?: string;
  initialSeconds?: number;
  onLaunchLecture?: () => void;
}

export const NextLectureCountdownWidget: React.FC<NextLectureCountdownWidgetProps> = ({
  variant = 'card',
  lectureTitle = 'معمل بايثون والتفكير المنطقي 🐍',
  trainerName = 'د. محمد رمضان بخيت',
  groupName = 'المجموعة A1 - القاعة الذكية 02',
  roomOrLab = 'معمل حاسب 07 - PC-LAB-07',
  initialSeconds = 2540,
  onLaunchLecture,
}) => {
  const [secondsLeft, setSecondsLeft] = useState(initialSeconds);
  const [isNotified, setIsNotified] = useState(false);

  useEffect(() => {
    setSecondsLeft(initialSeconds);
  }, [initialSeconds]);

  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const hours = Math.floor(secondsLeft / 3600);
  const minutes = Math.floor((secondsLeft % 3600) / 60);
  const seconds = secondsLeft % 60;

  const pad = (num: number) => String(num).padStart(2, '0');

  // INLINE VARIANT (For inside group cards and schedule items)
  if (variant === 'inline') {
    return (
      <div className="flex items-center justify-between gap-2 bg-[#090e1a] border border-purple-500/40 rounded-xl px-2.5 py-1.5 my-2 shadow-inner" dir="rtl">
        <div className="flex items-center gap-1.5 text-[11px] font-black text-amber-300">
          <Clock className="w-3.5 h-3.5 text-amber-400 animate-pulse shrink-0" />
          <span>المحاضرة القادمة:</span>
        </div>
        <div className="flex items-center gap-1 font-mono text-xs font-black text-emerald-400 bg-slate-950 px-2 py-0.5 rounded-lg border border-emerald-500/30" dir="ltr">
          <span>{pad(hours)}</span>:<span>{pad(minutes)}</span>:<span>{pad(seconds)}</span>
        </div>
      </div>
    );
  }

  // COMPACT VARIANT (for Header/Navbars)
  if (variant === 'compact') {
    return (
      <div 
        className="flex items-center gap-2 bg-gradient-to-r from-[#170e2b] via-[#11192e] to-[#0c1829] border border-purple-500/40 rounded-full px-3 py-1.5 shadow-lg hover:border-amber-400/60 transition-all cursor-pointer group"
        title={`المحاضرة القادمة: ${lectureTitle} - ${trainerName}`}
      >
        <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping shrink-0" />
        <Clock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
        <span className="text-[11px] font-black text-slate-200 hidden sm:inline truncate max-w-[140px]">
          {lectureTitle}
        </span>
        <div className="flex items-center gap-1 font-mono text-xs font-black text-amber-400 bg-slate-950/80 px-2 py-0.5 rounded-full border border-amber-500/30">
          <span>{pad(hours)}</span>:<span>{pad(minutes)}</span>:<span>{pad(seconds)}</span>
        </div>
      </div>
    );
  }

  // BANNER VARIANT (for Portals and Main Headers)
  if (variant === 'banner') {
    return (
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#1e1035] via-[#0f172a] to-[#0b1b2d] border-2 border-purple-500/40 p-5 shadow-2xl">
        <div className="absolute top-0 right-0 w-72 h-72 bg-purple-500/10 blur-[90px] rounded-full pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-72 h-72 bg-amber-500/10 blur-[90px] rounded-full pointer-events-none" />

        <div className="flex flex-col lg:flex-row items-center justify-between gap-6 relative z-10" dir="rtl">
          
          {/* Lecture Info */}
          <div className="flex items-center gap-4 w-full lg:w-auto">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-purple-600 to-indigo-600 border border-purple-400 flex items-center justify-center text-white shrink-0 shadow-xl shadow-purple-900/40">
              <Clock className="w-7 h-7 text-amber-300 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2 mb-1 flex-wrap">
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-950 text-emerald-400 border border-emerald-800 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                  الموعد القادم للمحاضرة
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-purple-950 text-purple-300 border border-purple-800">
                  {groupName}
                </span>
              </div>
              <h3 className="text-lg font-black text-white">{lectureTitle}</h3>
              <p className="text-xs text-slate-300 font-bold flex items-center gap-3 mt-1 flex-wrap">
                <span className="flex items-center gap-1 text-amber-300"><User className="w-3.5 h-3.5" /> {trainerName}</span>
                <span className="text-slate-500">•</span>
                <span className="flex items-center gap-1 text-cyan-300"><MapPin className="w-3.5 h-3.5" /> {roomOrLab}</span>
              </p>
            </div>
          </div>

          {/* Countdown Clock Display */}
          <div className="flex items-center gap-3 w-full lg:w-auto justify-center bg-slate-950/80 p-3 rounded-2xl border border-purple-500/30 backdrop-blur-md">
            <div className="text-center px-3">
              <div className="text-xl sm:text-2xl font-black text-amber-400 font-mono tracking-wider">{pad(hours)}</div>
              <div className="text-[10px] font-bold text-slate-400">ساعة</div>
            </div>
            <span className="text-xl font-black text-amber-500 animate-pulse">:</span>
            <div className="text-center px-3">
              <div className="text-xl sm:text-2xl font-black text-amber-400 font-mono tracking-wider">{pad(minutes)}</div>
              <div className="text-[10px] font-bold text-slate-400">دقيقة</div>
            </div>
            <span className="text-xl font-black text-amber-500 animate-pulse">:</span>
            <div className="text-center px-3">
              <div className="text-xl sm:text-2xl font-black text-emerald-400 font-mono tracking-wider">{pad(seconds)}</div>
              <div className="text-[10px] font-bold text-slate-400">ثانية</div>
            </div>

            <div className="h-8 w-px bg-slate-800 mx-1" />

            <div className="flex items-center gap-2">
              <button
                onClick={() => setIsNotified(!isNotified)}
                className={`p-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                  isNotified
                    ? 'bg-amber-500/20 text-amber-300 border-amber-500/50'
                    : 'bg-slate-900 text-slate-300 border-slate-700 hover:text-white'
                }`}
                title="تفعيل التنبيه الصوتي عند اقتراب موعد المحاضرة"
              >
                <Bell className={`w-4 h-4 ${isNotified ? 'fill-amber-400 text-amber-400' : ''}`} />
              </button>
              
              {onLaunchLecture && (
                <button
                  onClick={onLaunchLecture}
                  className="px-4 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-black rounded-xl shadow-lg shadow-emerald-900/30 flex items-center gap-2 cursor-pointer transition-transform active:scale-95 shrink-0"
                >
                  <Play className="w-4 h-4 fill-white" />
                  بدء / خوض القاعة 🖥️
                </button>
              )}
            </div>
          </div>

        </div>
      </div>
    );
  }

  // CARD VARIANT (Default)
  return (
    <div className="bg-[#12192e] border-2 border-purple-500/40 rounded-2xl p-4 shadow-xl relative overflow-hidden text-right" dir="rtl">
      <div className="flex items-center justify-between mb-3 border-b border-slate-800/80 pb-2.5">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-purple-500/20 text-purple-300 flex items-center justify-center border border-purple-500/30">
            <Clock className="w-4 h-4 text-amber-400 animate-spin" style={{ animationDuration: '10s' }} />
          </div>
          <div>
            <span className="text-xs font-black text-white">الموعد المتبقي للمحاضرة القادمة</span>
            <span className="block text-[10px] text-slate-400 font-bold">{groupName}</span>
          </div>
        </div>

        <span className="px-2 py-0.5 rounded bg-emerald-950 text-emerald-400 border border-emerald-800 text-[10px] font-black flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
          مباشر ⏱️
        </span>
      </div>

      <div className="space-y-2 mb-3">
        <h4 className="text-sm font-black text-amber-300">{lectureTitle}</h4>
        <div className="text-[11px] text-slate-300 space-y-1">
          <div className="flex items-center gap-1"><User className="w-3.5 h-3.5 text-purple-400" /> {trainerName}</div>
          <div className="flex items-center gap-1"><Monitor className="w-3.5 h-3.5 text-cyan-400" /> {roomOrLab}</div>
        </div>
      </div>

      <div className="bg-[#080d1a] p-2.5 rounded-xl border border-purple-500/30 flex items-center justify-between">
        <span className="text-[10px] font-black text-slate-400">الوقت المتبقي:</span>
        <div className="flex items-center gap-1.5 font-mono text-sm font-black text-amber-400" dir="ltr">
          <span className="bg-slate-900 px-1.5 py-0.5 rounded border border-amber-500/30">{pad(hours)}h</span>
          <span className="text-amber-500 font-bold">:</span>
          <span className="bg-slate-900 px-1.5 py-0.5 rounded border border-amber-500/30">{pad(minutes)}m</span>
          <span className="text-amber-500 font-bold">:</span>
          <span className="bg-slate-900 px-1.5 py-0.5 rounded border border-emerald-500/40 text-emerald-400">{pad(seconds)}s</span>
        </div>
      </div>
    </div>
  );
};
