import React, { useState } from 'react';
import { 
  HelpCircle, 
  Home, 
  Printer, 
  Tv, 
  Bot, 
  Upload, 
  Settings, 
  X, 
  EyeOff,
  Radio,
  CheckCircle2,
  Minimize2,
  Sparkles
} from 'lucide-react';

interface LabStudentFloatingToolbarProps {
  onNavigate: (moduleId: string) => void;
}

export const LabStudentFloatingToolbar: React.FC<LabStudentFloatingToolbarProps> = ({ onNavigate }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isHidden, setIsHidden] = useState(false);
  const [showMoreModal, setShowMoreModal] = useState(false);
  const [helpRequested, setHelpRequested] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const handleTriggerHelp = () => {
    setHelpRequested(true);
    setNotice('تم إرسال نداء المساعدة لرادار المدرب (جهاز 01) 🆘');
    setTimeout(() => setNotice(null), 4000);
  };

  const handlePrint = () => {
    setNotice('جاري إرسال بطاقة الطالب لطابعة المعمل المحلية... 🖨️');
    setTimeout(() => setNotice(null), 4000);
  };

  if (isHidden) {
    return (
      <div className="fixed bottom-4 left-4 z-50 select-none" dir="rtl">
        <button
          onClick={() => setIsHidden(false)}
          className="px-3 py-1.5 bg-slate-900/40 hover:bg-slate-900/70 border border-white/20 rounded-full text-[11px] font-bold text-amber-300 shadow-xl backdrop-blur-md flex items-center gap-1.5 transition-all hover:scale-105"
          title="إظهار شريط أدوات المعمل"
        >
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
          <span>إظهار أدوات المعمل (Workstation #01)</span>
        </button>
      </div>
    );
  }

  return (
    <div className="fixed bottom-6 left-6 z-50 select-none" dir="rtl">
      {notice && (
        <div className="mb-3 p-3 bg-slate-900/90 backdrop-blur-md border border-indigo-500/50 text-indigo-200 text-xs rounded-xl shadow-2xl animate-bounce flex items-center gap-2 max-w-xs">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {isOpen && (
        <div className="mb-3 p-4 bg-[#1b2434]/90 backdrop-blur-xl border border-[#364761] rounded-3xl shadow-2xl w-72 space-y-3 animate-in zoom-in-95 duration-150 text-slate-100">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <span className="text-xs font-bold text-slate-100 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              كشك المتدرب (Workstation #01)
            </span>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setIsHidden(true)}
                className="p-1 text-slate-400 hover:text-amber-400 rounded-lg"
                title="إخفاء الشريط تماماً"
              >
                <EyeOff className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1 text-slate-400 hover:text-white rounded-lg"
                title="تصغير القائمة"
              >
                <Minimize2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* 7 Actions Grid */}
          <div className="grid grid-cols-2 gap-2 text-xs">
            {/* 1. Help */}
            <button
              onClick={handleTriggerHelp}
              className={`p-2.5 rounded-xl font-bold flex flex-col items-center gap-1 transition-all cursor-pointer ${
                helpRequested
                  ? 'bg-rose-500/20 text-rose-300 border border-rose-500'
                  : 'bg-rose-600 hover:bg-rose-500 text-white shadow-lg shadow-rose-600/30'
              }`}
            >
              <HelpCircle className="w-4 h-4" />
              <span>{helpRequested ? 'تم إرسال النداء' : '🆘 طلب مساعدة'}</span>
            </button>

            {/* 2. My Wall */}
            <button
              onClick={() => {
                onNavigate('student-portal');
                setIsOpen(false);
              }}
              className="p-2.5 bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-800 rounded-xl font-bold flex flex-col items-center gap-1 cursor-pointer"
            >
              <Home className="w-4 h-4 text-sky-400" />
              <span>🏠 حائطي التعليمي</span>
            </button>

            {/* 3. Print */}
            <button
              onClick={handlePrint}
              className="p-2.5 bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-800 rounded-xl font-bold flex flex-col items-center gap-1 cursor-pointer"
            >
              <Printer className="w-4 h-4 text-amber-400" />
              <span>🖨 طباعة بطاقتي</span>
            </button>

            {/* 4. Projector */}
            <button
              onClick={() => {
                onNavigate('projector-mode');
                setIsOpen(false);
              }}
              className="p-2.5 bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-800 rounded-xl font-bold flex flex-col items-center gap-1 cursor-pointer"
            >
              <Tv className="w-4 h-4 text-indigo-400" />
              <span>📺 البروجيكتور</span>
            </button>

            {/* 5. AI */}
            <button
              onClick={() => {
                onNavigate('student-portal');
                setIsOpen(false);
              }}
              className="p-2.5 bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-800 rounded-xl font-bold flex flex-col items-center gap-1 cursor-pointer"
            >
              <Bot className="w-4 h-4 text-purple-400" />
              <span>🤖 مساعدي AI</span>
            </button>

            {/* 6. Submit */}
            <button
              onClick={() => {
                onNavigate('student-portal');
                setIsOpen(false);
              }}
              className="p-2.5 bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-800 rounded-xl font-bold flex flex-col items-center gap-1 cursor-pointer"
            >
              <Upload className="w-4 h-4 text-emerald-400" />
              <span>📤 تسليم تمرين</span>
            </button>

            {/* 7. More */}
            <button
              onClick={() => setShowMoreModal(true)}
              className="col-span-2 p-2 bg-slate-900/80 hover:bg-slate-800 text-slate-300 border border-slate-800 rounded-xl font-bold flex items-center justify-center gap-1.5 cursor-pointer text-[11px]"
            >
              <Settings className="w-3.5 h-3.5 text-slate-400" />
              <span>⚙️ معلومات المعمل والشبكة المحلية (More)</span>
            </button>
          </div>
        </div>
      )}

      {/* Trigger Button (Minimalist Floating Transparent Glass Button) */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-10 h-10 rounded-full bg-slate-900/30 hover:bg-slate-900/60 text-amber-300 font-black shadow-lg backdrop-blur-md flex items-center justify-center hover:scale-110 active:scale-95 transition-all border border-white/25 hover:border-amber-400/60 cursor-pointer"
        title="شريط أدوات المتدرب في المعمل (Lab Workstation Widget)"
      >
        <Sparkles size={18} className="text-amber-300" />
      </button>

      {/* More Info Modal */}
      {showMoreModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-3xl p-6 max-w-sm w-full space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-bold text-sm text-slate-100 flex items-center gap-2">
                <Radio className="w-4 h-4 text-amber-400" />
                حالة محطة المعمل (Workstation Specs)
              </h3>
              <button
                onClick={() => setShowMoreModal(false)}
                className="p-1 text-slate-400 hover:text-white rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2 text-xs text-slate-300">
              <div className="flex justify-between py-1 border-b border-slate-800/60">
                <span className="text-slate-400">اسم الجهاز:</span>
                <span className="font-mono text-slate-200">LAB-BADR-WS-01</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-800/60">
                <span className="text-slate-400">الفرع والقاعة:</span>
                <span>فرع مدينة بدر • معمل الروبوت 1</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-800/60">
                <span className="text-slate-400">بوابة الاتصال المحلي:</span>
                <span className="text-emerald-400 font-bold">192.168.1.101 (Local Edge)</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-400">الطابعة المرتبطة:</span>
                <span className="text-slate-200">HP LaserJet Pro - Lab Desk</span>
              </div>
            </div>
            <button
              onClick={() => setShowMoreModal(false)}
              className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold rounded-xl text-xs"
            >
              إغلاق
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
