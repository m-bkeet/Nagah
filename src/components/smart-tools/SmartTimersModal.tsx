import React, { useState, useEffect } from 'react';
import { Timer, Play, Pause, RotateCcw, X, Clock } from 'lucide-react';

interface SmartTimersProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SmartTimersModal: React.FC<SmartTimersProps> = ({ isOpen, onClose }) => {
  const [secondsLeft, setSecondsLeft] = useState<number>(300); // 5 mins default
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [initialTime, setInitialTime] = useState<number>(300);

  useEffect(() => {
    let interval: any = null;
    if (isRunning && secondsLeft > 0) {
      interval = setInterval(() => {
        setSecondsLeft(prev => prev - 1);
      }, 1000);
    } else if (secondsLeft === 0) {
      setIsRunning(false);
    }
    return () => clearInterval(interval);
  }, [isRunning, secondsLeft]);

  if (!isOpen) return null;

  const formatTime = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const secs = sec % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="fixed inset-0 z-[9999] bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-6 font-sans" dir="rtl">
      <div className="bg-slate-900 border border-slate-800 w-full max-w-md rounded-3xl shadow-2xl p-6 text-white text-center relative">
        <button 
          onClick={onClose}
          className="absolute top-6 left-6 text-slate-400 hover:text-white p-2 rounded-xl bg-slate-800"
        >
          <X size={18} />
        </button>

        <div className="inline-flex p-3 bg-purple-600/20 text-purple-400 rounded-2xl mb-4">
          <Timer size={28} />
        </div>
        <h2 className="text-base font-bold mb-6">مؤقت الفصل والأنشطة التدريبية</h2>

        {/* Timer Display */}
        <div className="text-6xl font-mono font-extrabold tracking-wider my-6 text-purple-400 drop-shadow-[0_0_20px_rgba(147,51,234,0.3)]">
          {formatTime(secondsLeft)}
        </div>

        {/* Presets */}
        <div className="grid grid-cols-4 gap-2 mb-6">
          {[60, 180, 300, 600].map(sec => (
            <button
              key={sec}
              onClick={() => { setInitialTime(sec); setSecondsLeft(sec); setIsRunning(false); }}
              className={`py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                initialTime === sec ? 'bg-purple-600 text-white' : 'bg-slate-950 border border-slate-800 text-slate-300 hover:bg-slate-800'
              }`}
            >
              {sec / 60} دقائق
            </button>
          ))}
        </div>

        {/* Controls */}
        <div className="flex items-center justify-center gap-3">
          <button
            onClick={() => setIsRunning(!isRunning)}
            className={`px-6 py-3 rounded-2xl font-bold flex items-center gap-2 shadow-lg transition-all cursor-pointer ${
              isRunning ? 'bg-amber-600 hover:bg-amber-500 text-white' : 'bg-emerald-600 hover:bg-emerald-500 text-white'
            }`}
          >
            {isRunning ? <Pause size={18} /> : <Play size={18} />}
            <span>{isRunning ? 'إيقاف مؤقت' : 'بدء المؤقت'}</span>
          </button>

          <button
            onClick={() => { setSecondsLeft(initialTime); setIsRunning(false); }}
            className="p-3 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-2xl transition-all cursor-pointer"
            title="إعادة ضبط"
          >
            <RotateCcw size={18} />
          </button>
        </div>
      </div>
    </div>
  );
};
