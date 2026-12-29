import React, { useState, useEffect } from 'react';
import { 
  X, Play, Pause, RotateCcw, Monitor, Coffee, Zap, Maximize, Minimize 
} from 'lucide-react';

interface ProjectorModeModalProps {
  isOpen: boolean;
  onClose: () => void;
  lectureTitle?: string;
}

export const ProjectorModeModal: React.FC<ProjectorModeModalProps> = ({ 
  isOpen, 
  onClose,
  lectureTitle = "ورشة عمل متقدمة: تطبيقات الذكاء الاصطناعي"
}) => {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [mode, setMode] = useState<'LECTURE' | 'ACTIVITY' | 'BREAK'>('LECTURE');
  const [timeLeft, setTimeLeft] = useState(0); // in seconds
  const [isActive, setIsActive] = useState(false);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isActive && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft(prev => prev - 1);
      }, 1000);
    } else if (timeLeft === 0) {
      setIsActive(false);
    }
    return () => clearInterval(interval);
  }, [isActive, timeLeft]);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch((err) => {
        console.error(`Error attempting to enable fullscreen: ${err.message}`);
      });
      setIsFullscreen(true);
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
      }
      setIsFullscreen(false);
    }
  };

  const setTimer = (minutes: number, newMode: 'ACTIVITY' | 'BREAK') => {
    setMode(newMode);
    setTimeLeft(minutes * 60);
    setIsActive(true);
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[200] bg-black flex flex-col font-sans" dir="rtl">
      {/* Top Control Bar (Auto-hides in fullscreen maybe, but keep simple for now) */}
      <div className="p-4 flex items-center justify-between bg-black border-b border-slate-900">
        <div className="flex items-center gap-4">
          <button 
            onClick={onClose}
            className="w-10 h-10 rounded-full bg-slate-900 hover:bg-slate-800 text-slate-400 flex items-center justify-center transition-colors"
          >
            <X size={20} />
          </button>
          <h2 className="text-xl font-bold text-slate-200">وضع التدريس العرضي (Projector Mode)</h2>
        </div>
        <button 
          onClick={toggleFullscreen}
          className="px-4 py-2 bg-slate-900 hover:bg-slate-800 rounded-xl text-slate-300 font-bold text-sm flex items-center gap-2 transition-colors"
        >
          {isFullscreen ? <Minimize size={16} /> : <Maximize size={16} />}
          <span>{isFullscreen ? 'خروج من ملء الشاشة' : 'ملء الشاشة'}</span>
        </button>
      </div>

      {/* Main Stage */}
      <div className="flex-1 flex flex-col items-center justify-center p-8 relative overflow-hidden bg-gradient-to-b from-slate-950 to-black">
        
        {/* Background ambient glow based on mode */}
        <div className={`absolute inset-0 opacity-20 blur-3xl pointer-events-none transition-colors duration-1000 ${
          mode === 'LECTURE' ? 'bg-indigo-900' : mode === 'ACTIVITY' ? 'bg-rose-900' : 'bg-emerald-900'
        }`} />

        {/* Dynamic Title */}
        <div className="z-10 text-center mb-16">
          <h1 className="text-4xl md:text-6xl font-black text-white tracking-tight drop-shadow-2xl mb-4">
            {lectureTitle}
          </h1>
          <p className="text-xl text-slate-400">
            {mode === 'LECTURE' ? 'جاري الشرح والمناقشة...' : mode === 'ACTIVITY' ? 'وقت التطبيق والنشاط العملي' : 'استراحة قصيرة...'}
          </p>
        </div>

        {/* Timer Display (if not in LECTURE mode) */}
        {mode !== 'LECTURE' && (
          <div className="z-10 flex flex-col items-center">
            <div className={`text-8xl md:text-[12rem] font-black tracking-tighter tabular-nums drop-shadow-2xl ${
              timeLeft < 60 && timeLeft > 0 ? 'text-red-500 animate-pulse' : 'text-white'
            }`}>
              {formatTime(timeLeft)}
            </div>
            
            {/* Timer Controls */}
            <div className="flex items-center gap-4 mt-8">
              <button 
                onClick={() => setIsActive(!isActive)}
                className="w-16 h-16 rounded-full bg-indigo-600 hover:bg-indigo-500 text-white flex items-center justify-center shadow-lg transition-transform hover:scale-105 active:scale-95"
              >
                {isActive ? <Pause size={28} /> : <Play size={28} className="ml-1" />}
              </button>
              <button 
                onClick={() => setTimeLeft(0)}
                className="w-16 h-16 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center shadow-lg transition-transform hover:scale-105 active:scale-95"
              >
                <RotateCcw size={24} />
              </button>
            </div>
          </div>
        )}

      </div>

      {/* Bottom Command Bar */}
      <div className="p-6 bg-slate-950/80 backdrop-blur-md border-t border-slate-900 flex justify-center gap-4">
        <button 
          onClick={() => { setMode('LECTURE'); setTimeLeft(0); setIsActive(false); }}
          className={`px-8 py-4 rounded-2xl font-bold text-lg flex items-center gap-3 transition-all ${
            mode === 'LECTURE' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/20 scale-105' : 'bg-slate-900 text-slate-400 hover:bg-slate-800'
          }`}
        >
          <Monitor size={24} />
          <span>وضع الشرح</span>
        </button>
        
        <button 
          onClick={() => setTimer(15, 'ACTIVITY')}
          className={`px-8 py-4 rounded-2xl font-bold text-lg flex items-center gap-3 transition-all ${
            mode === 'ACTIVITY' ? 'bg-rose-600 text-white shadow-lg shadow-rose-500/20 scale-105' : 'bg-slate-900 text-slate-400 hover:bg-slate-800'
          }`}
        >
          <Zap size={24} />
          <span>مؤقت نشاط (15د)</span>
        </button>

        <button 
          onClick={() => setTimer(10, 'BREAK')}
          className={`px-8 py-4 rounded-2xl font-bold text-lg flex items-center gap-3 transition-all ${
            mode === 'BREAK' ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-500/20 scale-105' : 'bg-slate-900 text-slate-400 hover:bg-slate-800'
          }`}
        >
          <Coffee size={24} />
          <span>استراحة (10د)</span>
        </button>
      </div>
    </div>
  );
};
