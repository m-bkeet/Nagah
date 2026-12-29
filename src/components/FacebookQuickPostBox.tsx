import React from 'react';
import { Camera, Star, Sparkles, MessageSquare } from 'lucide-react';

interface FacebookQuickPostBoxProps {
  onOpenAddStudent?: () => void;
  onOpenScan?: () => void;
  onOpenAwardStar?: () => void;
  onOpenBroadcast?: () => void;
}

export const FacebookQuickPostBox: React.FC<FacebookQuickPostBoxProps> = ({
  onOpenAddStudent,
  onOpenScan,
  onOpenAwardStar,
  onOpenBroadcast,
}) => {
  return (
    <div className="bg-[#0f172a]/70 backdrop-blur-md rounded-2xl border border-slate-800/80 p-3.5 shadow-md space-y-3" dir="rtl">
      {/* Top Input Row */}
      <div className="flex items-center gap-2.5">
        <div className="relative">
          <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-amber-500 to-amber-300 text-slate-950 font-black flex items-center justify-center text-sm shadow-xs">
            1
          </div>
          <span className="absolute bottom-0 right-0 w-3 h-3 bg-emerald-400 border-2 border-[#0f172a] rounded-full" />
        </div>

        <button
          onClick={onOpenAddStudent}
          className="flex-1 py-2.5 px-4 bg-slate-900/90 hover:bg-slate-800/90 border border-slate-700/80 rounded-full text-right text-xs text-slate-400 hover:text-slate-200 transition-colors cursor-pointer flex items-center justify-between"
        >
          <span className="truncate">تسجيل متدرب جديد، رصد حضور أو إعلان...</span>
          <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
        </button>
      </div>

      <div className="h-px bg-slate-800/80" />

      {/* 3 Facebook Action Buttons */}
      <div className="grid grid-cols-3 gap-1.5 text-[11px] font-bold text-slate-300">
        <button
          onClick={onOpenScan}
          className="py-1.5 px-2 rounded-xl hover:bg-slate-800/70 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
        >
          <Camera className="w-4 h-4 text-purple-400 shrink-0" />
          <span className="truncate">مسح بالكاميرا</span>
        </button>

        <button
          onClick={onOpenAwardStar}
          className="py-1.5 px-2 rounded-xl hover:bg-slate-800/70 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
        >
          <Star className="w-4 h-4 text-amber-400 fill-amber-400 shrink-0" />
          <span className="truncate">منح نجوم</span>
        </button>

        <button
          onClick={onOpenBroadcast}
          className="py-1.5 px-2 rounded-xl hover:bg-slate-800/70 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
        >
          <MessageSquare className="w-4 h-4 text-emerald-400 shrink-0" />
          <span className="truncate">إشعار واتساب</span>
        </button>
      </div>
    </div>
  );
};
