import React, { useState, useEffect } from 'react';
import { 
  Tv, 
  X, 
  Play, 
  Pause, 
  RotateCcw, 
  Coffee, 
  Clock, 
  Sparkles, 
  Users, 
  Volume2, 
  Maximize2, 
  CheckCircle2, 
  Flame, 
  HelpCircle,
  Monitor
} from 'lucide-react';
import { useToast } from '../../../core/notifications/ToastContext';

interface ProjectorCinematicModalProps {
  isOpen: boolean;
  onClose: () => void;
  trainerName: string;
  courseTitle: string;
  groupName: string;
  roomName: string;
}

export const ProjectorCinematicModal: React.FC<ProjectorCinematicModalProps> = ({
  isOpen,
  onClose,
  trainerName,
  courseTitle,
  groupName,
  roomName
}) => {
  const { showToast, celebrate } = useToast();

  // Activity Timer
  const [activitySeconds, setActivitySeconds] = useState(15 * 60); // 15 mins default
  const [isActivityRunning, setIsActivityRunning] = useState(false);

  // Break Timer
  const [breakSeconds, setBreakSeconds] = useState(10 * 60); // 10 mins default
  const [isBreakRunning, setIsBreakRunning] = useState(false);

  // Active slide / topic
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);
  const slides = [
    {
      title: 'مفهوم الخوارزميات وهياكل البيانات في بايثون',
      subtitle: 'الوحدة 04: القوائم المترابطة والبحث الثنائي (Binary Search)',
      objective: 'الهدف: كتابة كود بحث ثنائي وتقليل التعقيد الزمني من O(n) إلى O(log n)',
      challenge: '⚡ تحدي عملي على الأجهزة (15 دقيقة): قم ببناء دالة binary_search() واختبرها على مصفوفة من 1000 رقم مرتب.'
    },
    {
      title: 'التطبيق العملي على أجهزة المعمل',
      subtitle: 'التعليمات: افتح محرر VS Code أو PyCharm واكتب كود التحدي',
      objective: 'تسجيل الكود والضغط على زر التسليم في بوابة المتدرب قبل انتهاء العداد',
      challenge: '🌟 الطالب الأسرع سيحصل على وسام السرعة و +100 نقطة تميز فورية!'
    },
    {
      title: 'مناقشة الحلول النموذجية وتصحيح الأخطاء',
      subtitle: 'استعراض أفضل 3 حلول من المتدربين على الشاشة الكبرى',
      objective: 'تحليل الأخطاء الشائعة في شروط التوقف للـ While Loop',
      challenge: '💡 سؤال التفكير الناقد: متى يكون البحث الخطي أفضل من البحث الثنائي؟'
    }
  ];

  // Timer loop
  useEffect(() => {
    let interval: any = null;
    if (isActivityRunning && activitySeconds > 0) {
      interval = setInterval(() => {
        setActivitySeconds(prev => {
          if (prev <= 1) {
            setIsActivityRunning(false);
            showToast('⏰ انتهى وقت التحدي العملي! حان وقت استعراض الحلول.', 'warning');
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else if (isBreakRunning && breakSeconds > 0) {
      interval = setInterval(() => {
        setBreakSeconds(prev => {
          if (prev <= 1) {
            setIsBreakRunning(false);
            showToast('🔔 انتهت فترة الاستراحة! لنبدأ الجزء الثاني من المحاضرة.', 'info');
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isActivityRunning, activitySeconds, isBreakRunning, breakSeconds]);

  if (!isOpen) return null;

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const playBeep = () => {
    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.3);
    } catch {
      // Audio context might be restricted
    }
  };

  return (
    <div className="fixed inset-0 z-[150] bg-slate-950/98 text-slate-100 flex flex-col justify-between p-6 sm:p-10 font-sans backdrop-blur-2xl animate-in fade-in duration-200">
      
      {/* Top Projector Bar */}
      <div className="flex items-center justify-between border-b border-slate-800/80 pb-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-indigo-600/30 border border-indigo-500/50 flex items-center justify-center text-indigo-400">
            <Tv className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-md bg-indigo-500/20 text-indigo-300 font-mono text-xs font-bold border border-indigo-500/40">
                وضع العرض المسرحي (Projector Mode)
              </span>
              <span className="text-xs text-emerald-400 font-bold flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                {roomName} • {groupName}
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-white mt-1">
              {courseTitle} — المحاضر: {trainerName}
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              playBeep();
              celebrate('🎉 تنبيه لجميع المتدربين: حان وقت الانتباه والتركيز مع الشاشة الرئيسية!');
            }}
            className="px-4 py-2 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer transition-all"
          >
            <Volume2 className="w-4 h-4 text-amber-400" />
            <span>صوت التنبيه للشاشات 🔔</span>
          </button>

          <button
            onClick={onClose}
            className="p-2.5 rounded-xl bg-slate-900 hover:bg-rose-950 text-slate-400 hover:text-rose-300 border border-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-6 h-6" />
          </button>
        </div>
      </div>

      {/* Main Slide & Activity Presentation Area */}
      <div className="my-auto max-w-5xl mx-auto w-full grid grid-cols-1 lg:grid-cols-3 gap-8 items-center">
        
        {/* Left / Center: Slide Topic */}
        <div className="lg:col-span-2 space-y-6 text-right">
          <div className="space-y-2">
            <span className="text-sm font-bold text-amber-400">
              الشريحة {currentSlideIndex + 1} من {slides.length}
            </span>
            <h1 className="text-2xl sm:text-4xl font-black text-white leading-tight">
              {slides[currentSlideIndex].title}
            </h1>
            <p className="text-base sm:text-lg text-indigo-300 font-medium">
              {slides[currentSlideIndex].subtitle}
            </p>
          </div>

          <div className="p-6 bg-slate-900/90 border border-slate-800 rounded-3xl space-y-4 shadow-2xl">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-400">
              <CheckCircle2 className="w-4 h-4" />
              <span>{slides[currentSlideIndex].objective}</span>
            </div>
            <div className="p-4 bg-slate-950/80 border border-indigo-500/30 rounded-2xl text-sm sm:text-base font-bold text-amber-200 leading-relaxed">
              {slides[currentSlideIndex].challenge}
            </div>
          </div>

          {/* Slide Navigation */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => setCurrentSlideIndex(prev => Math.max(0, prev - 1))}
              disabled={currentSlideIndex === 0}
              className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-slate-300 rounded-xl text-xs font-bold disabled:opacity-40 cursor-pointer"
            >
              الشريحة السابقة
            </button>
            <button
              onClick={() => setCurrentSlideIndex(prev => Math.min(slides.length - 1, prev + 1))}
              disabled={currentSlideIndex === slides.length - 1}
              className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold disabled:opacity-40 cursor-pointer shadow-lg shadow-indigo-600/30"
            >
              الشريحة التالية
            </button>
          </div>
        </div>

        {/* Right: Live Timers for Lab Challenge & Break */}
        <div className="space-y-6">
          
          {/* Challenge Timer Widget */}
          <div className="bg-slate-900/90 border-2 border-amber-500/40 rounded-3xl p-6 shadow-2xl text-center space-y-4">
            <div className="flex items-center justify-center gap-2 text-xs font-bold text-amber-400">
              <Flame className="w-4 h-4 fill-amber-400" />
              <span>مؤقت النشاط والتطبيق العملي</span>
            </div>

            <div className="text-4xl sm:text-5xl font-mono font-black text-amber-300 tracking-wider">
              {formatTime(activitySeconds)}
            </div>

            <div className="flex items-center justify-center gap-2">
              <button
                onClick={() => {
                  setIsActivityRunning(!isActivityRunning);
                  if (isBreakRunning) setIsBreakRunning(false);
                }}
                className={`px-4 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-md ${
                  isActivityRunning
                    ? 'bg-rose-600 hover:bg-rose-500 text-white'
                    : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                }`}
              >
                {isActivityRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                <span>{isActivityRunning ? 'إيقاف مؤقت' : 'بدء التحدي'}</span>
              </button>

              <button
                onClick={() => {
                  setIsActivityRunning(false);
                  setActivitySeconds(15 * 60);
                }}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white cursor-pointer"
                title="إعادة التعيين لـ 15 دقيقة"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Break Timer Widget */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-5 shadow-xl text-center space-y-3">
            <div className="flex items-center justify-center gap-2 text-xs font-bold text-cyan-400">
              <Coffee className="w-4 h-4" />
              <span>توقيت الاستراحة (Break Time)</span>
            </div>

            <div className="text-2xl sm:text-3xl font-mono font-bold text-cyan-300">
              {formatTime(breakSeconds)}
            </div>

            <div className="flex items-center justify-center gap-2">
              <button
                onClick={() => {
                  setIsBreakRunning(!isBreakRunning);
                  if (isActivityRunning) setIsActivityRunning(false);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer ${
                  isBreakRunning
                    ? 'bg-rose-600 text-white'
                    : 'bg-cyan-600 hover:bg-cyan-500 text-white'
                }`}
              >
                {isBreakRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{isBreakRunning ? 'إيقاف' : 'بدء الاستراحة'}</span>
              </button>

              <button
                onClick={() => {
                  setIsBreakRunning(false);
                  setBreakSeconds(10 * 60);
                }}
                className="p-1.5 rounded-xl bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

        </div>

      </div>

      {/* Bottom Bar: Lab Workstations Spotlight */}
      <div className="border-t border-slate-800/80 pt-4 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
        <div className="flex items-center gap-4">
          <span className="text-slate-300 font-bold flex items-center gap-1.5">
            <Monitor className="w-4 h-4 text-indigo-400" />
            <span>حالة أجهزة المعمل: 6 أجهزة متصلة ونشطة</span>
          </span>
          <span>•</span>
          <span className="text-emerald-400">نسبة التقدم الجماعي في التحدي: 88%</span>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[11px]">اضغط ESC أو زر الإغلاق للعودة لبوابة المدرب</span>
        </div>
      </div>

    </div>
  );
};
